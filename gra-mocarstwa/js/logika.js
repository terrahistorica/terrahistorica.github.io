// ============================================================================
//  MOCARSTWA – logika gry (zasady), wersja 2
//  Działy państwa, kontrakty surowcowe, sklep, dyplomacja, wojny rozstrzygane statystykami.
//  Ten plik NIE dotyka strony (żadnego DOM) – te same zasady zadziałają później
//  na serwerze (gra online). Cały stan gry to zwykły obiekt JSON.
// ============================================================================
(function (global) {
  'use strict';
  const Z = {};
  Z.WERSJA_ZAPISU = 18;   // wersja 18: miasta, ludność, kolej i porty (zapisy z etapu 1 wczytują się – nowe pola etapu 2 mają wartości domyślne); starsze się nie wczytują

  // ---- Działy państwa (każdy startuje od 0, potem bonusy) --------------------
  // Działów nie kupuje się za pieniądze – każdy rośnie swoim sposobem (opis „jak”).
  // minus = im więcej, tym gorzej; pochodny = poziom liczy gra sama (z budynków), nie zmienia się go bezpośrednio
  Z.DZIALY = {
    wojsko:      { nazwa: 'Piechota', ikona: '🪖', wojskowy: true, rekrutacja: true,
                   jedn: { baza: 250, krok: 50, po: ' tys. żołnierzy', kr: ' tys.' },
                   opis: 'Żołnierze – podstawa wojsk lądowych. Powołuje ich rekrutacja w koszarach (Sklep → Zbrojenia). Co turę zużywają rudę żelaza.',
                   jak: 'rekrutacja w koszarach, mobilizacja' },
    wywiadZ:     { nazwa: 'Wywiad zagraniczny', ikona: '🕵️',
                   jedn: { baza: 500, krok: 100, po: ' agentów', kr: '' },
                   opis: 'Agenci za granicą – skuteczność operacji tajnych. Co 300 dodatkowych agentów +1 operacja na turę.',
                   jak: 'akademie wywiadu (co turę nowi agenci)' },
    wywiadW:     { nazwa: 'Wywiad wewnętrzny', ikona: '🛡️',
                   jedn: { baza: 1000, krok: 200, po: ' funkcjonariuszy', kr: '' },
                   opis: 'Kontrwywiad – obrona przed obcymi operacjami, skuteczność śledztw (korupcja, obce siatki) i ich liczba na turę.',
                   jak: 'szkoły kontrwywiadu (co turę nowi funkcjonariusze)' },
    gospodarka:  { nazwa: 'Gospodarka', ikona: '🏭', pochodny: true,
                   jedn: { po: ' mld $', kr: ' mld' },
                   opis: 'PKB państwa – suma tego, co dają firmy, warsztaty i fabryki. Podatki to około 1% PKB na turę (kwartał).',
                   jak: 'budowa i rozbudowa firm, warsztatów i fabryk' },
    dyplomacja:  { nazwa: 'Siła dyplomacji', ikona: '🤝',
                   jedn: { baza: 50, krok: 10, po: ' placówek', kr: '' },
                   opis: 'Placówki dyplomatyczne – łatwiejsze negocjacje. Co 20 placówek +1 umowa handlowa i +1 kontrakt surowcowy.',
                   jak: 'ambasady i konsulaty w innych państwach (Dyplomacja → Placówki), misje stabilizacyjne' },
    technologia: { nazwa: 'Technologia', ikona: '🔬',
                   jedn: { baza: 50, krok: 10, po: ' tys. naukowców', kr: ' tys.' },
                   opis: 'Naukowcy: każde 10 tys. to +3% podatków i lepsze operacje tajne; od 100 tys. budowa trwa turę krócej. Limit: 100 tys. (albo tyle, ile na starcie) + 30 tys. za każde laboratorium na pełnym poziomie; laboratoria też kształcą naukowców. Siłę wojsk i sprzęt daje osobna technologia wojska (laboratoria i kobalt).',
                   jak: 'uczelnie, centra badawcze, dofinansowanie, naukowcy sprowadzeni z zagranicy, kradzież technologii; limit podnoszą laboratoria' },
    stabilnosc:  { nazwa: 'Stabilność wewnętrzna', ikona: '⚖️',
                   jedn: { baza: 50, krok: 5, po: '% poparcia', kr: '%', proc: true },
                   opis: 'Poparcie społeczne. Każde 5% to +4% podatków; przy 30% i mniej państwo zaczyna się sypać. Co turę zbliża się do poziomu docelowego, który wynika z sytuacji kraju.',
                   jak: 'samo dąży do poziomu docelowego: szpitale, wzrost PKB, wygrane wojny; szkodzą wojny, straty, braki, korupcja' },
    korupcja:    { nazwa: 'Korupcja', ikona: '💸', minus: true, pochodny: true,
                   jedn: { baza: 0, krok: 6, po: '% budżetu', kr: '%', proc: true },
                   opis: 'Afery w konkretnych budynkach – każda zabiera 6% podatków i podnosi koszty o 3%. Znajdziesz je śledztwem, a usuniesz wymianą kadry.',
                   jak: 'śledztwa (kontrwywiad) i wymiana kadry w budynku z aferą' },
    wplywy:      { nazwa: 'Obce siatki agentów', ikona: '🎭', minus: true, pochodny: true,
                   jedn: { baza: 0, krok: 4, po: '% gospodarki', kr: '%', proc: true },
                   opis: 'Ukryte siatki obcych agentów w twoich budynkach – każda zabiera 4% podatków i ułatwia obce operacje tajne. Znajdziesz je śledztwem, a wydalisz agentów (relacje ze sponsorem spadną).',
                   jak: 'śledztwa (kontrwywiad) i wydalenie agentów' }
  };

  // ---- Surowce mineralne (cena = cena bazowa za jednostkę) ----
  // tony: true = surowiec masowy liczony w tonach (1 jednostka = 1000 t); pozostałe w kilogramach (1 jednostka = 10 kg)
  // ikona może być znakiem emoji albo małym rysunkiem SVG (ropa, złoto)
  const SVG = d => `<svg class="ik-sur" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  // Kolejność wpisów = kolejność w całej grze (pasek, sklep, kontrakty). towar: true = nie wydobywa się go ze złóż.
  Z.SUROWCE = {
    // paliwa i energia
    wegiel:  { nazwa: 'Węgiel', tony: true, ikona: '🪨', cena: 2, waga: 3, wydobycie: 4 },
    ropa:    { nazwa: 'Ropa naftowa', tony: true, cena: 4, waga: 3, wydobycie: 3,
               ikona: SVG('<path d="M12 2.6C9.2 7 5.6 10.5 5.6 14.6a6.4 6.4 0 0 0 12.8 0C18.4 10.5 14.8 7 12 2.6z" fill="#07070a" stroke="#aab0cc" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 14.6a3.1 3.1 0 0 0 2.2 3" fill="none" stroke="#7b82a8" stroke-width="1.2" stroke-linecap="round"/>') },
    gaz:     { nazwa: 'Gaz ziemny', tony: true, ikona: '🔥', cena: 3, waga: 3, wydobycie: 3 },
    paliwo:  { nazwa: 'Paliwo', tony: true, towar: true, ikona: '⛽', cena: 5, waga: 2, wydobycie: 0 },
    uran:    { nazwa: 'Uran', ikona: '☢️', cena: 8, waga: 1, wydobycie: 1.5 },
    // rudy i metale
    zelazo:  { nazwa: 'Ruda żelaza', tony: true, ikona: '⛓️', cena: 3, waga: 2, wydobycie: 3 },
    boksyt:     { nazwa: 'Boksyt', tony: true, ikona: '🟤', cena: 3, waga: 2, wydobycie: 3 },
    rzadkie: { nazwa: 'Metale rzadkie', ikona: '💎', cena: 7, waga: 1, wydobycie: 1.5 },
    kobalt:  { nazwa: 'Kobalt', ikona: '🔵', cena: 6, waga: 1, wydobycie: 1.5 },
    zloto:   { nazwa: 'Złoto', cena: 10, waga: 1, wydobycie: 1, sprzedaz: 0.7,
               ikona: SVG('<path d="M7.5 8h9l4.5 9H3z" fill="#f5c542" stroke="#8a6a12" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.6 10.4h6.8" stroke="#fff3c4" stroke-width="1.2" stroke-linecap="round"/>') },
    // materiały – towar: robi je zakład (ZASADY.finanse.przerob), nie kopalnia
    stal:    { nazwa: 'Stal', tony: true, towar: true, ikona: '🔩', cena: 5, waga: 2, wydobycie: 0 },
    aluminium:  { nazwa: 'Aluminium', tony: true, towar: true, ikona: '🥈', cena: 6, waga: 2, wydobycie: 0 },
    elektronika: { nazwa: 'Elektronika', tony: true, towar: true, ikona: '🔌', cena: 7, waga: 2, wydobycie: 0 },
    chemikalia: { nazwa: 'Chemikalia', tony: true, towar: true, ikona: '🧪', cena: 4.5, waga: 2, wydobycie: 0 },
    cement:     { nazwa: 'Cement', tony: true, towar: true, ikona: '🧱', cena: 2.5, waga: 2, wydobycie: 0 },
    // żywność
    zywnosc: { nazwa: 'Żywność', tony: true, towar: true, ikona: '🌾', cena: 2, waga: 2, wydobycie: 0 },
    // surowce specjalne (spec: true): dają je tylko placówki ekspansji (js/ekspansja-dane.js); faza = kiedy są potrzebne (1 początek, 2 środek, 3 koniec gry)
    kauczuk:    { nazwa: 'Kauczuk', tony: true, towar: true, spec: true, faza: 1, ikona: '🌴', cena: 7, waga: 1, wydobycie: 0 },
    nikiel:     { nazwa: 'Nikiel', tony: true, towar: true, spec: true, faza: 1, ikona: '🪙', cena: 7, waga: 1, wydobycie: 0 },
    rosliny:    { nazwa: 'Rośliny lecznicze', tony: true, towar: true, spec: true, faza: 1, ikona: '🌿', cena: 7, waga: 1, wydobycie: 0 },
    beryl:      { nazwa: 'Beryl', towar: true, spec: true, faza: 2, ikona: '💚', cena: 9, waga: 1, wydobycie: 0 },
    mangan:     { nazwa: 'Mangan', tony: true, towar: true, spec: true, faza: 2, ikona: '⚫', cena: 9, waga: 1, wydobycie: 0 },
    neodym:     { nazwa: 'Neodym', towar: true, spec: true, faza: 2, ikona: '🧲', cena: 10, waga: 1, wydobycie: 0 },
    lit:        { nazwa: 'Lit', tony: true, towar: true, spec: true, faza: 2, ikona: '🔋', cena: 10, waga: 1, wydobycie: 0 },
    dane:       { nazwa: 'Dane', towar: true, spec: true, faza: 2, ikona: '💾', cena: 10, waga: 1, wydobycie: 0, jedn: ['PB', 1] },
    iryd:       { nazwa: 'Iryd', towar: true, spec: true, faza: 3, ikona: '⚪', cena: 14, waga: 1, wydobycie: 0 },
    hel3:       { nazwa: 'Hel-3', towar: true, spec: true, faza: 3, ikona: '☀️', cena: 14, waga: 1, wydobycie: 0 }
  };
  // grupy surowców do list w oknach: [nazwa, surowce]
  Z.GRUPY_SUROWCOW = [
    ['Paliwa i energia', ['wegiel', 'ropa', 'gaz', 'paliwo', 'uran']],
    ['Rudy i metale', ['zelazo', 'boksyt', 'rzadkie', 'kobalt', 'zloto']],
    ['Materiały', ['stal', 'aluminium', 'elektronika', 'chemikalia', 'cement']],
    ['Żywność', ['zywnosc']],
    ['Surowce specjalne', ['kauczuk', 'nikiel', 'rosliny', 'beryl', 'mangan', 'neodym', 'lit', 'dane', 'iryd', 'hel3']]
  ];
  Z.KOPALINY = Object.keys(Z.SUROWCE).filter(s => !Z.SUROWCE[s].towar);   // surowce ze złóż (kopalnie, złoża, monopol)

  // ---- Infrastruktura (koszt + sur + tury = budowa od zera; kupno = odkup od prywatnych inwestorów, 1 tura) ----
  // Budynki mają 4 poziomy. Liczby w „efekt” i „koszt” opisują PEŁNĄ wartość (mnożnik 1 = poziom 2);
  // nowy budynek to poziom 1: 60% efektu za 60% ceny (ZASADY.rozbudowa); dalej 100% za 100%, 190% zysków za 150% ceny i 300% zysków za 225% ceny.
  const lb = x => String(Math.round(x * 100) / 100).replace('.', ',');
  Z.BUDYNKI = {
    firma:         { nazwa: 'Firma', ikona: '🏢', efekt: m => `+${lb(5 * m)} mld $ PKB`, koszt: 25, sur: { cement: 3, wegiel: 2, gaz: 2 }, tury: 1, kupno: 50, wzrost: 0.04, pkb: 5 },
    magazyn:       { nazwa: 'Magazyn', ikona: '📦', efekt: m => `magazyny mieszczą o ${lb(20 * m)} tys. t surowców masowych i ${lb(200 * m)} kg cennych więcej`, koszt: 16, sur: { cement: 3, stal: 1 }, tury: 1, kupno: 28, wzrost: 0.1 },
    kopalnia:      { nazwa: 'Kopalnia', ikona: '⛏️', efekt: m => `co turę wydobywa wybrany surowiec: ${lb(100 * m)}% zwykłej ilości (razy wielkość złoża)`, koszt: 32, sur: { zelazo: 3, cement: 2 }, tury: 1, kupno: 60, wzrost: 0.25, wybor: true },
    elektrownia:   { nazwa: 'Elektrownia', ikona: '⚡', efekt: m => `+${lb(Z.ZASADY.finanse.prad.daje.elektrownia * m)} GW prądu; obywatele zużywają o ${lb(1000 * m)} t paliw mniej na turę (najpierw węgiel, potem gaz, potem ropa)`, koszt: 38, sur: { cement: 4, stal: 1, uran: 2 }, tury: 1, kupno: 65, max: 2 },
    // elektrownia atomowa (ZASADY.atom): rozbudowa droższa (rozbudowa = mnożnik ceny), bez odkupu; uran zużywa co turę
    atomowa:       { nazwa: 'Elektrownia atomowa', ikona: '☢️', efekt: m => `+${lb(Z.ZASADY.finanse.prad.daje.atomowa * m)} GW prądu; obywatele zużywają o ${lb(1500 * m)} t węgla i ${lb(1500 * m)} t gazu mniej; wojsko −${lb(10 * m)}% ropy (razem najwyżej −20%); zużywa ${lb(10 * m)} kg uranu na turę`, koszt: 120, sur: { cement: 14, stal: 4, uran: 6 }, tury: 2, max: 4, rozbudowa: 1.5 },
    // zakłady przerobowe (ZASADY.finanse.przerob): co turę zamieniają surowce z magazynu na towar; bez limitu, każdy kolejny droższy
    huta:          { nazwa: 'Huta', ikona: '🔩', efekt: m => efektPrzerobu('huta', m), koszt: 28, sur: { zelazo: 3, cement: 1 }, tury: 1, kupno: 50, wzrost: 0.08, pkb: 2 },
    rafineria:     { nazwa: 'Rafineria', ikona: '⛽', efekt: m => efektPrzerobu('rafineria', m), koszt: 26, sur: { cement: 3, stal: 1 }, tury: 1, kupno: 47, wzrost: 0.08, pkb: 2 },
    hutaAl:        { nazwa: 'Huta aluminium', ikona: '🥈', efekt: m => `${efektPrzerobu('hutaAl', m)}; bierze bardzo dużo prądu`, koszt: 30, sur: { cement: 3, zelazo: 1 }, tury: 1, kupno: 54, wzrost: 0.08, pkb: 2 },
    fabElek:       { nazwa: 'Fabryka elektroniki', ikona: '🔌', efekt: m => efektPrzerobu('fabElek', m), koszt: 34, sur: { cement: 2, rzadkie: 1 }, tury: 1, kupno: 61, wzrost: 0.08, pkb: 2.5 },
    chemia:        { nazwa: 'Zakłady chemiczne', ikona: '🧪', efekt: m => efektPrzerobu('chemia', m), koszt: 28, sur: { cement: 3, stal: 1 }, tury: 1, kupno: 50, wzrost: 0.08, pkb: 2 },
    cementownia:   { nazwa: 'Cementownia', ikona: '🧱', efekt: m => `${efektPrzerobu('cementownia', m)}; wapień ma z własnego kamieniołomu`, koszt: 22, sur: { zelazo: 2, wegiel: 1 }, tury: 1, kupno: 40, wzrost: 0.08, pkb: 1.5 },
    // rolnictwo i prąd (ZASADY.finanse.rola i prad)
    farma:         { nazwa: 'Farma', ikona: '🌾', maly: true, efekt: m => `co turę ${lb(1000 * Z.ZASADY.finanse.rola.farma * m)} t żywności (razy żyzność ziemi w kraju)`, koszt: 10, sur: {}, tury: 1, wzrost: 0.06 },
    wiatrak:       { nazwa: 'Farma wiatrowa', ikona: '🌬️', maly: true, efekt: m => `+${lb(Z.ZASADY.finanse.prad.daje.wiatrak * m)} GW prądu, bez paliwa`, koszt: 10, sur: { cement: 1 }, tury: 1, wzrost: 0.06, odRoku: 1930 },
    panele:        { nazwa: 'Panele słoneczne', ikona: '☀️', maly: true, efekt: m => `+${lb(Z.ZASADY.finanse.prad.daje.panele * m)} GW prądu, bez paliwa i bez pracowników`, koszt: 8, sur: {}, tury: 1, wzrost: 0.06, odRoku: 1960 },
    // port: tylko w mieście nad morzem od poziomu miasta „minMiasto” (decyzja z 20.12.2026: od 4); bez portu nie ma floty ani stoczni;
    // szansa na podwójną dostawę morską (ZASADY.port)
    port:          { nazwa: 'Port', ikona: '⚓', minMiasto: 4, efekt: m => `+${Math.floor(2 * m + 1e-9)} do limitu kontraktów surowcowych; podwójna dostawa morska: ${Math.round((Z.ZASADY.port.dostawa[Math.max(1, Z.ZASADY.rozbudowa.zyski.indexOf(m))] || 0) * 100)}%; PKB z budynków +${Math.round((Z.ZASADY.port.pkb[Math.max(1, Z.ZASADY.rozbudowa.zyski.indexOf(m))] || 0) * 100)}% (liczy się najlepszy port)`, koszt: 32, sur: { cement: 6, stal: 2 }, tury: 2, kupno: 60, max: 3 },
    // fabryki zbrojeniowe: fabryka = ile pieniędzy (×10 mln $) sprzętu buduje co turę przy pełnej wartości (poziom 2);
    // wyższy poziom = większa moc produkcji (szybciej) i rabat od ceny sprzętu (ZASADY.zbrojenia.rabaty)
    koszary:       { nazwa: 'Koszary', ikona: '🏕️', efekt: m => efektFabryki(36, m, 'rekrutacja piechoty'), koszt: 20, sur: { cement: 4 }, tury: 1, kupno: 36, max: 2, fabryka: 36, pkb: 2 },
    zaklPancerne:  { nazwa: 'Zakłady pancerne', ikona: '🛡️', efekt: m => efektFabryki(22, m, 'czołgi i wozy bojowe'), koszt: 30, sur: { zelazo: 4, cement: 2 }, tury: 1, kupno: 54, max: 2, fabryka: 22, pkb: 2 },
    zaklArtylerii: { nazwa: 'Zakłady artyleryjskie', ikona: '💥', efekt: m => efektFabryki(18, m, 'haubice i wyrzutnie rakiet'), koszt: 26, sur: { zelazo: 3, cement: 2 }, tury: 1, kupno: 46, max: 2, fabryka: 18, pkb: 2 },
    zaklRakietowe: { nazwa: 'Zakłady rakietowe', ikona: '🚀', efekt: m => efektFabryki(22, m, 'obrona przeciwlotnicza'), koszt: 32, sur: { cement: 2, rzadkie: 2 }, tury: 1, kupno: 58, max: 2, fabryka: 22, pkb: 2 },
    zaklSmiglowcow:{ nazwa: 'Wytwórnia śmigłowców', ikona: '🚁', efekt: m => efektFabryki(22, m, 'śmigłowce'), koszt: 30, sur: { aluminium: 2, rzadkie: 1, cement: 1 }, tury: 1, kupno: 54, max: 2, fabryka: 22, pkb: 2 },
    zaklPojazdow:  { nazwa: 'Zakłady pojazdów', ikona: '🚚', efekt: m => efektFabryki(15, m, 'logistyka i wsparcie'), koszt: 22, sur: { zelazo: 2, cement: 2 }, tury: 1, kupno: 40, max: 2, fabryka: 15, pkb: 2 },
    zaklLotnicze:  { nazwa: 'Wytwórnia lotnicza', ikona: '✈️', efekt: m => efektFabryki(38, m, 'samoloty i drony'), koszt: 40, sur: { aluminium: 3, rzadkie: 2, cement: 2 }, tury: 1, kupno: 72, max: 2, fabryka: 38, pkb: 2 },
    stoczniaWoj:   { nazwa: 'Stocznia wojenna', ikona: '⚓', efekt: m => efektFabryki(45, m, 'okręty'), koszt: 40, sur: { zelazo: 6, cement: 3 }, tury: 2, kupno: 72, max: 2, fabryka: 45, pkb: 2, brzeg: 1 },   // brzeg = stoi na wybrzeżu (Z.miejscaNadMorzem)
    // centra szkoleń: co turę rozwijają dział (coTure = ułamek kroku przy pełnej wartości budynku, poziom 2)
    akademia:      { nazwa: 'Akademia wywiadu', ikona: '🎖️', efekt: m => `co turę +${lb(20 * m)} agentów wywiadu zagranicznego`, koszt: 30, sur: { cement: 2, elektronika: 1 }, tury: 1, kupno: 54, max: 2, coTure: { wywiadZ: 0.2 } },
    szkolaKW:      { nazwa: 'Szkoła kontrwywiadu', ikona: '🔒', efekt: m => `co turę +${lb(40 * m)} funkcjonariuszy kontrwywiadu`, koszt: 28, sur: { cement: 2, kobalt: 1 }, tury: 1, kupno: 50, max: 2, coTure: { wywiadW: 0.2 } },
    centrum:       { nazwa: 'Centrum badawcze', ikona: '🧪', efekt: m => `co turę +${lb(2000 * m)} naukowców`, koszt: 34, sur: { cement: 2, rzadkie: 1, elektronika: 1 }, tury: 1, kupno: 60, max: 2, coTure: { technologia: 0.2 } },
    // laboratorium (ZASADY.nauka): limit naukowców w górę, technologia wojska rośnie co turę za kobalt
    laboratorium:  { nazwa: 'Laboratorium', ikona: '🔬', efekt: m => `limit naukowców +${lb(10 * Z.ZASADY.nauka.lab * m)} tys.; co turę +${lb(500 * m)} naukowców i technologia wojska +${lb(Z.ZASADY.nauka.tw * m)} poziomu za ${lb(10 * m)} kg kobaltu`, koszt: 50, sur: { rzadkie: 2, kobalt: 2, elektronika: 1 }, tury: 2, kupno: 90, max: 3, coTure: { technologia: 0.05 } },
    // małe budynki: tanie, gotowe w 1 turę, bez odkupu od inwestorów, mniejsze korzyści
    // pkb = mld $ do PKB; pojemnosc = dodatkowe miejsce w magazynach; coTure = ułamek kroku działu dodawany co turę
    szyb:          { nazwa: 'Mała kopalnia', ikona: '🪓', maly: true, efekt: m => `co turę wydobywa wybrany surowiec: ${lb(50 * m)}% tego, co zwykła kopalnia (razy wielkość złoża)`, koszt: 12, sur: { zelazo: 1, cement: 1 }, tury: 1, wzrost: 0.15, max: 4, wybor: true },
    warsztat:      { nazwa: 'Warsztat', ikona: '🔧', maly: true, efekt: m => `+${lb(2 * m)} mld $ PKB`, koszt: 10, sur: { cement: 1, wegiel: 1 }, tury: 1, wzrost: 0.08, max: 6, pkb: 2 },
    // maxMiasto = najwyżej tyle w jednym mieście (zamiast limitu na całe państwo)
    uczelnia:      { nazwa: 'Uczelnia techniczna', ikona: '🎓', maly: true, efekt: m => { const S = Z.ZASADY.kraj.szkoly; return `co turę +${lb(1200 * m)} naukowców; doświadczenie naukowców +${lb(S.badacze.uczelnia * m)} na turę; badania w wybranej dziedzinie szybsze o ${lb(100 * Z.ZASADY.szkoly.uczelnia.tempo * m)}%`; }, koszt: 12, sur: { cement: 2 }, tury: 1, maxMiasto: 1, coTure: { technologia: 0.12 } },
    // liceum = szkoła zawodów: gracz wybiera kierunek (ZASADY.szkoly, js/budynki.js)
    liceum:        { nazwa: 'Liceum', ikona: '📚', maly: true, efekt: m => { const S = Z.ZASADY.kraj.szkoly; const X = Z.ZASADY.szkoly.kierunki; return `wybierasz kierunek: przemysł (firmy w mieście +${lb(100 * X.przemysl.firmy * m)}% PKB), górnictwo (kopalnie w kraju +${lb(100 * X.gornictwo.kopalnie * m)}%) albo wojsko (nowi żołnierze z doświadczeniem +${lb(X.wojsko.rekrut * m)}, ćwiczenia +${lb(100 * X.wojsko.cwiczenia * m)}%); poparcie +${lb(5 * S.poparcie.liceum * m)}%`; }, koszt: 11, sur: { cement: 1 }, tury: 1, maxMiasto: 1 },
    // szpital nie dodaje poparcia co turę, tylko podnosi poziom docelowy stabilności (ZASADY.stabilnosc.szpital) i przyrost ludności miasta
    szpital:       { nazwa: 'Szpital', ikona: '🏥', maly: true, efekt: m => `poziom docelowy poparcia +${lb(5 * m)}%; ludność miasta rośnie szybciej`, koszt: 10, sur: { cement: 2 }, tury: 1, maxMiasto: 1 },
    // ludność (ZASADY.miasta): osiedle = więcej miejsca dla mieszkańców i szybszy przyrost; automat = budynki miasta potrzebują mniej ludzi
    osiedle:       { nazwa: 'Osiedle mieszkaniowe', ikona: '🏘️', maly: true, efekt: m => `miasto pomieści o ${lb(Z.ZASADY.miasta.osiedle.lud * m)} tys. mieszkańców więcej, a ludność rośnie szybciej o ${lb(100 * Z.ZASADY.miasta.osiedle.przyrost * m)} pkt proc. na turę`, koszt: 14, sur: { cement: 3 }, tury: 1, wzrost: 0.1, maxMiasto: 3 },
    automat:       { nazwa: 'Centrum automatyzacji', ikona: '🤖', minMiasto: 5, efekt: m => `roboty zamiast ludzi: budynki tego miasta potrzebują o ${lb(100 * Z.ZASADY.miasta.automat * m)}% mniej pracowników`, koszt: 45, sur: { elektronika: 2, rzadkie: 1, cement: 2 }, tury: 2, kupno: 80, maxMiasto: 1 },
    recykling:     { nazwa: 'Zakład recyklingu', ikona: '♻️', efekt: m => { const R = Z.ZASADY.zloza.recykling; return `co turę ${lb(1000 * R.sur.zelazo * m)} t rudy, węgla, gazu i ropy oraz ${lb(10 * R.sur.rzadkie * m)} kg metali rzadkich z odpadów – bez złoża (surowca z ubogiego złoża ×${lb(R.ubogie)})`; }, koszt: 34, sur: { cement: 2, stal: 1 }, tury: 1, kupno: 60, wzrost: 0.1, maxMiasto: 1 }
  };
  // opis fabryki zbrojeniowej: moc produkcji na turę (×10 mln $), rabat na danym poziomie i wkład w PKB
  // „co turę przerabia 2000 t ropy na 2000 t paliwa”
  const efektPrzerobu = (typ, m) => { const P = Z.ZASADY.finanse.przerob[typ], x = o => Object.entries(o).map(([s, q]) => `${Z.ilosc(s, Math.round(q * m * 100) / 100)} (${Z.SUROWCE[s].nazwa.toLowerCase()})`).join(' i '); return `co turę ${x(P.z)} → ${x(P.na)}`; };
  function efektFabryki(baza, m, co) {
    const P = Z.ZASADY.rozbudowa.zyski, poz = Math.max(1, P.indexOf(m)), rabat = Z.ZASADY.zbrojenia.rabaty[poz] || 0, W = Z.ZASADY.gospodarkaWojenna;
    return `${co}: produkcja za ${lb(Math.round(baza * m * 10))} mln $ na turę${rabat ? `, ceny −${Math.round(rabat * 100)}%` : ''}; +${lb((co.startsWith('rekrutacja') ? 2 : W.pkbStoi) * m)} mld $ PKB${co.startsWith('rekrutacja') ? '' : ` (gdy ma zamówienia: +${lb(W.pkbPraca * m)}, a w czasie wojny +${lb(W.pkbWojna * m)})`}`;
  }

  // ---- Sprzęt wojskowy (Sklep → Zbrojenia) -------------------------------------
  // kat = rodzaj wojsk (wojsko = lądowe, lotnictwo, flota); fab = fabryka, która go produkuje; cena = za sztukę (×10 mln $,
  // ok. 1/10 prawdziwej ceny); moc = siła jednej sztuki (1 = tysiąc żołnierzy piechoty, armia 250 tys. = 100 pkt siły);
  // ropa = zużycie ropy na turę (×1000 t, za sztukę); grupa = do tabeli „mocny przeciw / słaby przeciw” (Z.KONTRY);
  // nazwy: amerykańskie dla obu scenariuszy (1936: odpowiedniki z epoki). Piechota to tysiące żołnierzy z koszar.
  // tech = poziom technologii potrzebny, żeby produkować sprzęt we własnych fabrykach (i sprzedawać go innym);
  // bez tego poziomu sprzęt można tylko kupić za granicą od kogoś, kto go ma
  // (poziom 0 = 50 tys. naukowców, każdy następny +10 tys.)
  Z.SPRZET = {
    // lotnictwo – wytwórnia lotnicza
    f22:      { tech: 6, kat: 'lotnictwo', grupa: 'mysliwiec', fab: 'zaklLotnicze', cena: 1.5, moc: 4.5, ropa: 0.004, nazwy: { 2026: 'F-22 Raptor', 1936: 'P-51 Mustang' },
                opis: 'najlepszy myśliwiec: panuje w powietrzu i osłania bombowce; drogi, prawie bezużyteczny przeciw celom naziemnym' },
    f35:      { tech: 4, kat: 'lotnictwo', grupa: 'mysliwiec', fab: 'zaklLotnicze', cena: 0.82, moc: 2.4, ropa: 0.003, niewidzialny: true, nazwy: { 2026: 'F-35 Lightning II', 1936: 'P-38 Lightning' },
                opis: 'uniwersalny: obrona przeciwlotnicza wroga słabo go trafia; mały bonus do zwiadu' },
    f16:      { tech: 0, kat: 'lotnictwo', grupa: 'mysliwiec', fab: 'zaklLotnicze', cena: 0.6, moc: 1.5, ropa: 0.001, nazwy: { 2026: 'F-16 Fighting Falcon', 1936: 'P-40 Warhawk' },
                opis: 'tani w zakupie i utrzymaniu, słabszy w pojedynkę – dobry jako pomoc wojskowa' },
    a10:      { tech: 0, kat: 'lotnictwo', grupa: 'szturmowy', fab: 'zaklLotnicze', cena: 0.25, moc: 0.7, ropa: 0.001, nazwy: { 2026: 'A-10 Thunderbolt II', 1936: 'P-47 Thunderbolt' },
                opis: 'pogromca czołgów i wozów bojowych; łatwy cel dla myśliwców i obrony przeciwlotniczej' },
    b2:       { tech: 6, kat: 'lotnictwo', grupa: 'bombowiec', fab: 'zaklLotnicze', cena: 7, moc: 6, ropa: 0.01, niewidzialny: true, nazwy: { 2026: 'B-21 Raider / B-2', 1936: 'B-29 Superfortress' },
                opis: 'niszczy infrastrukturę (kopalnie, fabryki, porty, firmy) – naloty z zaskoczenia; bardzo drogi' },
    b52:      { tech: 1, kat: 'lotnictwo', grupa: 'bombowiec', fab: 'zaklLotnicze', cena: 1, moc: 2, ropa: 0.01, przewaga: true, nazwy: { 2026: 'B-52 Stratofortress', 1936: 'B-17 Flying Fortress' },
                opis: 'tańszy, duże zniszczenia – ale w pełni działa tylko wtedy, gdy twoje myśliwce panują w powietrzu' },
    c130:     { tech: 0, kat: 'lotnictwo', grupa: 'transportowy', fab: 'zaklLotnicze', cena: 1, moc: 0.3, ropa: 0.004, nazwy: { 2026: 'C-17 / C-130 Hercules', 1936: 'C-47 Skytrain' },
                opis: 'transport: most powietrzny, zaopatrzenie frontu (wojsko bez zaopatrzenia słabnie mniej)' },
    kc46:     { tech: 2, kat: 'lotnictwo', grupa: 'tankowiec', fab: 'zaklLotnicze', cena: 1.7, moc: 0.3, ropa: 0.005, nazwy: { 2026: 'KC-46 Pegasus', 1936: 'C-54 Skymaster' },
                opis: 'tankowanie w powietrzu: lotnictwo walczy na froncie morskim – z dala od własnych baz' },
    e3:       { tech: 3, kat: 'lotnictwo', grupa: 'awacs', fab: 'zaklLotnicze', cena: 3, moc: 0.5, ropa: 0.004, nazwy: { 2026: 'E-3 Sentry (AWACS)', 1936: 'PBY Catalina' },
                opis: 'każdy samolot dowodzenia +5% siły całego lotnictwa (najwyżej +15%); zwiad lotniczy' },
    mq9:      { tech: 2, kat: 'lotnictwo', grupa: 'dron', fab: 'zaklLotnicze', cena: 0.32, moc: 0.4, ropa: 0, nazwy: { 2026: 'MQ-9 Reaper', 1936: 'TDR-1 (dron)' },
                opis: 'tanie działania bez strat pilotów: zwiad lotniczy; zestrzelony dron to niewielka strata' },
    // wojska lądowe
    piechota: { tech: 0, kat: 'wojsko', grupa: 'piechota', fab: 'koszary', cena: 0.6, moc: 1, piechota: true, nazwy: { 2026: 'Piechota (1000 żołnierzy)', 1936: 'Piechota (1000 żołnierzy)' },
                opis: 'tysiąc żołnierzy: podstawa wojsk lądowych i każdej ofensywy' },
    abrams:   { tech: 1, kat: 'wojsko', grupa: 'czolg', fab: 'zaklPancerne', cena: 0.1, moc: 0.3, ropa: 0.004, nazwy: { 2026: 'M1 Abrams', 1936: 'M4 Sherman' },
                opis: 'najmocniej przesuwa front (uderzenie pancerne); drogi i pali dużo ropy' },
    bradley:  { tech: 0, kat: 'wojsko', grupa: 'bwp', fab: 'zaklPancerne', cena: 0.045, moc: 0.12, ropa: 0.001, wspiera: 'piechota', nazwy: { 2026: 'M2 Bradley', 1936: 'M3 Half-track' },
                opis: 'bojowy wóz piechoty: wzmacnia piechotę (do +15%) i pomaga utrzymać zdobyty teren' },
    stryker:  { tech: 0, kat: 'wojsko', grupa: 'bwp', fab: 'zaklPancerne', cena: 0.05, moc: 0.1, ropa: 0.001, nazwy: { 2026: 'Stryker', 1936: 'M8 Greyhound' },
                opis: 'szybki transporter: misje stabilizacyjne, okupacja i obrona państw satelickich' },
    m109:     { tech: 0, kat: 'wojsko', grupa: 'artyleria', fab: 'zaklArtylerii', cena: 0.15, moc: 0.35, ropa: 0.001, nazwy: { 2026: 'M109 Paladin', 1936: 'M7 Priest' },
                opis: 'tani ostrzał artyleryjski: osłabia obronę wroga przed atakiem i burzy fortyfikacje' },
    himars:   { tech: 2, kat: 'wojsko', grupa: 'rakiety', fab: 'zaklArtylerii', cena: 0.08, moc: 0.25, ropa: 0.001, nazwy: { 2026: 'M142 HIMARS', 1936: 'T34 Calliope' },
                opis: 'uderzenia rakietowe na tyły: niszczy wrogi sprzęt i obronę przeciwlotniczą' },
    patriot:  { tech: 3, kat: 'wojsko', grupa: 'opl', fab: 'zaklRakietowe', cena: 11, moc: 10, ropa: 0.01, nazwy: { 2026: 'Patriot (bateria)', 1936: 'Działa plot. 90 mm M1 (bateria)' },
                opis: 'obrona przeciwlotnicza: osłabia wrogie lotnictwo i chroni przed nalotami; słaba wobec wyrzutni rakiet' },
    apache:   { tech: 2, kat: 'wojsko', grupa: 'smiglowiec', fab: 'zaklSmiglowcow', cena: 0.35, moc: 0.9, ropa: 0.002, nazwy: { 2026: 'AH-64 Apache', 1936: 'R-6 Hoverfly' },
                opis: 'śmigłowiec szturmowy: groźny dla czołgów i wozów bojowych, wrażliwy na obronę przeciwlotniczą' },
    blackhawk:{ tech: 0, kat: 'wojsko', grupa: 'smiglowiecTr', fab: 'zaklSmiglowcow', cena: 0.2, moc: 0.3, ropa: 0.002, nazwy: { 2026: 'UH-60 Black Hawk', 1936: 'R-4 Hoverfly' },
                opis: 'śmigłowiec transportowy: rajdy komandosów' },
    hemtt:    { tech: 0, kat: 'wojsko', grupa: 'logistyka', fab: 'zaklPojazdow', cena: 0.05, moc: 0.02, ropa: 0.001, nazwy: { 2026: 'HEMTT (ciężarówka)', 1936: 'GMC CCKW (ciężarówka)' },
                opis: 'logistyka: zaopatrzenie wojsk lądowych (do +15% siły; wojsko bez zaopatrzenia słabnie mniej)' },
    m88:      { tech: 0, kat: 'wojsko', grupa: 'logistyka', fab: 'zaklPojazdow', cena: 0.1, moc: 0.05, ropa: 0.001, naprawy: true, nazwy: { 2026: 'M88 Hercules (wóz zabezpieczenia)', 1936: 'M32 TRV (wóz zabezpieczenia)' },
                opis: 'wsparcie techniczne: naprawia uszkodzony sprzęt lądowy – straty czołgów i wozów mniejsze (do −40%)' },
    // marynarka – stocznia wojenna
    ford:     { tech: 5, kat: 'flota', grupa: 'lotniskowiec', fab: 'stoczniaWoj', cena: 130, moc: 110, ropa: 0.2, nazwy: { 2026: 'Lotniskowiec Gerald R. Ford', 1936: 'Lotniskowiec Essex' },
                opis: 'lotnictwo daleko od domu (pełna siła samolotów na froncie morskim); niezwykle drogi, pierwszy cel okrętów podwodnych' },
    burke:    { tech: 2, kat: 'flota', grupa: 'niszczyciel', fab: 'stoczniaWoj', cena: 22, moc: 30, ropa: 0.05, nazwy: { 2026: 'Niszczyciel Arleigh Burke', 1936: 'Niszczyciel Fletcher' },
                opis: 'eskorta i ochrona szlaków; podstawa blokady morskiej; groźny dla okrętów podwodnych i lotnictwa' },
    constellation: { tech: 1, kat: 'flota', grupa: 'fregata', fab: 'stoczniaWoj', cena: 11, moc: 14, ropa: 0.03, nazwy: { 2026: 'Fregata Constellation', 1936: 'Niszczyciel eskortowy Buckley' },
                opis: 'patrole szlaków handlowych, zwalczanie okrętów podwodnych, przechwytywanie transportów' },
    virginia: { tech: 3, kat: 'flota', grupa: 'podwodny', fab: 'stoczniaWoj', cena: 35, moc: 40, ropa: 0, nazwy: { 2026: 'Okręt podwodny Virginia', 1936: 'Okręt podwodny Gato' },
                opis: 'zatapia lotniskowce i okręty, przejmuje statki, tajne blokady; trudny do wykrycia' },
    columbia: { tech: 6, kat: 'flota', grupa: 'odstraszanie', fab: 'stoczniaWoj', cena: 90, moc: 5, ropa: 0, nazwy: { 2026: 'Okręt z rakietami jądrowymi Columbia', 1936: 'Pancernik Iowa' },
                opis: 'nie walczy: odstrasza – każdy taki okręt +15% siły w oczach tych, którzy grożą ci ultimatum albo myślą o wojnie (najwyżej 3)' },
    america:  { tech: 3, kat: 'flota', grupa: 'desantowy', fab: 'stoczniaWoj', cena: 38, moc: 15, ropa: 0.05, nazwy: { 2026: 'Okręt desantowy America', 1936: 'Okręt desantowy LST' },
                opis: 'desant morski: atak na wybrzeża, wyspy i cieśniny' }
  };
  // Kto jest mocny przeciw komu: mocny = siła rośnie, gdy wróg ma dużo tych grup; slaby = maleje (ZASADY.zbrojenia.kontry)
  Z.KONTRY = {
    mysliwiec:  { mocny: ['mysliwiec', 'bombowiec', 'szturmowy', 'transportowy', 'tankowiec', 'awacs', 'dron'], slaby: ['opl', 'niszczyciel'] },
    szturmowy:  { mocny: ['czolg', 'bwp', 'artyleria', 'rakiety'], slaby: ['mysliwiec', 'opl'] },
    bombowiec:  { mocny: ['piechota', 'artyleria', 'logistyka'], slaby: ['mysliwiec', 'opl'] },
    dron:       { mocny: ['rakiety', 'artyleria'], slaby: ['mysliwiec', 'opl'] },
    czolg:      { mocny: ['piechota', 'bwp'], slaby: ['szturmowy', 'smiglowiec', 'rakiety'] },
    bwp:        { mocny: ['piechota'], slaby: ['czolg', 'szturmowy', 'smiglowiec'] },
    piechota:   { mocny: [], slaby: ['czolg', 'artyleria', 'bombowiec'] },
    artyleria:  { mocny: ['piechota', 'bwp'], slaby: ['rakiety', 'szturmowy', 'dron'] },
    rakiety:    { mocny: ['opl', 'czolg', 'artyleria'], slaby: ['szturmowy', 'dron'] },
    opl:        { mocny: ['mysliwiec', 'szturmowy', 'bombowiec', 'smiglowiec', 'smiglowiecTr', 'dron'], slaby: ['rakiety'] },
    smiglowiec: { mocny: ['czolg', 'bwp'], slaby: ['opl', 'mysliwiec'] },
    niszczyciel:{ mocny: ['podwodny', 'mysliwiec', 'szturmowy', 'bombowiec'], slaby: ['lotniskowiec'] },
    fregata:    { mocny: ['podwodny'], slaby: ['lotniskowiec'] },
    podwodny:   { mocny: ['lotniskowiec', 'desantowy', 'odstraszanie'], slaby: ['niszczyciel', 'fregata'] },
    lotniskowiec: { mocny: ['niszczyciel', 'fregata', 'desantowy'], slaby: ['podwodny'] }
  };
  // Fabryki zbrojeniowe (klucze z BUDYNKI) – po kolei, jak w sklepie
  Z.FABRYKI = Object.keys(Z.BUDYNKI).filter(k => Z.BUDYNKI[k].fabryka);
  Z.RODZAJE_WOJSK = {
    wojsko:    { nazwa: 'Wojska lądowe', ikona: '🪖' },
    lotnictwo: { nazwa: 'Lotnictwo', ikona: '✈️' },
    flota:     { nazwa: 'Marynarka wojenna', ikona: '🚢' }
  };
  // nazwa sprzętu w danym scenariuszu
  Z.nazwaSprzetu = (stan, typ) => { const S = Z.SPRZET[typ]; return S ? S.nazwy[(stan && Z.scen(stan).sprzet) || Z.epoka(stan)] : typ; };

  // ---- Fortyfikacje (Sklep → Zbrojenia): stawiane na wybranym miejscu własnego terytorium albo zajętej części ziemi wroga ----
  // obrona = premia do obrony, gdy linia frontu jest blisko (ZASADY.umocnienia.zasieg); koszt ×10 mln $; tury = czas budowy
  Z.UMOCNIENIA = {
    okopy:   { nazwa: 'Okopy', ikona: '⛏️', koszt: 1.5, sur: {}, tury: 1, obrona: 0.05, opis: 'tanie i szybkie: +5% obrony' },
    miny:    { nazwa: 'Pole minowe', ikona: '💣', koszt: 2, sur: { zelazo: 1 }, tury: 1, obrona: 0.06, opis: '+6% obrony; spowalnia natarcie wojsk pancernych' },
    zapory:  { nazwa: 'Zapory przeciwpancerne', ikona: '🧱', koszt: 3, sur: { cement: 1 }, tury: 1, obrona: 0.07, opis: '„zęby smoka” i rowy: +7% obrony' },
    bunkry:  { nazwa: 'Bunkry', ikona: '🏯', koszt: 6, sur: { stal: 1, cement: 2 }, tury: 2, obrona: 0.1, opis: 'żelbetowe schrony bojowe: +10% obrony' },
    schrony: { nazwa: 'Schrony przeciwlotnicze', ikona: '🛡️', koszt: 4, sur: { cement: 1 }, tury: 1, obrona: 0.03, przeciwlotniczy: true, opis: '+3% obrony; budynki w pobliżu częściej przetrwają naloty (60%)' },
    rejon:   { nazwa: 'Umocniony rejon', ikona: '🏰', koszt: 15, sur: { stal: 1, cement: 6 }, tury: 2, obrona: 0.2, opis: 'pas umocnień z bunkrami i polami minowymi: +20% obrony' }
  };

  // Polityka ludnościowa (akcja „polityka”): jedna naraz, zmiana co „tury” tur. przyrost = pkt na turę, koszt = ×10 mln $ za każde 100 tys. mieszkańców na turę,
  // poparcie = kroki poziomu docelowego, zuzycie = zmiana zużycia paliw przez obywateli, naplyw = część ludności, która co turę przyjeżdża z państw o niższym poparciu
  Z.POLITYKI = {
    prorodzinna: { nazwa: 'Polityka prorodzinna', ikona: '👶', przyrost: 0.01, koszt: 0.3, opis: 'dopłaty dla rodzin: ludność rośnie szybciej o 1 pkt proc. na turę' },
    imigracja:   { nazwa: 'Otwarte granice', ikona: '🧳', naplyw: 0.02, poparcie: -0.5, opis: 'co turę przyjeżdża do 2% ludności z państw, w których żyje się gorzej (niższe poparcie); one tych ludzi tracą. Poparcie dąży do poziomu niższego o 2,5%' },
    kontrola:    { nazwa: 'Kontrola urodzeń', ikona: '📉', przyrost: -0.02, poparcie: -0.4, zuzycie: -0.15, opis: 'ludność rośnie wolniej o 2 pkt proc. (może maleć), a obywatele zużywają o 15% mniej paliw. Poparcie dąży do poziomu niższego o 2%' }
  };
  Z.POLITYKA_TURY = 3;

  // ---- Znaczniki na mapie ---------------------------------------------------------------
  // Każdy obiekt na mapie to symbol + kolor, tak jak na mapie historycznej. Pierwsza wartość to klucz symbolu
  // z katalogu wspolne/symbole.js (lista: wspolne/SYMBOLE.md), druga – kolor. Kopalnie biorą symbol surowca.
  Z.ZNAKI = {
    budynki: {
      firma: ['przemysl', '#f5c542'], warsztat: ['warsztat', '#f5c542'],
      magazyn: ['magazyn', '#dcb07a'],
      huta: ['huta', '#c9d3e6'], rafineria: ['ropa', '#ffb86b'], hutaAl: ['huta', '#9fd4ff'], fabElek: ['fabryka-samochodow', '#7ef0c8'], chemia: ['zaklady-chemiczne', '#e8a5ff'], cementownia: ['przemysl', '#cfc6b8'], farma: ['zboze', '#b7e07a'], wiatrak: ['elektrownia-wiatrowa', '#a7f3d0'], panele: ['elektrownia-sloneczna', '#fde047'],
      elektrownia: ['energia', '#fde047'], port: ['kotwica', '#7dd3fc'], atomowa: ['elektrownia-jadrowa', '#a3e635'], laboratorium: ['atom', '#c4b5fd'],
      koszary: ['namiot', '#fb923c'], zaklPancerne: ['fabryka-czolgow', '#fb923c'], zaklArtylerii: ['dzialo', '#fb923c'], zaklRakietowe: ['rakieta', '#fb923c'],
      zaklSmiglowcow: ['smiglowiec', '#fb923c'], zaklPojazdow: ['ciezarowka', '#fb923c'], zaklLotnicze: ['fabryka-samolotow', '#fb923c'], stoczniaWoj: ['stocznia', '#fb923c'],
      uczelnia: ['nauka', '#c4b5fd'], szpital: ['szpital', '#f9a8d4'],
      liceum: ['kultura', '#c4b5fd'],
      osiedle: ['miasto-panorama', '#86efac'], automat: ['fabryka-samochodow', '#c4b5fd'], recykling: ['zaklady-chemiczne', '#86efac'], akademia: ['lornetka', '#cbd5e1'], szkolaKW: ['klodka', '#cbd5e1'], centrum: ['pomysl', '#c4b5fd']
    },
    // wykryte w śledztwie: afera korupcyjna i obca siatka agentów (znak przy budynku); ambasada i konsulat w obcej stolicy
    korupcja: ['moneta', '#f87171'], siatka: ['konspiracja', '#f87171'], ambasada: ['dwie-flagi', '#5eead4'], konsulat: ['rzad', '#5eead4'],
    surowce: {
      wegiel: ['wegiel', '#c2c8d8'], ropa: ['szyb-naftowy', '#b9a3ff'], gaz: ['gaz', '#ffa45c'], zelazo: ['ruda', '#f0997b'],
      uran: ['uran', '#a3e635'], rzadkie: ['metale-rzadkie', '#67e8f9'], kobalt: ['kobalt', '#6fb1ff'], zloto: ['zloto', '#f5c542'],
      stal: ['huta', '#c9d3e6'], paliwo: ['ropa', '#ffb86b'], zywnosc: ['zboze', '#b7e07a'],
      boksyt: ['ruda', '#d98a5b'], aluminium: ['huta', '#9fd4ff'], elektronika: ['fabryka-samochodow', '#7ef0c8'], chemikalia: ['zaklady-chemiczne', '#e8a5ff'], cement: ['przemysl', '#cfc6b8'],
      kauczuk: ['eks-wyspa', '#7fd6a3'], nikiel: ['kobalt', '#cfd8e6'], rosliny: ['galazka', '#7fe08a'], beryl: ['diament', '#7fe0b0'], mangan: ['kobalt', '#a78bfa'], neodym: ['metale-rzadkie', '#f0abfc'], lit: ['energia', '#a7f3d0'], dane: ['eks-serwer', '#93c5fd'], iryd: ['diament', '#e2e8f0'], hel3: ['atom', '#fde68a']
    },
    inwestycja: ['firma-zagraniczna', '#34d399'],
    // stolica = miasto z koroną, miasto = panorama bloków (kolor miasta nadaje mapa: twoje / wroga / sojusznika / inne)
    stolica: ['stolica-panorama', '#f5c542'], stolicaWroga: ['stolica-panorama', '#f87171'], stolicaSojusznika: ['stolica-panorama', '#4ade80'], stolicaInna: ['stolica-panorama', '#e8ecff'],
    miasto: 'miasto-panorama', miastoStolica: 'stolica-panorama',
    // symbole z js/symbole-gry.js: sprzęt i rodzaje wojsk (pomarańczowe jak fabryki broni), generałowie, broń masowego rażenia, osłony, nasłuch / satelita, bazy
    sprzet: Object.fromEntries(Object.keys(Z.SPRZET).map(t => [t, ['spr-' + t, '#fb923c']])),
    rodzaje: { wojsko: ['rw-wojsko', '#fb923c'], lotnictwo: ['rw-lotnictwo', '#fb923c'], flota: ['rw-flota', '#fb923c'] },
    generalowie: { oblezenie: ['gen-oblezenie', '#f5c542'], desant: ['gen-desant', '#f5c542'], kontratak: ['gen-kontratak', '#f5c542'], strateg: ['gen-strateg', '#f5c542'], medyk: ['gen-medyk', '#f5c542'], szkoleniowiec: ['gen-szkoleniowiec', '#f5c542'], namiestnik: ['gen-namiestnik', '#f5c542'],
      szturm: ['gen-szturm', '#f5c542'], obrona: ['gen-obrona', '#f5c542'], pancerny: ['gen-pancerny', '#f5c542'], lotnik: ['gen-lotnik', '#f5c542'], admiral: ['gen-admiral', '#f5c542'], logistyk: ['gen-logistyk', '#f5c542'], teren: ['gen-teren', '#f5c542'] },
    bronie: { chem: ['br-chem', '#a3e635'], bio: ['br-bio', '#a3e635'], atom: ['br-atom', '#fde047'], rakiety: ['rakieta', '#fb923c'] },
    obrona: { maski: ['ob-maski', '#7dd3fc'], szczep: ['ob-szczep', '#7dd3fc'], schrony: ['ob-schrony', '#7dd3fc'], tarcza: ['ob-tarcza', '#7dd3fc'] },
    oczy: { 1936: ['oko-nasluch', '#cbd5e1'], 2026: ['oko-satelita', '#cbd5e1'] },
    // sektory ekspansji (js/ekspansja-dane.js): klucz = pole „znak” sektora albo jego obszar
    ekspansja: { wyspy: ['eks-wyspa', '#7fd6a3'], bezludna: ['eks-skaly', '#c2ccd9'], arktyka: ['eks-kra', '#a5e3f5'], bieguny: ['eks-biegun', '#a5e3f5'], grenlandia: ['eks-lodowiec', '#a5e3f5'], lodolamacz: ['eks-lodolamacz', '#a5e3f5'], ropa: ['szyb-naftowy', '#b9a3ff'], gaz: ['gaz', '#ffa45c'], rzadkie: ['metale-rzadkie', '#67e8f9'], zelazo: ['ruda', '#f0997b'], antarktyda: ['eks-stacja', '#d5ecf7'], tama: ['elektrownia-wodna', '#6fb1ff'], slonce: ['elektrownia-sloneczna', '#f5c542'], budowy: ['elektrownia-sloneczna', '#f5c542'], las: ['galazka', '#7fe08a'], dzungle: ['galazka', '#7fe08a'], gora: ['gory', '#d5ecf7'], gory: ['gory', '#d5ecf7'], szlak: ['pociag', '#f5c542'], korytarze: ['pociag', '#f5c542'], kanal: ['kanal', '#7dd3fc'], kanaly: ['kanal', '#7dd3fc'], ciesnina: ['ciesnina', '#7dd3fc'], siec: ['eks-siec', '#7fd6a3'], serwer: ['eks-serwer', '#7dd3fc'], cyber: ['eks-siec', '#7fd6a3'], badania: ['eks-stacja', '#c4b5fd'], ryby: ['eks-ryba', '#8fd3ee'], kabel: ['eks-kabel', '#f5c542'], dno: ['eks-dno', '#6fb1ff'], platforma: ['eks-platforma', '#b9a3ff'], wiatr: ['elektrownia-wiatrowa', '#a7f3d0'], sztuczna: ['eks-sztuczna', '#7fd6a3'], kosmos: ['eks-ksiezyc', '#d8dfec'], stacja: ['eks-orbita', '#7dd3fc'], mars: ['eks-planeta', '#f0997b'], satelita: ['oko-satelita', '#c4b5fd'], program: ['rakieta', '#c4b5fd'], radar: ['oko-nasluch', '#7dd3fc'] },
    baza: ['baza', '#f5c542'], bazaWroga: ['baza', '#f87171'], bazaInna: ['baza', '#cbd5e1'],
    ciesnina: ['ciesnina', '#7dd3fc'], kanal: ['kanal', '#7dd3fc'],
    szlak: ['statek', '#bfe3ff'], szlakMoj: ['statek', '#f5c542'], blokada: ['blokada', '#f87171'],
    // znacznik wojny na terytorium walczącego państwa – kolor mówi, jak mu idzie; satelita dostaje kolor patrona
    wojnaWygrana: ['bitwa', '#4ade80'], wojnaRemis: ['bitwa', '#f5c542'], wojnaPrzegrana: ['bitwa', '#f87171'], satelita: ['panstwo-satelickie', '#e8ecff'],
    // fortyfikacje (kolor: własne / wroga / pozostałe nadaje mapa)
    umocnienia: { okopy: 'okop', miny: 'mina', zapory: 'barykada', bunkry: 'bunkier', schrony: 'tarcza', rejon: 'twierdza' }
  };
  // symbol i kolor znacznika budynku (o = { typ, s }) – kopalnie i małe kopalnie pokazują wydobywany surowiec
  Z.znakBudynku = o => (o.s && Z.ZNAKI.surowce[o.s]) || Z.ZNAKI.budynki[o.typ] || ['przemysl', '#f5c542'];

  // ---- Operacje tajne (skuteczność: twój wywiad zagraniczny przeciw wywiadowi wewnętrznemu celu) ----
  Z.OPERACJE = {
    terror:   { nazwa: 'Atak terrorystyczny', ikona: '💣', koszt: 40, opis: 'poparcie społeczne w państwie celu −10%' },
    sabotaz:  { nazwa: 'Sabotaż infrastruktury', ikona: '💥', koszt: 50, opis: 'uszkadza budynek albo przerywa budowę: budynek traci 1–3 poziomy i stoi, dopóki właściciel go nie odbuduje (na poziomie 1 może zniknąć); gdy nie ma budynków: straty 8% skarbca celu' },
    // dywersje: dzial = piechota traci jeden krok (nie niżej niż ZASADY.minWojsko); kat = niszczy część sprzętu tego rodzaju wojsk
    dywersja: { nazwa: 'Dywersja w armii', ikona: '🧨', koszt: 50, dzial: 'wojsko', opis: 'piechota celu −50 tys. żołnierzy (nie spadnie poniżej 100 tys.)' },
    dywersjaF: { nazwa: 'Dywersja we flocie', ikona: '⚓', koszt: 50, kat: 'flota', opis: 'niszczy 10% okrętów celu (co najmniej jeden)' },
    dywersjaL: { nazwa: 'Dywersja w lotnictwie', ikona: '🛩️', koszt: 50, kat: 'lotnictwo', opis: 'niszczy 10% samolotów celu (co najmniej jeden)' },
    korupcja: { nazwa: 'Korumpowanie urzędników', ikona: '💸', koszt: 35, opis: 'afera korupcyjna w losowym budynku celu: jego podatki −6%, koszty +3%, dopóki jej nie wykryje' },
    wplywy:   { nazwa: 'Siatka agentów', ikona: '🎭', koszt: 35, opis: 'twoja siatka agentów w losowym budynku celu: jego podatki −4%, twoje operacje przeciw niemu łatwiejsze' },
    kradziez: { nazwa: 'Kradzież technologii', ikona: '💾', koszt: 60, opis: 'cel traci 5 tys. naukowców, a ty ich zyskujesz (cel musi mieć ich więcej)' },
    // wersja 18 (ZASADY.tajne): co = 'elektrownia' albo 'kolej'; sprzet = rodzaj sprzętu; miasto = miasto celu; s = surowiec; wobec = trzecie państwo
    cyber:      { nazwa: 'Cyberatak', ikona: '🖥️', koszt: 45, wybor: 'co', opis: 'elektrownia albo kolej celu stoi przez 2 tury (bez kolei nie ma mobilizacji, premii do PKB i podwójnych dostaw lądem)' },
    werbunek:   { nazwa: 'Werbunek oficerów', ikona: '🎖️', koszt: 55, wybor: 'sprzet', opis: 'oficer celu dezerteruje z częścią sprzętu: 3% sztuk wybranego typu (co najmniej 1) przechodzi do ciebie' },
    strajki:    { nazwa: 'Podżeganie strajków', ikona: '✊', koszt: 40, wybor: 'miasto', opis: 'firmy w wybranym mieście celu nie pracują przez 2 tury, a poparcie w kraju spada o 2,5%' },
    zamach:     { nazwa: 'Zamach na naukowców', ikona: '🎯', koszt: 50, opis: 'cel traci 3 tys. naukowców' },
    magazyn:    { nazwa: 'Kradzież z magazynu', ikona: '📦', koszt: 40, wybor: 's', opis: 'część zapasu wybranego surowca celu (do 3 000 t albo 30 kg) przechodzi do ciebie w następnej turze' },
    podwojni:   { nazwa: 'Podwójni agenci', ikona: '🃏', koszt: 50, opis: 'cel traci 5% agentów wywiadu zagranicznego, ty zyskujesz połowę tego; przez 4 tury wykrywasz każdą jego operację przeciw tobie' },
    dezinformacja: { nazwa: 'Dezinformacja', ikona: '📰', koszt: 35, wybor: 'wobec', opis: 'fałszywe raporty: relacje celu z wybranym państwem −20' }
  };

  // ---- Działania wojenne (tylko przeciw państwu, z którym trwa wojna; każde raz na turę na wroga) ----
  // wym = potrzebny sprzęt: { typy: [...], ile } – razem co najmniej tyle sztuk tych typów (piechota: tysiące żołnierzy)
  // zasięg (Z.zasiegOperacji): lad = tylko przez granicę lądową; transport = przez morze sprzęt płynie okrętami desantowymi
  // (ZASADY.transport); morze / daleko = dodatkowy sprzęt przy celu za morzem / na drugim końcu świata; wybrzeze = cel musi mieć brzeg
  Z.ATAKI = {
    ofensywa:  { nazwa: 'Ofensywa', ikona: '⚔️', koszt: 8, sur: { ropa: 2, zelazo: 2 }, wym: { typy: ['abrams', 'bradley', 'stryker'], ile: 20 }, transport: true, opis: 'natychmiastowe natarcie piechoty z czołgami i wozami bojowymi – front przesuwa się od razu (w stronę silniejszego), obie strony tracą żołnierzy i sprzęt' },
    nalot:     { nazwa: 'Nalot na infrastrukturę', ikona: '✈️', koszt: 10, sur: { ropa: 2 }, wym: { typy: ['b2', 'b52'], ile: 2 }, opis: 'bombowce niszczą losowy budynek wroga (gdy ich nie ma: straty 5% skarbca) i obniżają poparcie o 1%' },
    uderzenie: { nazwa: 'Uderzenie rakietowe', ikona: '🚀', koszt: 8, sur: { zelazo: 1, ropa: 1 }, wym: { typy: ['himars'], ile: 6 }, lad: true, opis: 'wyrzutnie rakiet uderzają w tyły: wróg traci 25 tys. żołnierzy i 5% sprzętu lądowego' },
    // front: true = działanie od razu przesuwa front; lad: true = potrzebna granica lądowa z wrogiem
    artyleria: { nazwa: 'Ostrzał artyleryjski', ikona: '💥', koszt: 5, sur: { zelazo: 2 }, wym: { typy: ['m109'], ile: 6 }, front: true, lad: true, opis: 'pewny, mały krok: front przesuwa się o kilka punktów na twoją korzyść, wróg traci 10 tys. żołnierzy, a ostrzał burzy jedną jego fortyfikację przy froncie' },
    pancerne:  { nazwa: 'Uderzenie pancerne', ikona: '🚜', koszt: 16, sur: { ropa: 4, zelazo: 4 }, wym: { typy: ['abrams'], ile: 30 }, front: true, transport: true, opis: 'ryzykowne przełamanie czołgami: udane przesuwa front o 25, nieudane cofa go o 8 i kosztuje 30 tys. żołnierzy i 10% czołgów' },
    powietrzne: { nazwa: 'Ofensywa powietrzna', ikona: '🛩️', koszt: 10, sur: { ropa: 3 }, wym: { typy: ['f22', 'f35', 'f16', 'a10'], ile: 12 }, daleko: [{ typy: ['ford', 'kc46'], ile: 1 }], front: true, rodzaj: 'lotnictwo', opis: 'myśliwce i samoloty szturmowe przeciw lotnictwu wroga: przewaga w powietrzu przesuwa front (od −10 do +20), obie strony tracą samoloty' },
    morskie:   { nazwa: 'Wsparcie floty', ikona: '🚢', koszt: 10, sur: { ropa: 3 }, wym: { typy: ['burke', 'constellation'], ile: 2 }, wybrzeze: true, front: true, rodzaj: 'flota', opis: 'niszczyciele i fregaty przeciw flocie wroga: ostrzał wybrzeża i odcięcie dostaw przesuwają front (od −10 do +20), obie strony tracą okręty' },
    kontratak: { nazwa: 'Kontratak', ikona: '↩️', koszt: 8, sur: { ropa: 2, zelazo: 2 }, front: true, opis: 'tylko gdy przegrywasz: natarcie z premią +30% siły odzyskuje teren, ale nie przesunie frontu dalej niż do punktu wyjścia' }
  };

  // ---- Operacje specjalne wojsk (jedna na turę dla każdego rodzaju wojsk) ----------------
  // rodzaj = który rodzaj wojsk ją wykonuje; wym = potrzebny sprzęt (jak w ATAKI); wrogie = o ile psuje relacje z celem;
  // wojna = tylko przeciw państwu, z którym trwa wojna; cel = czy wybiera się państwo; pewna = zawsze się udaje
  Z.SPECJALNE = {
    rajd:     { rodzaj: 'wojsko', nazwa: 'Rajd komandosów', ikona: '🗡️', wym: { typy: ['blackhawk'], ile: 4 }, daleko: [{ typy: ['america', 'ford'], ile: 1 }], koszt: 8, sur: { ropa: 1 }, cel: true, wrogie: 30,
                opis: 'komandosi ze śmigłowców transportowych – łup: 10% skarbca celu (najwyżej 400 mln $) i do 8 000 t (80 kg) jego najcenniejszego zapasu' },
    misja:    { rodzaj: 'wojsko', nazwa: 'Misja stabilizacyjna', ikona: '🕊️', wym: { typy: ['stryker'], ile: 10 }, morze: [{ typy: ['c130', 'america'], ile: 1 }], koszt: 6, sur: { ropa: 1 }, cel: true, pewna: true,
                opis: 'żołnierze na transporterach pomagają innemu państwu: jego poparcie +2,5%, wasze relacje +15, a ty zyskujesz 2 placówki dyplomatyczne' },
    blokada:  { rodzaj: 'flota', nazwa: 'Blokada portów', ikona: '⛔', wym: { typy: ['burke'], ile: 2 }, wybrzeze: true, koszt: 12, sur: { ropa: 2 }, cel: true, wrogie: 30,
                opis: 'niszczyciele zamykają porty: przez 4 tury cel płaci za surowce masowe z kontraktów +50% i czeka na nie o turę dłużej – a tę dopłatę dostajesz ty' },
    konwoj:   { rodzaj: 'flota', nazwa: 'Przechwycenie transportu', ikona: '🏴‍☠️', wym: { typy: ['constellation', 'virginia'], ile: 1 }, koszt: 8, sur: { ropa: 1 }, cel: true, wrogie: 25,
                opis: 'fregata albo okręt podwodny przejmuje największą dostawę surowców płynącą do celu (dotrze do ciebie za 1 turę)' },
    desant:   { rodzaj: 'flota', nazwa: 'Desant morski', ikona: '🚢', wym: { typy: ['america'], ile: 1 }, wybrzeze: true, daleko: [{ typy: ['america'], ile: 3 }, { typy: ['burke', 'constellation'], ile: 3 }], koszt: 16, sur: { ropa: 3, zelazo: 2 }, cel: true, wojna: true,
                opis: 'tylko w czasie wojny: okręty desantowe zdobywają przyczółek – front od razu przesuwa się o 25 na twoją korzyść, także bez granicy lądowej' },
    most:     { rodzaj: 'lotnictwo', nazwa: 'Most powietrzny', ikona: '📦', wym: { typy: ['c130'], ile: 2 }, koszt: 3, sur: { ropa: 1 }, pewna: true,
                opis: 'samoloty transportowe: wszystkie twoje dostawy, które są w drodze, docierają natychmiast' },
    zwiad:    { rodzaj: 'lotnictwo', nazwa: 'Zwiad lotniczy', ikona: '🛰️', wym: { typy: ['mq9', 'e3'], ile: 2 }, daleko: [{ typy: ['e3', 'kc46', 'ford'], ile: 1 }], koszt: 4, sur: { ropa: 1 }, cel: true, wrogie: 5,
                opis: 'drony albo samoloty dowodzenia: przez 4 tury widzisz zadania, skarbiec, zapasy, tarcze i sprzęt celu (kliknij jego państwo na mapie)' },
    blokadaSzlaku: { rodzaj: 'flota', nazwa: 'Blokada szlaku morskiego', ikona: '🚫', wym: { typy: ['burke'], ile: 3 }, koszt: 18, sur: { ropa: 3 }, szlak: true, wrogie: 20,
                opis: 'przez 3 tury wszystkie państwa korzystające ze szlaku (oprócz ciebie i sojuszników) płacą za surowce masowe +50%, czekają turę dłużej i mają o połowę mniejszy dochód z umów handlowych; dopłaty trafiają do ciebie. Szansa zależy od przewagi nad najsilniejszą flotą na szlaku' },
    kaperstwo: { rodzaj: 'flota', nazwa: 'Przejmowanie statków', ikona: '⚓', wym: { typy: ['virginia'], ile: 1 }, koszt: 8, sur: { ropa: 1 }, szlak: true, wrogie: 25,
                opis: 'okręt podwodny przejmuje najcenniejszy transport płynący wybranym szlakiem (nie swój i nie sojusznika); szansa zależy od przewagi twojej floty nad flotą państwa, do którego płynie; okradzione państwo przez 3 tury pływa w konwojach i jest bezpieczne' },
    bombowce: { rodzaj: 'lotnictwo', nazwa: 'Nalot z zaskoczenia', ikona: '💥', wym: { typy: ['b2'], ile: 1 }, koszt: 15, sur: { ropa: 3 }, cel: true, wrogie: 45,
                opis: 'bombowiec niewidzialny dla radarów, bez wypowiadania wojny: niszczy losowy budynek celu (najbardziej rozbudowany traci poziom) i obniża poparcie o 2,5%' },
    // wersja 18: alt = sprzęt do wyboru (wystarczy jedna z list); wym2 = drugi wymóg naraz; miasto = wybiera się miasto; sojusznik = cel to sojusznik
    zrzut:    { rodzaj: 'lotnictwo', nazwa: 'Zrzut zaopatrzenia', ikona: '🪂', wym: { typy: ['c130'], ile: 2 }, koszt: 5, sur: { ropa: 1 }, miasto: true,
                opis: 'samoloty transportowe dostarczają zapasy do okrążonego miasta (twojego albo sojusznika): +1 tura zapasów; szansa zależy od lotnictwa wroga' },
    miny:     { rodzaj: 'flota', nazwa: 'Zaminowanie portu', ikona: '💣', wym: { typy: ['virginia'], ile: 1 }, koszt: 12, sur: { ropa: 1 }, cel: true, wrogie: 30,
                opis: 'okręt podwodny minuje porty celu: przez 3 tury nie działają (bez podwójnych dostaw morskich i premii portu)' },
    kolej:    { rodzaj: 'lotnictwo', nazwa: 'Bombardowanie kolei', ikona: '🛤️', alt: [{ typy: ['b2'], ile: 1 }, { typy: ['b52'], ile: 2 }], koszt: 12, sur: { ropa: 2 }, cel: true, wojna: true,
                opis: 'tylko w czasie wojny: bombowce niszczą jeden poziom kolei wroga (słabsza mobilizacja, dostawy i PKB)' },
    pokaz:    { rodzaj: 'wojsko', nazwa: 'Pokaz siły', ikona: '🎌', alt: [{ typy: ['abrams'], ile: 20 }, { typy: ['burke'], ile: 4 }], koszt: 8, sur: { ropa: 1 }, cel: true, pewna: true, wrogie: 10,
                opis: 'manewry przy granicy celu (czołgi tylko przez granicę lądową, za morzem – niszczyciele): przez 3 tury twoja przewaga w ultimatach wobec niego +20%; jego sąsiedzi −5 relacji z tobą' },
    spadochron: { rodzaj: 'lotnictwo', nazwa: 'Desant spadochronowy', ikona: '🪂', wym: { typy: ['c130'], ile: 4 }, wym2: { typy: ['piechota'], ile: 10 }, koszt: 15, sur: { ropa: 2 }, cel: true, wojna: true, miasto: true, szansa: 0.5,
                opis: 'tylko w czasie wojny: desant okrąża wybrane miasto wroga przy froncie; szansa 50%, przy porażce ginie (4 samoloty i 10 tys. żołnierzy)' },
    eskorta:  { rodzaj: 'flota', nazwa: 'Eskorta konwojów', ikona: '🛡️', wym: { typy: ['constellation'], ile: 2 }, wym2: { typy: ['burke'], ile: 1 }, koszt: 6, sur: { ropa: 1 }, pewna: true,
                opis: 'fregaty i niszczyciel chronią twoje dostawy przez 3 tury: przechwycenie transportu, przejmowanie statków i blokada portów mają przeciw tobie o połowę mniejszą szansę' },
    drony:    { rodzaj: 'lotnictwo', nazwa: 'Uderzenie dronów', ikona: '🛸', wym: { typy: ['mq9'], ile: 4 }, daleko: [{ typy: ['kc46', 'ford'], ile: 1 }], koszt: 6, sur: { ropa: 1 }, cel: true, wrogie: 30, obiekt: true,
                opis: 'bez wypowiadania wojny: drony niszczą jeden poziom wybranego budynku celu (znanego ze zwiadu albo w wybranym mieście); budynek na poziomie 1 znika' },
    manewry:  { rodzaj: 'wojsko', nazwa: 'Wspólne manewry', ikona: '🤝', koszt: 4, sur: {}, cel: true, pewna: true, sojusznik: true,
                opis: 'ćwiczenia z sojusznikiem: relacje +10, przez 3 tury twoje wojsko i jego +5% siły' }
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
    gospodarcza: { nazwa: 'Koncesja gospodarcza', ikona: '💰', opis: 'przez 8 tur oddaje ci 20% swoich podatków i co turę 25% wydobycia wybranego surowca (gdy go nie wydobywa – 25% zapasu, najwyżej 2 000 t albo 20 kg)' },
    polityczna:  { nazwa: 'Koncesja polityczna', ikona: '🏛️', opis: 'zrywa wszystkie swoje sojusze i przez 8 tur nie zawrze nowych; twoje kontrakty u niego tańsze o 15%, umowa z nim daje 10% więcej, łatwiej z nim negocjować; rosną u niego obce wpływy, a jego dawni sojusznicy mają do ciebie żal' },
    wojskowa:    { nazwa: 'Koncesja wojskowa', ikona: '🪖', opis: 'demobilizuje 25% piechoty i oddaje ci na stałe 25% każdego typu sprzętu; na 8 tur twoje wojska mają +10% siły, a on traci premię obrońcy przeciw tobie; stawiasz też u niego bazę wojskową na stałe' },
    gwarancja:   { nazwa: 'Gwarancja nieagresji', ikona: '🛡️', opis: 'oddaje ci na stałe 20% swoich firm i fabryk, a ty przez 12 tur go nie zaatakujesz (pakt o nieagresji)' },
    embargo:     { nazwa: 'Embargo', ikona: '⛔', opis: 'przez 8 tur nie handluje ze wskazanym przez ciebie państwem (kontrakty wygasają, nowych nie podpisze)' }
  };

  // ---- Katastrofy ---------------------------------------------------------------------
  Z.KATASTROFY = {
    lokalne: ['trzesienie', 'huragan', 'powodz', 'tornado', 'susza', 'epidemia'],
    globalne: {
      kryzysNaftowy: { nazwa: 'Kryzys naftowy', opis: 'ropa i gaz w nowych kontraktach (także przemytniczych) droższe o 60%', tury: 3 },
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
    hybryda:     { nazwa: 'Wojna hybrydowa', opis: 'operacje tajne, ataki i operacje wojskowe są tańsze o 25%, a ich szansa jest większa o 10 punktów procentowych', tajneRabat: 0.75, tajneSzansa: 0.1, ataki: { cena: 0.75, szansa: 0.1 } },
    obrona:      { nazwa: 'Wojna obronna', opis: 'jako obrońca ma +50% siły zamiast +20%', obronca: 1.5 },
    mosad:       { nazwa: 'Mosad', opis: 'co turę +15 agentów wywiadu zagranicznego i +30 funkcjonariuszy kontrwywiadu', przyrost: { wywiadZ: 0.15, wywiadW: 0.15 } },
    opor:        { nazwa: 'Gospodarka oporu', opis: 'obce blokady cieśnin na to państwo nie działają', bezBlokad: true },
    rezerwisci:  { nazwa: 'Rezerwiści', opis: 'mobilizacja nie kosztuje surowców', darmowaMobilizacja: true },
    najludniejszy: { nazwa: 'Najludniejszy kraj świata', opis: 'ludność miast rośnie 2 razy szybciej, a w każdym mieście mieści się 1 budynek więcej', przyrostLud: 2, miejscaMiasto: 1 },
    gielda:      { nazwa: 'Giełda w Londynie', opis: 'sprzedaje surowce od ręki za 70% ceny zamiast 48%', sprzedaz: 0.7 },
    atom:        { nazwa: 'Energetyka jądrowa', opis: 'zaczyna grę z elektrownią atomową i zapasem uranu; w dawnych latach najpierw ze zwykłą elektrownią, a atomową dostaje za darmo, gdy przyjdzie epoka atomu', reaktor: { poziom: 1, uran: 8, tura: 10, dawniej: ['elektrownia', 2] } },
    inzynieria:  { nazwa: 'Niemiecka inżynieria', opis: 'huty, rafinerie i inne zakłady przerobowe dają o 40% więcej towaru, a ich budowa i rozbudowa jest tańsza o 20%', towar: 0.4, rabatBudowy: { typy: ['huta', 'rafineria', 'hutaAl', 'fabElek', 'chemia', 'cementownia'], ile: 0.8, rozbudowa: true } },
    armia:       { nazwa: 'Modernizacja armii', opis: 'rekrutacja i sprzęt lądowy tańsze o 30%', rabatSprzetu: { wojsko: 0.7 } },
    srodziemne:  { nazwa: 'Pan Morza Śródziemnego', opis: 'flota ma o 20% więcej siły, a działania wpływów w krajach nad Morzem Śródziemnym są tańsze o 30%', flota: 0.2, wplywy: { morze: 'srodziemne', cena: 0.7 } },
    kaizen:      { nazwa: 'Kaizen', opis: 'uczelnie i centra badawcze kształcą o 30% więcej naukowców', przyrostBudynkow: { technologia: 1.3 } },
    most:        { nazwa: 'Most między kontynentami', opis: 'umowy handlowe dają +12% podatków zamiast +8%', podatkiUmowa: 0.12 },
    biopaliwa:   { nazwa: 'Skarby Amazonii', opis: 'kopalnie wydobywają o 25% więcej, a miejsca w dżunglach, górach i na pustyniach są tańsze o 40% i dają o 40% więcej surowców', kopalnie: 0.25, eks: { obszary: ['dzungle'], cena: 0.6, sur: 1.4 } },
    czebole:     { nazwa: 'Czebole', opis: 'odkup budynków od inwestorów tańszy o 30%', rabatKupna: 0.7 },
    nikiel:      { nazwa: 'Nikiel i kobalt', opis: 'co turę +10 kg kobaltu za darmo', surowce: { kobalt: 1 } },
    opec:        { nazwa: 'Broń naftowa', opis: 'steruje ceną ropy na świecie, może odciąć ropę wybranym państwom i co turę bierze 2% wartości wszystkich kontraktów na ropę (od 30 do 100 mln $)', bronNaftowa: true, odKontraktow: { sur: ['ropa'], czesc: 0.02, min: 3, max: 10 } },
    kanal:       { nazwa: 'Brama między kontynentami', opis: 'dwie umowy handlowe więcej, kontrakty tańsze o 15%, a wojsko dociera do Europy, Azji, Afryki i na Bliski Wschód bez kary za odległość i bez okrętów desantowych', umowy: 2, rabatKart: 0.85, brama: ['europa', 'azja', 'afryka', 'wschod'] },
    oczy:        { nazwa: 'Pięcioro Oczu', opis: 'zawsze poznaje sprawcę operacji tajnej przeciw sobie', wykrywa: true },
    odporni:     { nazwa: 'Odporni na kryzysy', opis: 'kryzysy światowe (recesja, kryzys naftowy, pandemia, zator, krach złota) na to państwo nie działają, a chaos przy niskim poparciu nie niszczy działów', bezChaosu: true, bezKryzysow: true },
    platyna:     { nazwa: 'Złoto i platyna', opis: 'co turę +10 kg złota za darmo', surowce: { zloto: 1 } },
    saskatchewan:{ nazwa: 'Uran z Saskatchewan', opis: 'co turę +10 kg uranu za darmo', surowce: { uran: 1 } },
    maquiladora: { nazwa: 'Fabryki przy granicy', opis: 'każdy warsztat daje 4 mld $ PKB zamiast 2', pkbTyp: { warsztat: 4 } },
    turystyka:   { nazwa: 'Turystyka', opis: 'podatki +10%, gdy państwo nie toczy wojny', podatkiPokoj: 0.1 },
    banki:       { nazwa: 'Szwajcarskie banki', opis: 'złoto w banku drożeje o 20% na turę zamiast 10%, a pełna rezerwa złota daje +18% podatków zamiast +12%', bankProcent: 0.2, rezerwa: 1.5 },
    fundusz:     { nazwa: 'Fundusz majątkowy', opis: 'firmy zagraniczne tańsze o 30%, a budowa i rozbudowa własnych firm o 25%', rabatInwestycji: 0.7, rabatBudowy: { typy: ['firma'], ile: 0.75, rozbudowa: true } },
    wieden:      { nazwa: 'Wiedeń – stolica dyplomacji', opis: 'ambasady i konsulaty tańsze o 30%, każda umowa handlowa daje co turę dodatkowo 15 mln $, a relacje spadają o 25% wolniej', rabatPlacowek: 0.7, zaUmowe: 1.5, relacje: 0.75 },
    // zdolności z 26.12.2026; liczby czyta js/umiejetnosci.js (regiony, wpływy, ochotnicy) i js/ekspansja.js (eks)
    mostAmeryk:  { nazwa: 'Most dwóch Ameryk', opis: 'każda umowa handlowa z państwem z Ameryki daje firmom +4% PKB (najwyżej +20%), a kontrakty z sąsiadami są tańsze o 15%', firmyUmowa: { regiony: ['polnoc', 'poludnie'], za: 0.04, max: 0.2 }, kontraktySasiad: 0.85 },
    polnoc:      { nazwa: 'Pani Północy', opis: 'wszystko w Arktyce i na Grenlandii (w dawnych epokach także wyprawy polarne) jest tańsze o 35%, a placówki dają tam o 25% więcej surowców', eks: { obszary: ['arktyka', 'bieguny'], cena: 0.65, sur: 1.25 } },
    siec:        { nazwa: 'Sieć sojuszników', opis: 'działania wpływów na Bliskim Wschodzie tańsze o 30%, a w czasie wojny kraje pod wpływem przysyłają co turę ochotników', wplywy: { region: 'wschod', cena: 0.7 }, ochotnicy: { od: 25, ile: 3, max: 12 } },
    gorskie:     { nazwa: 'Wojska górskie', opis: 'wojsko ma +25% siły w obronie i w wojnie z krajami górskimi, a miejsca w górach są tańsze o 30%', gory: 0.25, eks: { znak: 'gora', cena: 0.7 } },
    eksportBroni:{ nazwa: 'Eksport broni', opis: 'za sprzęt sprzedany za granicę dostaje o 30% więcej pieniędzy, a fabryki broni pracują o 20% szybciej', eksportSprzetu: 1.3, fabryki: 1.2 },
    tysiacWysp:  { nazwa: 'Państwo tysiąca wysp', opis: 'wszystko na wyspach jest tańsze o 35%, a plantacje i bazy na wyspach dają o 25% więcej', eks: { obszary: ['wyspy'], cena: 0.65, bud: 1.25 } },
    glosAfryki:  { nazwa: 'Głos Afryki', opis: 'działania wpływów w Afryce tańsze o 30%, a każdy zaprzyjaźniony kraj afrykański daje +1% podatków (najwyżej +15%)', wplywy: { region: 'afryka', cena: 0.7 }, podatkiPrzyjaciel: { region: 'afryka', za: 0.01, max: 0.15 } },
    praca:       { nazwa: 'Tania siła robocza', opis: 'firmy, warsztaty i fabryki tańsze o 25%', rabatBudowy: { typy: ['firma', 'warsztat', 'koszary', 'zaklPancerne', 'zaklArtylerii', 'zaklRakietowe', 'zaklSmiglowcow', 'zaklPojazdow', 'zaklLotnicze', 'stoczniaWoj'], ile: 0.75 } }
  };
  // dawne zdolności w starych zapisach → nowe
  const DAWNE_ZDOLNOSCI = { gazociagi: 'hybryda', niezaangazowanie: 'najludniejszy', spichlerz: 'biopaliwa', ropa: 'opec', suez: 'kanal', kryzysy: 'odporni', przekazy: 'maquiladora', przemysl: 'inzynieria', madeinitaly: 'srodziemne' };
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
    minWojsko: -3,                 // najniższy poziom piechoty: 100 tys. żołnierzy – niżej nic jej nie zbije
    skarbStart: 60,
    // (węgiel, gaz, ropa i ruda wystarczają mniej więcej do 6.–7. tury, gdy mniejsze kraje mają już połowę eksportu)
    zapasStart: { wegiel: 14, gaz: 14, ropa: 24, zelazo: 20, stal: 8, paliwo: 5, zywnosc: 6, aluminium: 3, elektronika: 3, chemikalia: 3, cement: 20 },
    // ---- Gospodarka: światowe ceny, przetwórstwo, żywność, prąd, inflacja, giełda (js/gospodarka.js) ----
    finanse: {
      // cena świata: mnożnik ceny od popytu (zużycie i kontrakty) i podaży (wydobycie i eksport); 1 = jak na początku gry.
      // krok = największa zmiana na turę, sila = jak mocno działa popyt, odniesienie = jak szybko świat przyzwyczaja się do nowego popytu,
      // wstrzas = szansa na turę, że cena jednego surowca skoczy albo spadnie (o wstrzasIle, przez wstrzasTury tur)
      ceny: { min: 0.7, max: 1.5, krok: 0.06, sila: 0.6, szum: 0.02, odniesienie: 0.06, wstrzas: 0.08, wstrzasIle: [0.15, 0.3], wstrzasTury: 4, historia: 12 },
      // co budynek zabiera z magazynu (z) i co daje (na) na turę przy pełnej wartości (poziom 2); zapas miast na jedną turę zostaje nietknięty
      przerob: { huta: { z: { zelazo: 2, wegiel: 1 }, na: { stal: 2 } }, rafineria: { z: { ropa: 2 }, na: { paliwo: 2 } },
        hutaAl: { z: { boksyt: 2 }, na: { aluminium: 1.5 } }, fabElek: { z: { rzadkie: 0.6 }, na: { elektronika: 1.2 } }, chemia: { z: { gaz: 1, ropa: 0.6 }, na: { chemikalia: 2 } }, cementownia: { z: { wegiel: 1 }, na: { cement: 3.2 } } },
      ropaZaPaliwo: 1.5,           // na wojnie bez paliwa wojsko pali tyle razy więcej zwykłej ropy
      // żywność: zuzycie na 1 mln mieszkańców; na start rolnictwo każdego kraju pokrywa całe zużycie; farma × żyzność kraju (Z.ZYZNOSC)
      rola: { zuzycie: 1.5, farma: 2, zyznosc: [0.6, 0.8, 1, 1.3], nazwy: ['jałowa', 'słaba', 'dobra', 'żyzna'], susza: 0.5, suszaTury: 3 },
      // prąd w GW: sieć na start daje „zapas” × początkowe zużycie; bierze = zużycie budynku na poziomie 1 (dalej × poziom); miasto = na 1 mln ludzi;
      // gdy brakuje, budynki pracują słabiej w tej samej proporcji (najmniej „min”)
      prad: { zapas: 1.25, start: 1.1, min: 0.5, miasto: 1, poziom: [0, 1, 1.3, 1.7, 2.2], daje: { elektrownia: 6, atomowa: 12, wiatrak: 1.5, panele: 1.1 },
        // nadwyżka z własnych elektrowni sprzedaje się sama za granicę: pieniądze za 1 GW na turę, najwyżej taka część własnego zużycia
        eksport: { cena: 0.9, max: 0.6 },
        bierze: { firma: 0.6, warsztat: 0.25, kopalnia: 0.3, szyb: 0.1, huta: 1, rafineria: 0.8, hutaAl: 2.4, fabElek: 1, chemia: 0.8, cementownia: 0.6, koszary: 0.2, zaklPancerne: 0.6, zaklArtylerii: 0.6, zaklRakietowe: 0.6, zaklSmiglowcow: 0.6, zaklPojazdow: 0.6, zaklLotnicze: 0.6, stoczniaWoj: 0.6,
          port: 0.3, uczelnia: 0.3, centrum: 0.4, laboratorium: 0.6, szpital: 0.3, automat: 0.5, recykling: 0.5, liceum: 0.15, akademia: 0.15, szkolaKW: 0.15 } },
      // inflacja w punktach procentowych: dąży do sumy przyczyn (najwyżej „krok” na turę); ponad „bez” podnosi wszystkie koszty (1 punkt = 1%),
      // ponad „gniew” obniża poparcie (krok po 5% za każde „poparcie” punktów); stopy: 0 niskie, 1 zwykłe, 2 wysokie (podatki = premia)
      inflacja: { baza: 2, krok: 1.5, max: 40, bez: 2, gniew: 6, poparcie: 10, ceny: 15, wojna: 3, gw: 2, prad: 10, braki: 3, podatki: [1, 0, -1], budzet: [-0.5, 0, 1],
        stopy: [{ v: 3, podatki: 0.03 }, { v: 0, podatki: 0 }, { v: -4, podatki: -0.05 }], co: 3, dodruk: { kwota: 0.8, v: 6, spadek: 1, przerwa: 4 } },
      // giełda: cena 1% udziałów = PKB (mld $) × cena × kurs; dywidenda 1% na turę = PKB × dywidenda; kurs waha się co turę o „szum”
      gielda: { cena: 0.03, dywidenda: 0.0025, prowizja: 0.03, min: 0.5, max: 1.8, szum: 0.12, powrot: 0.1, wojna: 0.12, kryzys: 0.03, ruch: 0.004, naPanstwo: 25, razem: 60, naTure: 10, historia: 12 }
    },
    // bonusy przed grą
    // karty bonusów: rodzaje pięciu zakrytych kart (kolejność losowa): same plusy / plusy i minusy / same minusy
    // (wartości w krokach działów; gospodarka: 1 krok = 1 firma na start, korupcja i wpływy = afery i obce siatki w budynkach)
    // karta mieszana: strata = największy minus działu, afery = najwięcej afer i siatek; dodatki = szanse na 0, 1, 2 albo 3 dodatki (Z.DODATKI_KART);
    // dodatkiPlusy = to samo dla kart „same plusy” (0–2 dodatki);
    // budynki = każda karta ma też budynki na start (zestaw jednego z pakietów);
    // aiZetony = jaka część mocarstw komputera zamiast karty bierze pakiet bonusów
    // wzmocnienie = tyle kroków więcej dostaje każdy plus poza gospodarką (firma na start jest warta więcej niż krok innego działu)
    karty: { wzmocnienie: 1, strata: 2, afery: 1, dodatki: [0.1, 0.3, 0.4, 0.2], dodatkiPlusy: [0.35, 0.45, 0.2], budynki: true, aiZetony: 0.2, sklad: ['plusy', 'plusy', 'mieszana', 'mieszana', 'mieszana'] },   // pięć kart w losowej kolejności: 2 × same plusy, 3 × mieszane (decyzja z 21.12.2026 – bez karty „same minusy”)
    // pakiet bonusów (zamiast karty, zasady z 26.12.2026): gracz wybiera jeden z gotowych pakietów (Z.PAKIETY – 5 stałych bonusów), a wysokość
    // każdego bonusu losuje się osobno, tak jakby leżało na nim „stawka” żetonów. Bez strat: najgorszy wynik to mały plus.
    // „progi” = [stawka, szanse na wyniki] – między progami szanse zmieniają się płynnie; „dzial” = ile kroków działu daje wynik
    // (premie specjalne: Z.PREMIE[...].wartosci); wynik „dobry plus” jest wart mniej więcej 20–25% dochodu na starcie
    zetony: { stawka: 20, rzuty: 5,   // rzuty = tyle razy gracz może przelosować wyniki pakietu
      dzial: { gospodarka: [1, 2, 4, 6], wojsko: [2, 3, 5, 8], wywiadZ: [2, 4, 6, 9], wywiadW: [2, 4, 6, 9], dyplomacja: [2, 4, 6, 8], technologia: [2, 4, 6, 8], stabilnosc: [2, 4, 6, 8] },
      progi: [[0, [0.8, 0.17, 0.03, 0]], [20, [0.4, 0.38, 0.17, 0.05]], [40, [0.2, 0.38, 0.29, 0.13]], [60, [0.1, 0.32, 0.36, 0.22]], [100, [0, 0.2, 0.4, 0.4]]], nazwy: ['mały plus', 'dobry plus', 'duży plus', 'wielki plus'] },
    // start gospodarki: każde państwo dostaje tyle firm i warsztatów na danym poziomie (rozstawionych na swoich ziemiach)
    gospodarka: { firmy: 8, warsztaty: 2, poziom: 2, firmyZaKrok: 1 },
    // poziom trudności (wybierany przy starcie): agresja = mnożnik skłonności komputera do wojen, ultimatum i operacji;
    // sojusze = mnożnik chęci do sojuszy; czlowiek = jak bardzo komputer upatruje sobie gracza jako cel (0–1);
    // przewaga = jaka przewaga sił wystarcza komputerowi do wojny; koalicja = szansa, że dołączy do wojny z graczem
    trudnosc: {
      spokojny:  { nazwa: 'Spokojni', opis: 'rywale rzadko zaczynają wojny, zawierają mało sojuszy i nie upatrują sobie graczy', agresja: 0.5, sojusze: 0.6, czlowiek: 0, przewaga: 1.4, koalicja: 0 },
      normalny:  { nazwa: 'Normalni', opis: 'rywale walczą, gdy mają przewagę, i czasem biorą na cel gracza', agresja: 1, sojusze: 1, czlowiek: 0.4, przewaga: 1.25, koalicja: 0.1 },
      agresywny: { nazwa: 'Agresywni', opis: 'częste wojny, więcej sojuszy (także przeciw tobie), koalicje dołączające do twoich wojen', agresja: 1.7, sojusze: 2.2, czlowiek: 1, przewaga: 1.1, koalicja: 0.25 }
    },
    // sprzęt wojskowy i fabryki zbrojeniowe
    zbrojenia: {
      rabaty: [0, 0, 0.05, 0.1, 0.15],   // rabat od ceny sprzętu przy najlepszej fabryce danego typu na poziomie 1–4
      import: 1.25,                // zamówienie w obcej fabryce: tyle razy drożej (całą kwotę dostaje sprzedawca)
      importRelacje: 20,           // potrzebne relacje ze sprzedawcą
      surowce: { wojsko: { zelazo: 0.1 }, flota: { zelazo: 0.1 }, lotnictwo: { aluminium: 0.04, elektronika: 0.02 }, opl: { elektronika: 0.05 } },   // surowce na zamówienie: tyle × cena zamówienia
      stal: { fabryki: ['zaklPancerne', 'stoczniaWoj'], ile: 0.06 },   // czołgi, wozy bojowe i okręty: stal zamiast rudy
      norma: 250,                  // tyle „mocy” (1 = tysiąc żołnierzy) to 100 pkt siły rodzaju wojsk
      kontry: 0.8, kontryMin: 0.5, kontryMax: 1.5,   // „mocny/słaby przeciw”: ± tyle × udział tych grup w siłach wroga
      awacs: 0.05, awacsMax: 0.15, logistyka: 0.0005, logistykaMax: 0.15, bwp: 0.001, bwpMax: 0.15,
      bezPrzewagi: 0.4,            // B-52 bez panowania w powietrzu: tyle siły
      zasiegMorze: 0.3, zasiegLotniskowiec: 0.35, zasiegTankowiec: 0.05,   // lotnictwo na froncie morskim: 30% bez lotniskowców i tankowców
      odstraszanie: 0.15, odstraszanieMax: 3,
      stratyOperacji: 0.5,         // nieudana operacja: z taką szansą ginie część użytego sprzętu (każdy poziom technologii: −4%, najmniej 20%)
      technologia: 0.12,           // każdy poziom technologii wojska: tyle siły wszystkich wojsk (najmniej ×0,4)
      techOperacje: 0.05           // każdy poziom technologii wojska przewagi nad celem: tyle szansy operacji specjalnych i działań wojennych
    },
    // fortyfikacje: działają, gdy linia frontu jest najwyżej „zasieg” szerokości terytorium przed nimi; razem najwyżej „max”
    umocnienia: { zasieg: 0.15, max: 0.6, naTerytorium: 8, schron: 0.6,
      // wersja 18: linie (najdłuższa długość w stopniach) i koła (promień w stopniach); działają, gdy front dojdzie do dowolnego punktu kształtu
      linie: { okopy: 1.5, miny: 1, zapory: 1, rejon: 3 }, kola: { bunkry: 0.5, schrony: 0.7 } },
    // promień wokół stolicy (część szerokości terytorium, najwyżej „max” stopni) – dziś tylko zasięg schronów przeciwlotniczych;
    // od wersji 18 o tym, gdzie stoją budynki, decydują miasta (ZASADY.miasta)
    stolica: { czesc: 0.18, max: 1.2 },
    // ---- miasta (wersja 18) ----
    // poziomy 1–9: lud = najwyższa ludność (tys.), miejsca = najwięcej budynków w mieście (decyzja z 20.12.2026: 6–15, jak place na grafikach miast),
    // promien = wielkość na mapie (stopnie); rozbudowa = koszt podniesienia do poziomu 2–9 (×10 mln $) i ruda żelaza (tys. t); start: stolica i pozostałe miasta;
    // nowe = nowe miasto (poziom 1, „lud” mieszkańców na start, co najmniej „odstep” stopni od innych miast, najwyżej „max” miast);
    // przyrost ludności na turę: podstawa + szpital + stabilnosc × poziom poparcia + braki paliw + wojna (od przyrostMin do przyrostMax);
    // dojazd = budynek poza miastem stoi najwyżej tyle stopni od swojego miasta (stamtąd ma pracowników)
    miasta: {
      // (decyzja z 22.12.2026: mniejsza ludność na każdym poziomie i tańsza rozbudowa – mieszkańców ma brakować, a nie być bez końca)
      lud: [0, 250, 400, 550, 750, 950, 1200, 1450, 1750, 2100],
      miejsca: [0, 6, 7, 8, 9, 10, 11, 12, 13, 15],
      promien: [0, 0.1, 0.13, 0.16, 0.2, 0.24, 0.28, 0.33, 0.37, 0.42],
      rozbudowa: [0, 0, 7, 14, 25, 40, 58, 81, 108, 144], cement: [0, 0, 1.2, 1.8, 3, 4.2, 5.4, 7.2, 8.4, 9.6], stal: [0, 0, 0, 0, 0.6, 0.6, 1.2, 1.2, 1.8, 2.4],   // materiały (tys. t) na kolejny poziom
      start: { stolica: { poz: 4, lud: 700 }, inne: { poz: 3, lud: 480 } },
      // premie z poziomu miasta: pkb = tyle więcej PKB z budynków stojących w tym mieście; dzielnice = co dochodzi na danym poziomie (każde takie miasto osobno):
      // nauka = ułamek kroku naukowców co turę, przyrost ludności, poparcie (kroki poziomu docelowego), kontrakty = miejsca na kontrakty, umowy = miejsca na umowy, podatki
      pkb: [0, 0, 0.02, 0.04, 0.06, 0.11, 0.16, 0.21, 0.26, 0.32],
      dzielnice: { 5: { nazwa: 'dzielnica uniwersytecka', opis: '+500 naukowców co turę', nauka: 0.05 }, 6: { nazwa: 'metro', opis: 'ludność rośnie szybciej o 0,4 pkt proc., poparcie +1,5%', przyrost: 0.004, poparcie: 0.3 },
                   7: { nazwa: 'centrum logistyczne', opis: '+1 miejsce na kontrakt surowcowy', kontrakty: 1 }, 8: { nazwa: 'lotnisko międzynarodowe', opis: '+1 miejsce na umowę handlową', umowy: 1 }, 9: { nazwa: 'metropolia', opis: 'podatki +3%', podatki: 0.03 } },
      // nowe budynki (przy pełnej wartości, poziom 2): osiedle = tys. mieszkańców więcej i przyrost; automat = tyle mniej pracowników (najwyżej automatMax)
      osiedle: { lud: 100, przyrost: 0.003 }, automat: 0.12, automatMax: 0.6,
      // więcej rąk do pracy za pieniądze (22.12.2026): przedmieścia = tys. miejsc więcej, tys. nowych mieszkańców od razu, koszt (×10 mln $) i jego wzrost z każdym kolejnym, najwyżej „max” w mieście;
      // sprowadz = pracownicy z zagranicy: najwyżej „ile” tys. na turę, koszt za 10 tys., drożej o „wzrost” za każdy 1 mln już sprowadzonych;
      // robotyzacja = program całego kraju: każdy poziom −„czesc” pracowników w każdym miejscu pracy
      przedmiescia: { lud: 60, odRazu: 20, koszt: 12, wzrost: 1.3, max: 10 },
      sprowadz: { ile: 150, koszt: 1.5, wzrost: 1 },
      robotyzacja: { czesc: 0.05, koszt: [0, 60, 110, 180, 280, 420], rzadkie: [0, 2, 3, 4, 5, 6] },
      // mieszkańcy kupują i płacą: tyle mld $ PKB za każde 100 tys. ludzi
      pkbLudnosci: 0.4,
      // bezrobocie: gdy bez pracy jest więcej niż „prog” mieszkańców, poparcie spada (× nadwyżka, najwyżej max kroków) i przyrost maleje;
      // przeludnienie: miasto zapełnione w co najmniej „pelne” obniża poparcie o „pelneKara” kroku
      bezrobocie: { prog: 0.45, poparcie: -6, max: -1.5, przyrost: -0.04 }, pelne: 0.97, pelneKara: -0.2,
      // przesiedlenie między swoimi miastami: najwyżej „ile” tys. na turę, koszt (×10 mln $) za każde 10 tys.
      przesiedlenie: { ile: 100, koszt: 0.8 },
      nowe: { koszt: 30, sur: { cement: 5 }, tury: 2, max: 8, lud: 80, odstep: 1 },
      przyrost: 0.012, przyrostMin: -0.02, przyrostMax: 0.05, szpital: 0.003, stabilnosc: 0.0015, braki: -0.01, wojna: -0.005, dym: -0.003,   // dym = elektrownia (na węgiel i gaz) w mieście
      odstepBudynkow: 0.16,   // tyle stopni (ok. 18 km) od siebie stoją budynki poza miastem stawiane automatycznie
      dojazd: 3, minLud: 20,
      // umocnienia miasta 1–5: koszt kolejnego poziomu (×10 mln $), każdy +obrona przy szturmie (nie chronią przed głodem)
      umocnienia: { koszt: [0, 6, 12, 20, 30, 45], obrona: 0.2 },
      // oblężenie: miasto za linią frontu dostaje część zapasów kraju (według pojemności swoich magazynów) i zużywa
      // „paliwo” tys. t węgla, gazu i ropy na 1 mln mieszkańców na turę; bez zapasów: ludność −glod, obrona −oslabienie na turę;
      // kapituluje po utracie „kapitulacja” ludności z chwili okrążenia
      oblezenie: { paliwo: 1.1, glod: 0.05, oslabienie: 0.2, kapitulacja: 0.3 },
      // szturm okrążonego miasta (działanie wojenne): koszt, potrzebna piechota (tys.) i haubice; straty (tys. żołnierzy) przy porażce
      // i przy zwycięstwie; zdobyte miasto traci „ludnosc” mieszkańców; szansa = siła ÷ (siła + obrona × umocnienia), od min do max
      szturm: { koszt: 100, sur: {}, piechota: 30, haubice: 6, porazka: 20, zwyciestwo: 10, ludnosc: 0.05, min: 0.05, max: 0.95 }
    },
    // pracownicy (tys. mieszkańców) każdego budynku; fabryka = każda fabryka zbrojeniowa (koszary to obozy poza miastami – bez pracowników)
    // kopalnie: według stopnia złoża (ubogie, małe, średnie, ogromne) – „pracownicyKopalni”
    pracownicyKopalni: { kopalnia: [30, 40, 50, 60], szyb: [12, 16, 20, 24] },
    pracownicy: { firma: 100, warsztat: 40, kopalnia: 50, szyb: 20, elektrownia: 30, atomowa: 50, port: 60, uczelnia: 30, centrum: 50, laboratorium: 60, akademia: 30, szkolaKW: 30,
                  szpital: 30, automat: 30, recykling: 40, huta: 80, rafineria: 60, hutaAl: 70, fabElek: 80, chemia: 60, cementownia: 50, farma: 20, wiatrak: 5, panele: 0, liceum: 20, osiedle: 0, magazyn: 20, fabryka: 80 },
    // kolej: jedna sieć państwa z poziomami 1–4 (linie łączą miasta same); rozbudowa jak budynek o pełnej cenie „koszt” i „sur”;
    // dostawa = szansa na podwójną dostawę z kontraktu od sąsiada lądowego; mobilizacja = mnożnik siły (bez kolei nie ma mobilizacji); pkb = premia do PKB
    kolej: { start: 1, max: 4, koszt: 40, sur: { zelazo: 6, stal: 1 }, dostawa: [0, 0.04, 0.08, 0.12, 0.18], mobilizacja: [0, 1.15, 1.25, 1.3, 1.4], pkb: [0, 0.01, 0.03, 0.05, 0.08] },
    // port: dostawa = szansa na podwójną dostawę morską według poziomu najlepszego portu (przy podwójnej dostawie relacje z dostawcą +relacje)
    // pkb = premia do PKB z budynków według poziomu najlepszego działającego portu
    port: { dostawa: [0, 0.05, 0.1, 0.15, 0.2], relacje: 3, pkb: [0, 0.015, 0.035, 0.055, 0.08] },
    // podatki; PKB liczą budynki (BUDYNKI.pkb), a „poziom gospodarki” (do potęgi i zadań) = (PKB − podatkiBaza) / podatkiZaGospodarke
    // fuzja firm: dwie firmy z jednego miasta w jedną; koszt = koszt × ich PKB (mld $), zysk rośnie co turę o „wzrost” (najwyżej ×max), pracownicy (tys.)
    fuzja: { koszt: 2, wzrost: 0.07, max: 4, pracownicy: 150 },
    podatkiBaza: 37, podatkiZaGospodarke: 10,
    panstwo: { maks: 0.7, prog: 900 }, podatkiTech: 0.03, podatkiStab: 0.04, podatkiKorupcja: 0.06, podatkiWplywy: 0.04, podatkiUmowa: 0.08,
    okupacja: 0.75,                // zdobyta ziemia, na której trwa opór, liczy się w 75%; uspokojona – w całości
    // podbój dyktatury: demokracje złoszczą się o tyle mniej; do wojny z graczem dołączają najwyżej „ilu” państwa, a dalekie tylko przy relacjach „wrog” i niżej
    dyktator: 0.5, dolacza: { ilu: 2, wrog: -50 },
    // pierwsze „tury” tur gry: tańszy sprzęt i żołnierze, szybsze fabryki broni (mocarstwa)
    startArmii: { tury: 15, cena: 0.25, produkcja: 0.5 },
    // sklep
    doplataKorupcja: 0.03,
    // korupcja: co turę szansa na nową aferę w jednym z budynków = szansa + naBudynek × liczba budynków
    // − wywiadW × poziom kontrwywiadu − stabilnosc × poziom poparcia (od min do max); wymiana kadry = kadra × wartość budynku
    korupcja: { szansa: 0.1, naBudynek: 0.004, wywiadW: 0.015, stabilnosc: 0.015, min: 0.02, max: 0.4, kadra: 0.5 },
    // śledztwo: koło o promieniu „promien” stopni wokół wskazanego miejsca; każdą aferę i siatkę w kole wykrywa z szansą
    // szansa + zaWywiadW × poziom kontrwywiadu (siatka: minus zaWywiadZ × wywiad zagraniczny sponsora); na turę 1 + co „co” poziomów kontrwywiadu
    // śledztwo (wersja 18): koszt (×10 mln $) za jedno miasto i budynki w zasięgu jego dojazdu; afera niewykryta przez „afera” tur burzy budynek;
    // siatka obcych agentów oddaje sponsorowi „siatka” podatków z budynku (właściciel je traci)
    // sabotaż (wersja 18): budynek przestaje działać i traci 1/2/3 poziomy z szansami „poziomy”; poniżej poziomu 1 znika;
    // odbudowa = „odbudowa” pełnej wartości budynku, trwa „tury”; sprzedaż budynku zwraca „sprzedaz” tego, co w niego włożono (pieniądze)
    // nowe operacje (wersja 18): tury przestoju, udziały, relacje; flaga = fałszywa flaga (dopłata ×10 mln $, szansa, że wina spadnie na wskazanego)
    tajne: { cyber: 2, werbunek: 0.03, strajki: 2, strajkiPoparcie: 0.5, zamach: 0.3, magazyn: 3, podwojni: 0.05, podwojniTury: 4, dezinformacja: 20, flaga: 30, flagaSzansa: 0.5 },
    specjalne18: { miny: 3, pokaz: 0.2, pokazTury: 3, pokazSasiedzi: 5, spadochron: 0.2, eskorta: 0.5, eskortaTury: 3, manewry: 0.05, manewryTury: 3, manewryRelacje: 10 },
    sabotaz: { poziomy: [0.5, 0.35, 0.15], odbudowa: 0.25, tury: 1, sprzedaz: 0.4 },
    sledztwo: { koszt: 4, afera: 10, siatka: 0.3, promien: 3, szansa: 0.45, zaWywiadW: 0.06, zaWywiadZ: 0.04, min: 0.15, max: 0.95, co: 3, wydalenie: 15 },
    // stabilność dąży do poziomu docelowego o „dryf” na turę; składniki poziomu docelowego (w krokach po 5% poparcia):
    // szpital (× moc), wzrost PKB (× względny wzrost w 4 tury, od min do max), trwająca wojna, wynik wojen, utracone ziemie,
    // korupcja i wpływy (× poziom), braki dla obywateli, zależność od patrona, opłacana z zagranicy opozycja, dług
    stabilnosc: { dryf: 0.4, szpital: 1, wzrost: 10, wzrostMin: -2, wzrostMax: 1.5, wojna: -0.4, wynik: 1, wynikMin: -1.5, wynikMax: 1,
                  ziemia: -0.7, ziemieMax: -3, korupcja: -0.3, wplywy: -0.2, braki: -1.5, satelita: -1, opozycja: -3, dlug: -1 },
    // ambasady i konsulaty w innych państwach: dyplomacja = ile kroków (10 placówek) dodaje; relacje = co turę (do relacjeMax);
    // rabat = tańsze kontrakty u gospodarza; negocjacje = tyle punktów relacji „więcej” w ocenie układów; koszt rośnie o „wzrost” za każdą placówkę
    placowki: { ambasada: { nazwa: 'Ambasada', koszt: 20, dyplomacja: 0.5, relacje: 2, rabat: 0.05, negocjacje: 10 },
                konsulat: { nazwa: 'Konsulat', koszt: 8, dyplomacja: 0.2, relacje: 1, rabat: 0.02, negocjacje: 4 },
                wzrost: 0.12, minRelacje: -30, relacjeMax: 60,
                // co ma z tego gospodarz (państwo, w którym stoi cudza placówka): podatki (razem najwyżej podatkiMax), siła dyplomacji (kroki),
                // tańsze kontrakty u właściciela (ten sam rabat); w zamian właściciel ma u niego łatwiejszy (zwiad) i tańszy (wywiad) wywiad
                gospodarz: { ambasada: { podatki: 0.01, dyplomacja: 0.2, zwiad: 0.1, wywiad: 0.1 }, konsulat: { podatki: 0.005, dyplomacja: 0.1, zwiad: 0.05, wywiad: 0.05 }, podatkiMax: 0.1 },
                // zamknięcie: zwrot części ceny własnej placówki; wyrzucenie cudzej psuje relacje
                zwrot: 0.4, wyrzucenie: { ambasada: 25, konsulat: 15 } },
    // lepszy wywiad zagraniczny niż kontrwywiad celu: każdy poziom przewagi obniża ceny operacji, zwiadów i opozycji w tym kraju (razem najwyżej max)
    rabatWywiadu: { zaPoziom: 0.04, max: 0.4 },
    // gospodarka wojenna: PKB fabryki zbrojeniowej, która ma zamówienia (pkbPraca), i w czasie wojny (pkbWojna) zamiast zwykłych 2 mld $;
    // tryb włączany przyciskiem (najmniej „tury” tur): produkcja i cena sprzętu we własnych fabrykach, PKB firm, poziom docelowy poparcia (kroki);
    // eksport = dodatkowy zysk sprzedawcy sprzętu (ponad cenę, którą płaci kupujący)
    gospodarkaWojenna: { pkbStoi: 4, pkbPraca: 8, pkbWojna: 10, produkcja: 1, rabat: 0.2, firmy: 0.05, poparcie: -0.6, tury: 3, eksport: 0.25 },
    // transport morski: jeden okręt desantowy przewozi tyle pojazdów; na drugi koniec świata trzeba „daleko” razy więcej okrętów
    // i „eskorta” niszczycieli albo fregat na każdy z nich; front przez morze idzie naprzód tylko z okrętami desantowymi (pełne tempo: tyle okrętów)
    transport: { pojazdy: 20, daleko: 2, eskorta: 1, front: { morze: 1, daleko: 3 } },
    // targowanie (negocjacje z komputerem): „gratis” odrzuconych ofert bez konsekwencji, potem relacje −relacje i żądanie +drozej za każdą;
    // „targuj się”: najwyżej „proby” prób, udana obniża żądanie o min–max (razem najwyżej limit); wszystko mija po „pamiec” turach albo po zawarciu układu
    targi: { gratis: 3, relacje: 3, drozej: 0.05, proby: 3, szansa: 0.5, min: 0.05, max: 0.15, limit: 0.4, pamiec: 4 },
    // udogodnienia w układzie: wysłanie wojsk (kroki piechoty i część sprzętu na tyle tur), obietnica inwestycji (niespełniona w „tury” tur: relacje
    // −kara i −opinia u mocarstw), przekazanie technologii (kroki: ile zyskuje partner i ile traci dający)
    udogodnienia: { wojska: { kroki: 0.5, sprzet: 0.1, tury: 6 }, obietnica: { tury: 6, kara: 30, opinia: 5 }, technologia: { zysk: 0.3, strata: 0.15 } },
    // naukowcy z zagranicy (drenaż mózgów): stypendia kosztują „koszt”; zysk = ułamek kroku technologii (+ zaRoznice za każdy
    // poziom, o który źródło jest lepsze, najwyżej +maxRoznica); źródło traci „strata”; relacje −relacje; raz na turę, to samo państwo raz na „przerwa” tur
    naukowcy: { koszt: 12, zysk: 0.3, zaRoznice: 0.1, maxRoznica: 4, strata: 0.3, relacje: 10, minRelacje: 0, przerwa: 4 },
    // wojna pozycyjna: postawa na każdym froncie (natarcie / równowaga / obrona); fortyfikacje kupuje się osobno (Sklep → Zbrojenia).
    // natarcie, obrona = mnożnik siły przy ruchu frontu na koniec tury; strona w obronie nie posuwa się naprzód;
    // straty = ile kroku piechoty co turę kosztuje natarcie; wyczerpanie = o ile słabnie nacierający przy froncie +100 (liniowo)
    pozycyjna: { natarcie: 1.15, obrona: 1.25, straty: 0.1, wyczerpanie: 0.3, zuzycie: 0.01 },
    // sojusz (traktat, nie zależność): wspólne manewry (+siła wojsk za każdego sojusznika, najwyżej manewryMax), wymiana wywiadowcza
    // (obce operacje tajne trudniejsze o „wywiad” za sojusznika), tańsze kontrakty między sojusznikami, słabszy technologicznie dogania silniejszego
    sojusz: { manewry: 0.05, manewryMax: 3, wywiad: 0.04, kontrakty: 0.15, technologia: 0.08 },
    // staż umów: co „co” tur trwania umowy handlowej jej dochód rośnie o „podatki” (najwyżej „max” razy),
    // a relacje partnerów handlowych i sojuszników rosną dodatkowo o „relacje”
    staz: { co: 4, podatki: 0.01, max: 4, relacje: 2 },
    // pakt o nieagresji: trwa „tury”; relacje +start przy podpisaniu i +relacje co turę; złamanie (wypowiedzenie wojny):
    // poparcie −stabilnosc kroków i relacje −opinia u wszystkich mocarstw
    pakt: { tury: 8, start: 10, relacje: 2, stabilnosc: 1, opinia: 10 },
    // pokój na start: w turach 1–pokojStart nikt (gracz ani komputer) nie wypowiada wojny ani nie wszczyna buntu; inne wrogie działania bez zmian
    pokojStart: 3,
    // rozbudowa budynków: mnożnik efektu na poziomach 1–4 (poziom 2 = pełna wartość z listy BUDYNKI);
    // nowy budynek kosztuje „poziomy[1]” pełnej ceny, rozbudowa = przyrost mnożnika × pełna cena × cena
    // poziomy = mnożnik ceny (wartości) budynku, zyski = mnożnik tego, co daje
    rozbudowa: { wTurze: 0.05, poziomy: [0, 0.6, 1, 1.5, 2.25], zyski: [0, 0.6, 1, 1.9, 3], cena: 0.85 },
    // złoża mocarstw (plik scenariusze/zloza.js, wielkość 0–5 – plik bez zmian): wielkość → stopień złoża (z5: 0 = ubogie,
    // 1 = małe, 2 = średnie, 3 = ogromne; brak złoża = ubogie); mnoznik = wydobycie każdej kopalni na danym stopniu;
    // wyczerpanie: stopień spada o jeden po wydobyciu wyczerpanie × zwykłe wydobycie kopalni × mnożnik niższego stopnia (ubogie nie spada);
    // cenaKopalni = cena kopalni i małej kopalni na danym stopniu; importUbogie = tańsze kontrakty na surowiec z ubogiego złoża;
    // przetworstwo: gdy co najmniej „prog” zużywanych surowców przychodzi z kontraktów, firmy dają +pkb PKB;
    // zdobyte = wielkość złoża (0–5), gdy mocarstwo bez złoża zdobędzie terytorium eksportera
    // kopalniaStart: każde mocarstwo zaczyna z kopalniami największego złoża (kopalnieStartowe)
    zloza: { kopalniaStart: true, z5: [0, 0, 0, 1, 2, 3], mnoznik: [0.75, 1, 1.25, 1.5], nazwy: ['ubogie', 'małe', 'średnie', 'ogromne'], wyczerpanie: 80,
             cenaKopalni: [0.6, 0.8, 1, 1], importUbogie: 0.25, przetworstwo: { prog: 0.5, pkb: 0.1 }, zdobyte: 3,
             // wyrównanie szans (22.12.2026): za każde „na” ubogich złóż z listy „surowce” jeden kontrakt więcej;
             // zakład recyklingu daje surowce bez złoża (sur = przy pełnej wartości), a surowca z ubogiego złoża ×„ubogie”
             wyrownanie: { surowce: ['wegiel', 'gaz', 'ropa', 'zelazo'], na: 2 },
             recykling: { sur: { zelazo: 1, gaz: 1, ropa: 1, wegiel: 1, rzadkie: 0.2 }, ubogie: 1.5 },
             // kopalnia za granicą (w kraju spoza mocarstw, który ma złoże): surowiec płynie co turę bez kontraktu i bez własnych pracowników;
             // cena = krotnosc × wartość wydobycia jednej tury, drożej o „wzrost” za każdą już posiadaną; połowę („gospodarz”) dostaje kraj ze złożem;
             // max – najwyżej tyle kopalni (maxUbogi, gdy kraj ma co najmniej dwa ubogie złoża z „wyrownanie”), naPanstwo – w jednym kraju,
             // miejsca – ile kopalni wszystkich państw mieści złoże: wielkość z pliku eksport.js / miejsca (w górę)
             zagranica: { krotnosc: 6, wzrost: 0.15, tury: 1, max: 8, maxUbogi: 10, naPanstwo: 3, relacje: 0, gospodarz: 0.5, miejsca: 1.5 } },
    // kontrakty surowcowe (zamiast kart): państwo-eksporter sprzedaje co turę stałą ilość surowca po cenie ustalonej przy podpisaniu
    kontrakty: {
      // mniejsze kraje dopiero budują kopalnie: w 1. turze nie sprzedają nic, pełny eksport mają od tury „pelny”; każde złoże rusza
      // w innej chwili (0–„opoznienie” tur później); stare zapisy (bez stan.eksR) mają pełny eksport od razu
      rozwoj: { pelny: 6, opoznienie: 2 },
      // łączna podaż surowca u zwykłych państw = liczba mocarstw w scenariuszu × tyle jednostek na turę (× mnoznik);
      // poziomy z pliku scenariusze/eksport.js dzielą tę podaż między eksporterów
      podaz: { wegiel: 3.2, ropa: 4.8, gaz: 3.2, zelazo: 6.8, uran: 0.5, rzadkie: 0.9, kobalt: 0.5, zloto: 0.6, stal: 2.8, paliwo: 1.5, zywnosc: 2, boksyt: 1, aluminium: 0.9, elektronika: 1.2, chemikalia: 1.2, cement: 9 }, mnoznik: 1.35,
      // komputer nie wykupuje całego rynku: „wolne” = taka część eksportu kraju zawsze zostaje dla innych, „udzial” = tyle najwyżej bierze jedno mocarstwo
      komputer: { wolne: 0.3, udzial: 0.4 },
      // cena, gdy sprzedaje mocarstwo: najmniej i najwięcej za jednostkę (× cena świata) – eksport ma się opłacać bardziej niż sklep
      mocarstwo: { min: 0.8, max: 1.1 },
      czas: { 4: 1, 8: 0.9, 12: 0.8 },   // długość kontraktu (tury) → mnożnik ceny
      wahania: 0.15,               // cena każdego dostawcy co turę losowo inna, najwyżej o tyle
      clo: 0.05,                   // cło od eksportu między państwami: płaci kupujący, dostają kraje na trasie lądowej (przy dostawie morzem nikt)
      // cena zależy od relacji z dostawcą: ≥ przyjazne taniej, < chlodne drożej, < minRelacje odmowa
      przyjazne: 60, rabatPrzyjazny: 0.1, chlodne: 20, doplataChlodna: 0.15, minRelacje: -20,
      rabatUmowy: 0.1,             // umowa handlowa z dostawcą
      rabatSatelity: 0.25,         // państwo satelickie sprzedaje patronowi taniej i nigdy mu nie odmawia
      naftowy: 1.6,                // kryzys naftowy: ropa i gaz w nowych kontraktach, także przemytniczych
      // ile kontraktów naraz: limit + 1 za każde „dyplomacja” kroków dyplomacji (1 krok = 10 placówek) + port + umowy handlowe
      limit: 5, dyplomacja: 2, port: 2, umowa: 1,   // limit 3 → 5, odkąd są materiały (26.12.2026)
      kara: 2, relacjeZerwania: 15,    // zerwanie: wartość tylu dostaw dla drugiej strony i tyle punktów relacji mniej
      brakMax: 2,                  // tyle nieopłaconych dostaw z rzędu zrywa kontrakt (z karą)
      wojnaDostawcy: 0.5,          // dostawca w stanie wojny dostarcza tę część
      zyskEksportera: 0.35,        // tyle ceny trafia do skarbca zwykłego państwa-eksportera (reszta to koszty wydobycia i transportu)
      zdobyte: 0.5,                // mocarstwo, które zdobyło terytorium eksportera: tyle jego eksportu trafia co turę do magazynów mocarstwa
      eksportMax: 30,              // mocarstwo może wystawić na eksport najwyżej tyle jednostek surowca na turę
      relacje: 2,                  // podpisanie kontraktu poprawia relacje
      // czarny rynek = kontrakt przemytniczy z państwem: drożej (cena), „naTure” dostawy na turę, bez cła i bez blokad, także mimo sankcji
      // i złych relacji; dostawa do „odReki” jednostek dociera od razu; naraz najwyżej „max” takich kontraktów (nie zajmują zwykłego limitu);
      // co turę szansa wykrycia (−zaWywiad za poziom wywiadu zagranicznego kupca): relacje obu państw z resztą świata −relacje, koniec kontraktu
      czarny: { cena: 1.4, naTure: 2, odReki: 5, max: 2, wykrycie: 0.12, zaWywiad: 0.01, min: 0.03, relacje: 6 },
      // zwykłe państwa (nie mocarstwa) nie podpisują kontraktów – zaopatrują się same na rynku krajowym
      // odMocarstw: gdy jakieś mocarstwo ma wolny eksport, mniejszy kraj kupuje najpierw u niego (cena × świat)
      krajowy: { ile: 10, cena: 1.15, naTure: 2, odMocarstw: 0.9 }
    },
    // limity, które rosną z państwem: progi PKB z budynków (mld $); za każdy przekroczony próg tyle więcej (0,5 = co drugi próg)
    rozmiar: { progi: [150, 250, 400, 600, 900, 1300], kontrakty: 1, firmy: 1, kopalnie: 1, porcje: 1, ustawy: 0.5, ustawyMax: 0.5, operacje: 0.34 },
    odkup: 3,                      // budynków jednego typu można odkupić od inwestorów najwyżej tyle przez całą grę (potem tylko budowa za surowce)
    sprzedaz: 0.48,                // sprzedaż surowca od ręki: 48% ceny bazowej (złoto: 70%) – kontrakty eksportowe dają więcej
    // rynek: sprzedaje się porcjami (5 000 t albo 50 kg); każda porcja obniża wspólną dla świata cenę o „spadek” (najniżej „min”
    // zwykłej), najwyżej „naTure” porcji jednego surowca na turę; co rundę cena wraca o „odbicie”
    rynek: { porcja: 5, spadek: 0.01, min: 0.5, naTure: 5, odbicie: 0.01 },
    // atom: elektrownia atomowa (pełna wartość, poziom 2): obywatele oszczędzają „wegiel” i „gaz” (tys. t), wojsko „ropa” ropy
    // (razem najwyżej „ropaMax”), zużywa „uran” jednostek (10 kg); głowica: elektrownia atomowa na poziomie „glowica.poziom”,
    // koszt, uran, tury budowy, najwięcej „max”; „nietykalny” głowic = nie można zdobyć ziemi ani zrobić satelitą;
    // awaria: szansa na turę na elektrownię (−zaTech za poziom technologii wojska, najmniej min), po udanym sabotażu „sabotaz”;
    // skutki awarii: ludność −kraj na turę przez „turyKraj” tur, u sąsiadów −sasiedzi przez „turySasiedzi”, poparcie −poparcie kroków;
    // tech1936 = w scenariuszu 1936 elektrownie atomowe i głowice od tego poziomu technologii wojska
    atom: { wegiel: 1.5, gaz: 1.5, ropa: 0.1, ropaMax: 0.2, uran: 1,
            glowica: { poziom: 3, koszt: 60, sur: { uran: 8 }, tury: 3, max: 12, nietykalny: 5 },
            awaria: { szansa: 0.005, zaTech: 0.0005, min: 0.001, sabotaz: 0.25, kraj: 0.03, turyKraj: 5, sasiedzi: 0.01, turySasiedzi: 3, poparcie: 3 },
            tech1936: 5 },
    // nauka: limit naukowców = poziom technologii „limit” (100 tys.) albo startowy, jeśli wyższy, + „lab” poziomów za laboratorium
    // (pełna wartość); laboratorium co turę: technologia wojska +„tw” za „kobalt” jednostek (10 kg) kobaltu;
    // pakiety dofinansowania uczelni i szkół (na „tury” tur): koszt (×10 mln $) i premia do przyrostu we wszystkich budynkach szkolących
    // kradziez = kradzież technologii: tyle kroków technologii (5 tys. naukowców) cel traci, a sprawca zyskuje
    nauka: { limit: 5, lab: 3, tw: 0.35, kobalt: 1, tury: 4, kradziez: 0.5,
             pakiety: { maly: { nazwa: 'Mały pakiet', koszt: 6, premia: 0.5 }, sredni: { nazwa: 'Średni pakiet', koszt: 15, premia: 1 }, duzy: { nazwa: 'Duży pakiet', koszt: 40, premia: 2 } } },
    // operacje tajne ponad darmowy limit: każda kolejna droższa o 50%; najwyżej tyle operacji na turę
    operacjaDoplata: 0.5, operacjiMax: 6,
    // bank złota: złoto w banku drożeje co turę o „procent” (najwyżej +max) i jest rezerwą kraju: podatki do +„podatki”, gdy jego wartość
    // dorówna „tury” turom podstawy podatków (im bogatszy kraj, tym więcej złota potrzebuje)
    bank: { procent: 0.1, max: 3, rezerwa: { podatki: 0.12, tury: 5 } },
    potegaBudynkiMax: 15,          // budynki dają najwyżej tyle punktów potęgi
    // katastrofy: szansa lokalnej (dla każdego państwa co turę) i globalnej (dla świata co turę)
    katastrofy: { lokalna: 0.06, globalna: 0.07 },
    szczescie: 0.07,               // szansa na dobre wydarzenie w państwie (co turę)
    // spory graniczne: co turę taka szansa, że dwa losowe sąsiadujące państwa się pokłócą (relacje −35)
    sporGraniczny: 0.5,
    pojemnosc: 30, pojemnoscMagazynu: 20,
    // utrzymanie (co turę)
    // obywatele: tys. t każdego paliwa na 1 mln mieszkańców na turę
    zuzycieObywateli: { wegiel: 1.1, gaz: 1.1, ropa: 1.1 },   // na 1 mln mieszkańców (miasta są mniejsze od 22.12.2026, więc na osobę więcej)
    // utrzymanie wojsk: piechota × poziom (zaokrąglone w górę); sprzęt pali ropę (SPRZET.ropa za sztukę × ropaSprzetu);
    // piechota pali „ropaPiechoty” tys. t ropy na 1000 żołnierzy, rekrutacja – „ropaRekruta” na 1000 rekrutów
    zuzycieWojska: { wojsko: { zelazo: 0.5 } }, ropaSprzetu: 1.5, ropaPiechoty: 0.005, ropaRekruta: 0.02,
    zuzycieWojna: 2,               // w czasie wojny wojsko zużywa 2× więcej
    mobilizacja: { sur: { zelazo: 4, ropa: 2 } },   // premia zależy od poziomu kolei (ZASADY.kolej.mobilizacja)
    // wojna
    // tempo = jak szybko front rusza się sam na koniec tury; tempoOfensywy = skala ofensywy i kontrataku
    wojna: { tempo: 110, tempoOfensywy: 130, obronca: 1.2, sojusznik: 0.5, los: 0.15, niezaopatrzone: 0.5, kontrybucja: 0.5, zmeczenie: 4, powtorzenie: 0.1, powtorzen: 5, zuzycie: 0.025 },   // powtorzenie = o tyle droższy każdy następny taki sam atak w turze; zuzycie = część sprzętu, która ginie w każdym natarciu
    // dyplomacja
    umowyBaza: 2, przywilejProcent: 0.08, przywilejTury: 8, blokadaTury: 6, blokadaCena: 1.5,
    // zwycięstwo
    // zadania: wygrywa ten, kto pierwszy uzbiera tyle punktów za wykonane zadania
    // male = ile małych zadań dostaje państwo na początku gry (nowych potem nie ma – można tylko wymieniać);
    // wymiana = cena pierwszej wymiany małego zadania, każda następna × wzrost
    // sankcje (wersja 18, etap 3): każde sankcjonujące mocarstwo zabiera celowi „podatki” podatków (razem najwyżej „max”) przez „tury” tur;
    // między stronami nie ma kontraktów ani umów handlowych; nałożenie psuje relacje celu z nakładającym o „relacje”.
    // ai: komputer (mocarstwo o relacjach z winnym poniżej „prog”) odpowiada sankcjami na: elektrownię atomową, głowicę, wojnę bez powodu, przyjęte ultimatum (szanse);
    // „dolacz” = szansa, że mocarstwo skłócone z celem (relacje < 0) dołączy do cudzych sankcji
    // embargo (negocjacje i ultimatum): państwo przez „tury” tur nie handluje (kontrakty) ze wskazanym państwem
    embargo: { tury: 8 },
    // wspólny atak: sojusznik wysyła „czesc” piechoty i każdego typu sprzętu lądowego; dociera po „tury” turach („daleko” – bez wspólnej granicy z celem)
    wspolny: { czesc: 0.2, tury: 2, daleko: 3 },
    // propozycje sojusznika (wspólny atak, wspólne sankcje): odmowa kosztuje relacje, ten sam sojusznik prosi najwyżej raz na „co” tur
    prosbaSoj: { odmowa: 5, wojna: 12, co: 4 },   // wojna = odmowa pomocy w wojnie (wspólny atak) albo brak odpowiedzi
    // zwiady (wersja 18): cena (×10 mln $) za rodzaj; szansa = szansa + zaPoziom × (wywiad zagraniczny − kontrwywiad celu), min–max;
    // limit na turę = limit + 1 co „agentow” agentów; błąd liczb w raporcie ±blad[0]–blad[1]; promien = koło zwiadu budynków (°);
    // wykryty nieudany zwiad psuje relacje o „relacje”
    zwiady: { ceny: { wojsko: 6, gospodarka: 4, technologia: 4, dyplomacja: 3, stabilnosc: 4, budynki: 5 }, szansa: 0.6, zaPoziom: 0.05, min: 0.2, max: 0.95,
              limit: 2, agentow: 300, blad: [0.1, 0.2], promien: 1.5, relacje: 10 },
    // ultimatum niezależności: satelita wykupuje się, oddając patronowi na stałe „wykup” firm i fabryk; „gwarancja” – niezależne państwo oddaje
    // „gwarancja” firm i fabryk za pakt nieagresji żądającego na „tury” tur
    niezaleznosc: { wykup: 0.3, gwarancja: 0.2, tury: 12 },
    // tranzyt koleją: dostawca i kupiec bez wspólnej granicy, połączeni lądem przez 1–„kraje” państw – dostawa jedzie koleją;
    // państwo po drodze może zablokować tranzyt: dostawa o „tury” turę dłużej i o „cena” droższa dla kupca, relacje −„relacje” z obiema stronami (raz na kontrakt)
    tranzyt: { kraje: 2, tury: 1, cena: 0.3, relacje: 10 },
    // dostawca może wstrzymać dostawy własnego kontraktu (kupiec nie płaci, czas biegnie); relacje z kupcem −„relacje”
    wstrzymanie: { relacje: 10 },
    sankcje: { podatki: 0.03, max: 0.15, tury: 8, relacje: 10, znies: 5, ai: { prog: 30, atom: 0.2, glowica: 0.4, wojna: 0.3, ultimatum: 0.25, dolacz: 0.15 } },
    zadania: { glowne: 2, metropolia: 6, kolej: 3, male: 5, wojskowe: 2, wymiana: 10, wzrost: 1.5 },   // wojskowe = ile z małych zadań wymaga operacji wojskowych; glowne = zadania główne (wersja 18: 2)
    // siła na froncie: waga rodzajów wojsk (front lądowy – jest granica lądowa; morski – tylko przez morze)
    front: { lad: { wojsko: 1, lotnictwo: 0.8, flota: 0.15 }, morze: { flota: 1, lotnictwo: 0.8, wojsko: 0.25 }, ogolna: { wojsko: 1, lotnictwo: 0.9, flota: 0.7 } },
    // operacje specjalne: jedna na turę dla każdego rodzaju wojsk; blokada morska i wgląd ze zwiadu trwają tyle tur
    // rajd: łup = część skarbca celu (z górną granicą) i tyle jednostek jego najcenniejszego zapasu
    specjalne: { blokadaTury: 4, zwiadTury: 4, desant: 25, strata: 0.2, lupSkarb: 0.1, lupMax: 40, lupSurowca: 8 },
    // ochrona prewencyjna: jedna „tarcza” odpiera jeden dowolny atak (operację tajną, operację specjalną, działanie wojenne);
    // działa tyle tur, naraz można mieć najwyżej max, każda kolejna droższa o wzrost
    // skuteczność: szansa + zaWywiadW za każdy poziom kontrwywiadu (200 funkcjonariuszy ponad 1000), od min do max; tarcza znika po odparciu ataku
    ochrona: { koszt: 12, wzrost: 0.5, max: 3, tury: 4, szansa: 0.35, zaWywiadW: 0.05, min: 0.1, maxSzansa: 0.85 },
    // dobre relacje: każde państwo z relacjami ≥ prog daje +podatki (najwyżej max państw);
    // umowa handlowa z państwem o relacjach ≥ umowaProg liczy się jak umowaMnoznik umowy
    przyjazn: { prog: 40, podatki: 0.02, max: 6, umowaProg: 60, umowaMnoznik: 1.5 },
    // wygrana bitwa o terytorium: zwycięzca przejmuje tę część budynków stojących na zdobytej ziemi i część skarbca pokonanego
    // (budynki za linią frontu pracują dla okupanta już w trakcie walk)
    lupy: { budynki: 1, skarb: 0.25 },
    // prośba do sojusznika: daje część skarbca (do max) i brakujący surowiec; o pomoc można prosić raz na tyle tur
    prosba: { tury: 4, czesc: 0.1, max: 30, surowiec: 5 },
    glowicaObrona: 0.1,            // każda głowica jądrowa: +10% siły w obronie
    // umowy handlowe: oprócz podatków każda daje +1 kontrakt surowcowy i tańsze kontrakty u tego partnera (kontrakty.rabatUmowy);
    // przy zablokowanym szlaku morskim umowy dają tylko tę część dochodu
    handel: { zablokowany: 0.5 },
    // firma zagraniczna: droższa od zwykłej, daje inwestorowi pkb (mld $), a gospodarzowi pkbGospodarza;
    // gospodarz przejmuje ją (nacjonalizacja), gdy relacje spadną do progu albo wybuchnie wojna
    inwestycje: { koszt: 45, tury: 1, pkb: 8, pkbGospodarza: 3, naPanstwo: 2, max: 5, relacje: 0, nacjonalizacja: -30,
      // poziomy firmy zagranicznej: mnożnik zysków obu stron i cena ulepszenia (część „koszt”); zwrot = część włożonych pieniędzy po zamknięciu;
      // zamkniecie = o ile psuje relacje zamknięcie cudzej firmy u siebie
      zyski: [0, 1, 1.25, 1.55, 2], ulepszenie: [0, 0, 0.6, 0.8, 1], zwrot: 0.4, zamkniecie: 20,
      // wykup istniejącej firmy od państwa: cena = krotnosc × to, co w nią włożono; relacje co najmniej „wykupRelacje”; państwu zostaje co najmniej „zostaje” firm
      krotnosc: 2.5, wykupRelacje: 10, zostaje: 4 },
    // szlaki morskie: blokada szlaku trwa tyle tur i psuje relacje z każdym, kto z niego korzysta
    szlaki: { blokadaTury: 3, relacje: 8, konwoj: 3 },   // konwoj: tyle tur po przejęciu statków transporty okradzionego państwa są nietykalne
    // państwo satelickie (pokój z zapisem o zależności): oddaje patronowi część podatków, wychodzi z sojuszy, nie wypowiada wojen;
    // patron i satelita bronią się nawzajem jak sojusznicy; każdy satelita to punkty potęgi dla patrona
    zajete: { satelita: 0.5, naFabryke: 2, fabrykMax: 6, moc: 0.1, mocMax: 1 },   // zajęte terytoria a fabryki broni (31.12): +1 fabryka każdego rodzaju co 2 terytoria (najwyżej 6), moc +10% za terytorium (najwyżej +100%)
    satelita: { trybut: 0.2, wplywy: 2, potega: 3, relacje: 20, relacjeCel: 60, relacjeTempo: 5 },   // relacje: na start i podłoga, potem rosną o „tempo” na turę do „cel”
    // kontyngent: patron prosi państwo satelickie o wojska – tyle kroków piechoty (1 krok = 50 tys. żołnierzy) i taką część
    // każdego sprzętu na tyle tur; potem wojska wracają. Bunt, uwolnienie albo przewrót odsyłają je od razu.
    kontyngent: { tury: 6, kroki: 1, sprzet: 0.25, relacje: 5 },
    // pomoc sojusznika bez wojny (decyzja 20.12.2026): sojusznik zaatakowanego, który nie graniczy z agresorem, nie wypowiada wojny –
    // naraz najwyżej „max” pomagających (najsilniejszych), na froncie liczy się „sila” ich siły; na prośbę 🆘 w czasie wojny przysyła
    // mały kontyngent (kroki piechoty, część sprzętu) na „tury” tur; pomoc satelity/patrona: kontyngent jak wyżej (ZASADY.kontyngent) + pieniądze i surowiec
    pomocSojusznika: { max: 3, sila: 0.1, kontyngent: { kroki: 0.5, sprzet: 0.1, tury: 4 } },
    // koncesje wymuszane groźbą: potrzebna przewaga wojskowa (siła żądającego / obrona celu razem z sojusznikami);
    // koncesja trwa „tury”; gospodarcza: część podatków + surowiec, polityczna: zerwane sojusze, wojskowa: demobilizacja i bazy
    // koncesje (wersja 18, etap 3): gospodarcza – „podatki” podatków i co turę „wydobycie” wydobycia wybranego surowca (bez wydobycia: „zapas” zapasu, najwyżej „zapasMax”);
    // polityczna – zerwane sojusze, kontrakty z nim tańsze o „kontrakty”, umowa z nim daje o „umowy” więcej, w negocjacjach „negocjacje” pkt relacji więcej,
    // jego dawni sojusznicy −„sojusznicy” relacji z tobą; wojskowa – demobilizacja „piechota” piechoty, „sprzet” każdego typu sprzętu przechodzi do ciebie na stałe (oraz bazy);
    // przyjęte ultimatum: relacje żądającego −„przyjete” ze wszystkimi poza jego sojusznikami
    koncesje: { przewaga: 1.3, tury: 8, podatki: 0.2, wydobycie: 0.25, zapas: 0.25, zapasMax: 2, piechota: 0.25, sprzet: 0.25, bazy: 0.1, bazyMax: 3, wplywy: 2, dyplomacja: 0.5,
                kontrakty: 0.15, umowy: 0.1, negocjacje: 10, sojusznicy: 12, przyjete: 8,
                relacje: 15, odmowa: 25, opinia: 5, przerwa: 6, casus: 3, poparcie: 0.3 },
    // finansowanie opozycji: stała opłata co turę, poparcie w państwie celu spada; wykrycie kończy finansowanie i psuje relacje;
    // gdy poparcie spadnie do „przewrotOd”, co turę jest szansa „przewrot” na przewrót i przyjazny rząd
    opozycja: { koszt: 6, efekt: 0.3, max: 2, wykrycie: 0.1, przewrotOd: -3, przewrot: 0.25, relacje: 40, poPrzewrocie: 60 }
  };

  // opis budynku: co daje nowy (poziom 1) i co po pełnej rozbudowie
  Z.poziomyBudynku = () => Z.ZASADY.rozbudowa.poziomy;
  Z.maxPoziomBudynku = () => Z.ZASADY.rozbudowa.poziomy.length - 1;
  Z.efektBudynku = (typ, poz) => Z.BUDYNKI[typ].efekt(Z.ZASADY.rozbudowa.zyski[poz || 1]);
  // opis liczony przy odczycie: część liczb dokładają późniejsze pliki (kraj.js, nauka.js)
  for (const [typ, B] of Object.entries(Z.BUDYNKI)) Object.defineProperty(B, 'opis', { get: () => `${Z.efektBudynku(typ, 1)}; po pełnej rozbudowie (poziom ${Z.maxPoziomBudynku()}): ${Z.efektBudynku(typ, Z.maxPoziomBudynku())}` });

  // ---- Premie na całą grę (N.perki: klucz → wartość, np. 0.3 = +30%) ----------------------------
  // karta: true = mały stały efekt, który bywa dodatkiem do karty mieszanej; wartosci = wyniki żetonu (minus, nic, mały, przeciętny, duży).
  // Premie z „wartosci” zdobywa się żetonami przed grą; małe wersje kilku z nich bywają też dodatkiem do karty (Z.DODATKI_KART).
  Z.PREMIE = {
    zloto:     { nazwa: 'Gorączka złota', ikona: '🥇', wartosci: [0.25, 0.5, 0.9, 1.4], opis: 'własne złoto co turę, a sprzedaż i bank złota dają więcej' },
    zloza:     { nazwa: 'Bogate żyły', ikona: '⛏️', wartosci: [0.15, 0.3, 0.5, 0.75], opis: 'kopalnie wydobywają więcej' },
    budowa:    { nazwa: 'Cud inżynierii', ikona: '🏗️', wartosci: [0.08, 0.15, 0.23, 0.32], opis: 'budynki i ich rozbudowa są tańsze' },
    fabryki:   { nazwa: 'Taśmy produkcyjne', ikona: '🏭', wartosci: [0.3, 0.6, 1, 1.5], opis: 'fabryki zbrojeniowe produkują szybciej' },
    zagranica: { nazwa: 'Ręka Midasa', ikona: '💼', wartosci: [0.4, 0.8, 1.3, 2], opis: 'twoje firmy zagraniczne dają więcej PKB' },
    ludnosc:   { nazwa: 'Wyż demograficzny', ikona: '👶', wartosci: [0.4, 0.8, 1.4, 2.2], opis: 'ludność miast rośnie szybciej' },
    duchy:     { nazwa: 'Agenci widmo', ikona: '👻', wartosci: [0.2, 0.35, 0.5, 0.7], opis: 'twoje operacje tajne, zwiady i przemyt trudniej wykryć' },
    szczescie: { nazwa: 'Szczęśliwa gwiazda', ikona: '🍀', wartosci: [0.4, 0.65, 0.85, 1], opis: 'częściej dobre wydarzenia, rzadziej katastrofy w kraju' },
    podatki:   { nazwa: 'Sprawny fiskus', ikona: '🧾', karta: true, opis: 'podatki wyższe' },
    kontrakty: { nazwa: 'Dobry negocjator', ikona: '📦', karta: true, opis: 'kontrakty surowcowe tańsze' },
    sprzet:    { nazwa: 'Kontrakt dla armii', ikona: '🛡️', karta: true, opis: 'sprzęt wojskowy tańszy' },
    wywiad:    { nazwa: 'Fundusz operacyjny', ikona: '🕵️', karta: true, opis: 'operacje tajne i zwiady tańsze' },
    sila:      { nazwa: 'Zawodowi dowódcy', ikona: '🎖️', opis: 'całe wojsko silniejsze' },   // stałe premie pakietu Wojskowego
    rekrut:    { nazwa: 'Wojskowa tradycja', ikona: '🪖', opis: 'żołnierze tańsi' }
  };
  const perk = (N, k) => ((N.perki || {})[k] || 0) + ((N.mod || {})[k] || 0);   // N.mod = skutki polityki w kraju (js/kraj.js)
  Z.perk = perk;
  // opis premii z liczbą, np. „Gorączka złota +30% – złoto sprzedajesz drożej…”
  Z.opisPremii = (k, v) => `${Z.PREMIE[k].nazwa} ${v < 0 ? '−' : '+'}${lb(Math.abs(v) * 100)}% – ${Z.PREMIE[k].opis}`;
  // Dodatki. Jednorazowe (bez „perk”): każdy wart 200–350 mln $ w cenach z początku gry; losuje je też ukryty bonus pakietu.
  // Stałe („perk”): mały efekt na całą grę, tylko w kartach.
  // kasa (×10 mln $), sur (surowce), bud ([[budynek, poziom], …]), dzial (kroki działu), sprz (sprzęt)
  Z.DODATKI_KART = {
    gotowka:     { nazwa: 'Zastrzyk gotówki', ikona: '💵', opis: '+200 mln $ na start', kasa: 20 },
    rezerwa:     { nazwa: 'Rezerwa państwowa', ikona: '💰', opis: '+350 mln $ na start', kasa: 35 },
    energia:     { nazwa: 'Zapasy energii', ikona: '🛢️', opis: '+3 000 t węgla, gazu i ropy', sur: { wegiel: 3, gaz: 3, ropa: 3 } },
    stal:        { nazwa: 'Skład hutniczy', ikona: '🪨', opis: '+5 000 t rudy żelaza i +20 kg metali rzadkich', sur: { zelazo: 5, rzadkie: 2 } },
    kruszce:     { nazwa: 'Skarbiec kruszców', ikona: '🥇', opis: '+20 kg złota i +10 kg uranu', sur: { zloto: 2, uran: 1 } },
    budowlane:   { nazwa: 'Materiały budowlane', ikona: '🧱', opis: '+3 000 t stali i +5 000 t cementu', sur: { stal: 3, cement: 5 } },
    paliwo:      { nazwa: 'Pełne zbiorniki', ikona: '⛽', opis: '+5 000 t paliwa', sur: { paliwo: 5 } },
    elektronika: { nazwa: 'Partia elektroniki', ikona: '🔌', opis: '+4 000 t elektroniki', sur: { elektronika: 4 } },
    spichlerz:   { nazwa: 'Pełne spichlerze', ikona: '🌾', opis: '+12 000 t żywności', sur: { zywnosc: 12 } },
    ladunek:     { nazwa: 'Ładunek z tropików', ikona: '🌴', opis: '+2 000 t kauczuku i +2 000 t niklu', sur: { kauczuk: 2, nikiel: 2 } },
    lekkie:      { nazwa: 'Lekkie metale', ikona: '🥈', opis: '+3 000 t aluminium i +2 000 t chemikaliów', sur: { aluminium: 3, chemikalia: 2 } },
    zaklad:      { nazwa: 'Gotowa firma', ikona: '🏢', opis: 'dodatkowa firma na poziomie 1', bud: [['firma', 1]] },
    hutaStart:   { nazwa: 'Gotowa huta', ikona: '🔩', opis: 'huta na poziomie 1', bud: [['huta', 1]] },
    rafStart:    { nazwa: 'Gotowa rafineria', ikona: '🏭', opis: 'rafineria na poziomie 1', bud: [['rafineria', 1]] },
    uczelnia:    { nazwa: 'Gotowa uczelnia', ikona: '🎓', opis: 'uczelnia techniczna na poziomie 3', bud: [['uczelnia', 3]] },
    szkola:      { nazwa: 'Gotowa szkoła kontrwywiadu', ikona: '🔒', opis: 'szkoła kontrwywiadu na poziomie 1', bud: [['szkolaKW', 1]] },
    akademiaS:   { nazwa: 'Gotowa akademia wywiadu', ikona: '🎖️', opis: 'akademia wywiadu na poziomie 1', bud: [['akademia', 1]] },
    dzielnica:   { nazwa: 'Nowa dzielnica', ikona: '🏘️', opis: 'osiedle na poziomie 2 i szpital na poziomie 1', bud: [['osiedle', 2], ['szpital', 1]] },
    farmy:       { nazwa: 'Dobre gospodarstwa', ikona: '🚜', opis: 'dwie farmy na poziomie 3', bud: [['farma', 3], ['farma', 3]] },
    ochotnicy:   { nazwa: 'Zaciąg ochotników', ikona: '🪖', opis: '+50 tys. żołnierzy', dzial: { wojsko: 1 } },
    czolgi:      { nazwa: 'Dostawa czołgów', ikona: '🛡️', opis: '+250 czołgów', sprz: { abrams: 250 } },
    podatki:     { nazwa: 'Sprawny fiskus', ikona: '🧾', opis: 'podatki +6% przez całą grę', perk: ['podatki', 0.06] },
    kontrakty:   { nazwa: 'Dobry negocjator', ikona: '📦', opis: 'kontrakty surowcowe −8% przez całą grę', perk: ['kontrakty', 0.08] },
    sprzet:      { nazwa: 'Kontrakt dla armii', ikona: '🛡️', opis: 'sprzęt wojskowy −10% przez całą grę', perk: ['sprzet', 0.1] },
    wywiad:      { nazwa: 'Fundusz operacyjny', ikona: '🕵️', opis: 'operacje tajne i zwiady −20% przez całą grę', perk: ['wywiad', 0.2] },
    zyly:        { nazwa: 'Bogate żyły', ikona: '⛏️', opis: 'kopalnie wydobywają o 20% więcej przez całą grę', perk: ['zloza', 0.2] },
    wyz:         { nazwa: 'Wyż demograficzny', ikona: '👶', opis: 'ludność rośnie o 60% szybciej przez całą grę', perk: ['ludnosc', 0.6] },
    inzynieria:  { nazwa: 'Cud inżynierii', ikona: '🏗️', opis: 'budynki i rozbudowa −8% przez całą grę', perk: ['budowa', 0.08] },
    goraczka:    { nazwa: 'Gorączka złota', ikona: '🥇', opis: '+6 kg złota co turę, a złoto w banku i na sprzedaż o 30% więcej warte przez całą grę', perk: ['zloto', 0.3] },
    midas:       { nazwa: 'Ręka Midasa', ikona: '💼', opis: 'firmy zagraniczne dają o 50% więcej PKB przez całą grę', perk: ['zagranica', 0.5] }
  };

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
  // klucz relacji pary państw; gotowe napisy czekają w pamięci (pytane setki tysięcy razy na turę)
  const klucze = new Map();
  const klucz = (a, b) => {
    let m = klucze.get(a); if (!m) klucze.set(a, m = new Map());
    let k = m.get(b); if (k === undefined) m.set(b, k = a < b ? a + '|' + b : b + '|' + a);
    return k;
  };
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
  // poniżej 1 mln $ – w tysiącach (np. cena sztuki sprzętu), poniżej 10 mln $ – z jednym miejscem po przecinku
  Z.kasa = function (x) {
    const mln = x * Z.MLN, a = Math.abs(mln);
    if (a >= 1000) return `${liczba(mln / 1000, 2)} mld $`;
    if (a > 0 && a < 1 && Math.round(a * 1000) >= 1) return `${liczba(mln * 1000)} tys. $`;
    return `${liczba(mln, a < 10 ? 1 : 0)} mln $`;
  };
  // surowce: masowe w tonach (×1000 t), cenne w kg (×10 kg; od 1000 kg w tonach)
  Z.mnoznikSurowca = s => (Z.SUROWCE[s].jedn ? Z.SUROWCE[s].jedn[1] : Z.SUROWCE[s].tony ? 1000 : 10);
  Z.jednostkaSurowca = s => (Z.SUROWCE[s].jedn ? Z.SUROWCE[s].jedn[0] : Z.SUROWCE[s].tony ? 't' : 'kg');
  Z.ilosc = function (s, ile) {
    if (Z.SUROWCE[s].jedn) return `${liczba(ile * Z.SUROWCE[s].jedn[1], 1)} ${Z.SUROWCE[s].jedn[0]}`;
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

  Z.scen = stan => global.SCENARIUSZE[stan.scenariusz] || (Z.scenKontynentu ? Z.scenKontynentu(stan.scenariusz) : undefined);   // tryb kontynentu: js/kontynent.js
  // scenariusz może korzystać z tabel innego („dane”: miasta, złoża, eksport, bonusy, kształty) i ma epokę zasad: '1936' (dawna) albo '2026' (nowa)
  Z.daneScen = stan => Z.scen(stan).dane || stan.scenariusz;
  Z.epoka = stan => { const S = stan && Z.scen(stan); return !S ? '2026' : S.epoka || (S.rok >= 1955 ? '2026' : '1936'); };
  // próg drogi do zwycięstwa: własny scenariusza („progi”) albo z epoki
  Z.progDrogi = (stan, X, nazwa) => { const p = (Z.scen(stan).progi || {})[nazwa]; return p === undefined ? X[Z.epoka(stan)] : p; };
  Z.nazwaT = (stan, t) => Z.scen(stan).terytoria[t].n;
  Z.sasiedzi = (stan, t) => Z.scen(stan).terytoria[t].sas;
  Z.data = stan => `${KW[stan.kwartal - 1]} kw. ${stan.rok}`;
  Z.naTurze = stan => stan.kolejnosc[stan.kolej];

  // Państwa o nazwach w liczbie mnogiej: „Niemcy odrzucają”, a nie „Niemcy odrzuca”
  const MNOGIE = ['Stany Zjednoczone', 'Chiny', 'Niemcy (III Rzesza)', 'Niemcy', 'Włochy', 'Indie', 'Węgry', 'Czechy', 'Filipiny', 'Bahamy', 'Wyspy Salomona', 'Zjednoczone Emiraty Arabskie'];
  const CZAS = { żąda: 'żądają', prowadzi: 'prowadzą', dociera: 'docierają', zrywa: 'zrywają', traci: 'tracą', łamie: 'łamią', znosi: 'znoszą', zamyka: 'zamykają', wypowiada: 'wypowiadają', wygrywa: 'wygrywają', udaremnia: 'udaremniają',
    przestaje: 'przestają', przekazuje: 'przekazują', osiąga: 'osiągają', odrzuca: 'odrzucają', odradza: 'odradzają', dotrzymuje: 'dotrzymują', przyjmuje: 'przyjmują',
    zdobywa: 'zdobywają', wysyła: 'wysyłają', sprzedaje: 'sprzedają', kupuje: 'kupują', otrzymuje: 'otrzymują', kontroluje: 'kontrolują', chce: 'chcą', ma: 'mają', jest: 'są',
    bierze: 'biorą', sprowadza: 'sprowadzają', nakłada: 'nakładają', inwestuje: 'inwestują', wydala: 'wydalają', wchodzi: 'wchodzą', zyskuje: 'zyskują', atakuje: 'atakują', uderza: 'uderzają', zajmuje: 'zajmują', przejmuje: 'przejmują', ustępuje: 'ustępują', znika: 'znikają', odchodzi: 'odchodzą', buduje: 'budują', zapowiada: 'zapowiadają', odbiera: 'odbierają' };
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
    stan.dziennik.push({ nr: stan.dziennikNr, r: stan.runda, d: Z.data(stan), tekst, typ, kto: kto || [], tylko });
    if (stan.dziennik.length > 400) stan.dziennik.splice(0, stan.dziennik.length - 400);
  }
  Z.wpis = wpis;

  // ---- Nowa gra -----------------------------------------------------------------
  // ustawienia: { scenariusz: '1936', gracze: ['255','290'], ziarno?: liczba, trudnosc?: 'spokojny' | 'normalny' | 'agresywny' }
  Z.nowaGra = function (ust) {
    const sc = global.SCENARIUSZE[ust.scenariusz];
    const stan = {
      wersja: Z.WERSJA_ZAPISU, scenariusz: sc.id, runda: 1, rok: sc.rok, kwartal: sc.kwartal,
      trudnosc: Z.ZASADY.trudnosc[ust.trudnosc] ? ust.trudnosc : 'agresywny',
      los: ust.ziarno || (Date.now() & 0x7fffffff), narody: {}, t: {}, t0: {},
      obietnice: [],   // obietnice inwestycji z układów: { od (kto obiecał), dla, do (tura) }
      sojusze: JSON.parse(JSON.stringify(sc.sojusze)), wojny: [], relacje: {}, propozycje: [],
      umowy: [], przywileje: [], blokady: [], blokadyMorskie: [], blokadySzlakow: [], inwestycje: [], kopZag: [],
      satelity: [], koncesje: [], opozycja: [], kontyngenty: [], wspolne: [], sankcje: [], zdarzenia: [], embarga: [], tranzyt: [],
      eksR: 1,         // mniejsze kraje budują kopalnie stopniowo (ZASADY.kontrakty.rozwoj)
      lud2: 1,         // miasta według zasad z 22.12.2026 (starsze zapisy przelicza Z.dostosujZapis)
      miasta: [],      // miasta (wersja 18): { id, n, kto, r, wl?, t, p, poz, lud (tys.), um, morze, stol, za?, okr? } – opis przy Z.GDZIE
      umocnienia: [],  // fortyfikacje: { id, kto, typ, t (terytorium), p [szer., dł.], za (tury do końca budowy) }
      pakty: [],       // pakty o nieagresji: { a, b, od, do }
      placowki: [],    // ambasady i konsulaty: { kto (czyja), w (w którym państwie), rodzaj, wklad (ile kroków dyplomacji daje), od }
      kontrakty: [],   // kontrakty surowcowe: { id, od (dostawca), dla (kupiec), s, ile (na turę), cena (za jednostkę), zostalo, tury }   // zależności (s = satelita, p = patron), koncesje (od → dla), finansowanie opozycji (od → cel)
      rynek: {},       // rynek surowców (wersja 18): surowiec → mnożnik ceny sprzedaży wspólny dla świata (brak wpisu = 1)
      dziennik: [], dziennikNr: 0, kolejnosc: [], kolej: 0, nastepneId: 1, koniec: null, kryzys: null
    };
    stan.ziarno = stan.los;   // do wahań cen (ta sama cena dla wszystkich, bez zużywania losowań gry)
    for (const [id, t] of Object.entries(sc.terytoria)) {
      stan.t[id] = { w: t.w, r: t.w };
      stan.t0[t.w] = (stan.t0[t.w] || 0) + 1;
    }
    const stale = (global.BONUSY_STALE || {})[sc.dane || sc.id] || {};
    for (const [id, n] of Object.entries(sc.narody)) {
      const losPrzed = stan.los, d = {}; for (const k in Z.DZIALY) d[k] = 0;
      const sur = {}; for (const s in Z.SUROWCE) sur[s] = Z.ZASADY.zapasStart[s] || 0;
      const N = stan.narody[id] = {
        nazwa: n.nazwa, kolor: n.kolor, stolica: n.stolica, agresja: n.agresja || 0.03,
        gracz: ust.gracze.includes(id) && (!sc.grywalne || sc.grywalne.includes(id)) ? 'czlowiek' : 'ai', zyje: true, skarb: Z.ZASADY.skarbStart,
        d, sur, bud: Object.fromEntries(Object.keys(Z.BUDYNKI).filter(t => !Z.BUDYNKI[t].wybor).map(t => [t, 0])), kopalnie: {}, szyby: {}, urobek: {},
        budowy: [], dostawy: [], eksport: {}, perki: {}, nego: {}, krajowy: {}, rozw: {}, ops: [], mob: 0, zaop: true, tura: 0, raport: [],
        stale: null, zdolnosc: null, ul: {}, zestawy: null, zestaw: null,
        // sprzęt wojskowy (typ → sztuki), kolejka produkcji fabryk zbrojeniowych, sprzedaż sprzętu za granicę (fabryka → true)
        sprzet: {}, produkcja: [], oferta: {},
        obiekty: [], czeka: [], bank: { ile: 0, premia: 0 }, prog: {}, ataki: [],
        licz: Object.assign({ ops: 0, pomoc: 0, spec: 0, bojowe: 0, koalicje: 0, zdobyte: 0, przejete: 0, kadra: 0, wydaleni: 0, sledztwa: 0, naukowcy: 0, placowki: 0, firmy: 0, fabryki: 0 }, Object.fromEntries(Object.keys(Z.SPECJALNE).map(k => ['s_' + k, 0]))), dary: [], spec: [], wglad: {}, tarcze: [], napad: 0, glowice: 0, glowiceW: [], prosby: {}, zad: null, casus: {}, ultimata: {}, ult: 0, konwoj: 0,
        // śledztwa w tej turze, ostatnie sprowadzenie naukowców (państwo → runda), punkt wyjścia stabilności, PKB z ostatnich tur
        sled: 0, nauka: {}, naukaTura: 0, stabBaza: 0, pkbHist: [],
        // kolej (poziom sieci), polegli żołnierze do odjęcia od ludności na początku tury
        kolej: Z.ZASADY.kolej.start, polegli: 0,
        // wersja 18, etap 2: technologia wojska (poziom, ułamki co 0,25; limit naukowców tech0 ustawia startTechnologii),
        // zaległe ułamki zużycia surowców (pobierane, gdy uzbiera się pełna jednostka), wyczerpanie złóż (stopnie straty i wydobycie
        // od ostatniego spadku), pakiet dofinansowania uczelni i szkół, skażenie po awarii reaktora, sprzedaż w tej turze
        tw: 0, resz: {}, wyczerp: {}, wydobyte: {}, pakiet: null, skazenie: [], sprzedaz: {}
      };
      zalozMiasta(stan, id);
      budynkiStartowe(stan, id);
      // stałe bonusy państwa (plik scenariusze/bonusy-stale.js – po kodzie albo po nazwie)
      // nowy zapis: { bonusy: {…}, zdolnosc: '…' }; stary: sama lista działów
      const st = stale[id] || stale[n.nazwa];
      if (st) {
        const bon = st.bonusy || (st.zdolnosc === undefined ? st : null);
        if (bon) { N.stale = bon; dodajBonusStartowy(stan, id, bon); }
        if (Z.ZDOLNOSCI[st.zdolnosc]) {
          N.zdolnosc = st.zdolnosc;
          for (const [b, ile] of Object.entries(zdN(N).start || {})) for (let i = 0; i < ile; i++) dodajObiekt(stan, id, b, 2, n.stolica);
          const rk = zdN(N).reaktor;   // Francja: w dawnych epokach atomowa przychodzi później (js/atom.js)
          if (rk && Z.atomOd(stan) === null) dajReaktor(stan, id); else if (rk) dodajObiekt(stan, id, rk.dawniej[0], rk.dawniej[1], n.stolica);
        }
      }
      // start historyczny: różnica sił z pliku scenariusza („sily”, js: scenariusze/1936h.js)
      const si = (sc.sily || {})[id];
      if (si) { dodajBonusStartowy(stan, id, si); if (si.skarb) N.skarb = Math.round(N.skarb * si.skarb); }
      startTechnologii(N);
      // zakryte karty bonusów (same plusy, plusy i minusy albo same minusy) – komputer wybiera od razu, człowiek przed pierwszą turą
      N.zestawy = [];
      for (const typ of potasuj(stan, Z.ZASADY.karty.sklad)) { const k = losujZestaw(stan, typ); N.zestawy.push(Object.assign({ b: k.b, typ: k.typ, ukryty: true }, k.dod.length ? { dod: k.dod } : {}, k.bud && (sc.grywalne || []).includes(id) ? { bud: k.bud } : {})); }   // budynki z kart tylko dla mocarstw
      if (zdN(N).bezKorupcji) N.zestawy.forEach(z => { z.b.korupcja = 0; });
      if (N.gracz === 'ai') {
        const i = Math.floor(los(stan) * N.zestawy.length), g = { los: stan.los ^ 0x2545f491 };   // osobny ciąg losowy – decyzja komputera nie zmienia losowań gry
        if ((sc.grywalne || []).includes(id) && los(g) < Z.ZASADY.karty.aiZetony) wezPakiet(stan, id, wybierzG(g, Object.keys(Z.PAKIETY)), g); else wybierzZestaw(stan, id, i);
      }
      // komputer od razu sprzedaje sprzęt z fabryk, które zbuduje; człowiek wystawia ofertę sam
      if (N.gracz === 'ai') for (const f of Z.FABRYKI) if (f !== 'koszary') N.oferta[f] = true;
      if (n.dodany) stan.los = losPrzed;   // kraj dodany później (Grenlandia) nie zmienia losowań pozostałych
    }
    for (const [a, b] of sc.wojny) stan.wojny.push({ a, b, od: 1, postep: 0 });
    for (const s of stan.sojusze) for (const a of s.czlonkowie) for (const b of s.czlonkowie) if (a < b) stan.relacje[klucz(a, b)] = 70;
    for (const [a, b, v] of sc.relacje) stan.relacje[klucz(a, b)] = v;
    for (const w of stan.wojny) stan.relacje[klucz(w.a, w.b)] = -100;
    if (Z.ZASADY.zloza.kopalniaStart) kopalnieStartowe(stan);
    // zadania dostają gracze i mocarstwa z listy „grywalne” (reszta świata jest tłem i nie może wygrać)
    for (const [id, N] of Object.entries(stan.narody)) {
      if (N.gracz !== 'czlowiek' && sc.grywalne && !sc.grywalne.includes(id)) continue;
      N.zad = { duze: [], male: [], pkt: 0, zrobione: [], wymiany: 0, rozdane: false };   // duze = zadania główne (tablica; null = wykonane)
      for (let i = 0; i < Z.ZASADY.zadania.male; i++) N.zad.male.push(null);
    }
    ustalKolejnosc(stan);
    wpis(stan, `Początek gry: ${sc.nazwa}.`, 'wazne');
    return stan;
  };

  // Dolna granica poziomu: działy „na plus” mogą spaść poniżej zera, korupcja i wpływy nie
  const minPoziom = k => (Z.DZIALY[k].minus ? 0 : k === 'stabilnosc' ? Z.ZASADY.minStabilnosc : Z.DZIALY[k].wojskowy ? Z.ZASADY.minWojsko : Z.ZASADY.minPoziom);
  Z.minPoziom = minPoziom;
  // bonus w krokach; ułamek kroku (np. gospodarka: 0.5 w bonusy-stale.js) trafia do N.ul
  function dodajBonus(N, b) {
    for (const [k, v] of Object.entries(b)) {
      if (!Z.DZIALY[k] || !Number.isFinite(v)) continue;
      const calosc = Math.trunc(v);
      N.d[k] = ogr(N.d[k] + calosc, minPoziom(k), Z.ZASADY.maxPoziom);
      if (v !== calosc) dodajUlamek(N, k, v - calosc);
    }
  }
  // technologia na start (po bonusach i karcie): technologia wojska = dzisiejszy poziom, limit naukowców = 100 tys. albo więcej, jeśli państwo tyle ma
  function startTechnologii(N) {
    const t = N.d.technologia + ((N.ul || {}).technologia || 0);
    N.tw = Math.round(Math.max(Z.ZASADY.minPoziom, t) * 100) / 100;
    N.tech0 = Math.max(Z.ZASADY.nauka.limit, t);
  }
  // limit naukowców (poziom technologii): bez laboratoriów 100 tys. (albo startowy), każde laboratorium (pełna wartość) +20 tys.
  Z.limitNaukowcow = N => Math.min(Z.ZASADY.maxPoziom, (N.tech0 === undefined ? Z.ZASADY.nauka.limit : N.tech0) + Z.ZASADY.nauka.lab * mocTypu(N, 'laboratorium'));
  // technologia wojska (poziom; stare dane bez pola – poziom technologii)
  Z.techWojska = N => (N.tw === undefined ? N.d.technologia : N.tw);
  // Ułamek kroku działu (np. +0,2 = 10 tys. żołnierzy). Po zebraniu pełnego kroku poziom rośnie; działa też w dół.
  // Technologia (naukowcy) nie rośnie ponad limit z laboratoriów (Z.limitNaukowcow).
  function dodajUlamek(N, k, v) {
    const R = Z.ZASADY;
    N.ul = N.ul || {};
    if (k === 'technologia' && v > 0 && N.tech0 !== undefined) {
      v = Math.min(v, Math.round((Z.limitNaukowcow(N) - N.d[k] - (N.ul[k] || 0)) * 1000) / 1000);
      if (!(v > 0)) return;
    }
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
  // wybór karty bonusów: działy dostają kroki, gospodarka – firmy, korupcja i wpływy – afery i obce siatki w budynkach;
  // człowiek po wyborze widzi wszystkie karty odkryte (N.odkryte – do jednorazowego pokazania)
  function wybierzZestaw(stan, n, i) {
    const N = stan.narody[n];
    N.zestaw = N.zestawy[i].b;
    dodajBonusStartowy(stan, n, N.zestaw);
    startTechnologii(N);
    N.stabBaza = poziomy(N).stabilnosc;   // punkt wyjścia stabilności: start z bonusami
    if (N.gracz === 'czlowiek') N.odkryte = { karty: N.zestawy.map(z => ({ b: z.b, typ: z.typ, dod: z.dod, bud: z.bud })), wybrana: i };
    const { dod = [], bud } = N.zestawy[i];
    N.zestawy = null; delete N.zetony;
    if (bud) dajBudynki(stan, n, bud);
    for (const k of dod) dajDodatek(stan, n, k);
    if (dod.length || bud) synchronizuj(stan, n);
  }
  // dodatek (Z.DODATKI_KART): pieniądze, surowce, gotowe budynki, żołnierze, sprzęt albo mały stały efekt
  function dajDodatek(stan, n, k) {
    const N = stan.narody[n], D = Z.DODATKI_KART[k];
    if (!D) return;
    if (D.kasa) N.skarb = zaokr(N.skarb + D.kasa);
    for (const [s, q] of Object.entries(D.sur || {})) dodajSurowiec(stan, n, s, q);
    for (const [typ, poz] of D.bud || []) dodajObiekt(stan, n, typ, poz, N.stolica);
    if (D.dzial) dodajBonus(N, D.dzial);
    for (const [typ, ile] of Object.entries(D.sprz || {})) dodajSprzet(N, typ, ile);
    if (D.perk) dodajPerk(N, D.perk[0], D.perk[1]);
  }
  function dodajPerk(N, k, v) { N.perki = N.perki || {}; N.perki[k] = Math.round(((N.perki[k] || 0) + v) * 1000) / 1000; if (!N.perki[k]) delete N.perki[k]; }
  // ---- Pakiet zamiast karty: pięć stałych bonusów (działy i premie specjalne; losuje się tylko ich wysokość), budynki na start
  // („bud”: [budynek, poziom], wartość każdego zestawu to około 1 mld $; 'zloze' = kopalnie największego (0) albo drugiego (1) złoża)
  // i jeden ukryty dodatek jednorazowy. premie = dodatkowe stałe premie pakietu (bez losowania). Karty losują jeden z tych samych zestawów budynków.
  Z.PAKIETY = {
    gospodarka: { nazwa: 'Gospodarczy', ikona: '🏭', b: ['gospodarka', 'budowa', 'zagranica', 'ludnosc', 'stabilnosc'], bud: [['firma', 2], ['firma', 2]] },
    wojsko:     { nazwa: 'Wojskowy', ikona: '⚔️', b: ['wojsko', 'fabryki', 'zloza', 'technologia', 'wywiadW'], bud: [['zaklPancerne', 2], ['stoczniaWoj', 1], ['zaklLotnicze', 1], ['zloze', 0]], premie: { sila: 0.08, sprzet: 0.12, rekrut: 0.2 } },
    nauka:      { nazwa: 'Naukowy', ikona: '🔬', b: ['technologia', 'budowa', 'szczescie', 'gospodarka', 'dyplomacja'], bud: [['laboratorium', 1], ['centrum', 1], ['uczelnia', 1]] },
    dyplomacja: { nazwa: 'Dyplomatyczny', ikona: '🕊️', b: ['dyplomacja', 'zagranica', 'wywiadZ', 'szczescie', 'stabilnosc'], bud: [['port', 1], ['firma', 2], ['magazyn', 1]] },
    wywiad:     { nazwa: 'Wywiadowczy', ikona: '🕵️', b: ['wywiadZ', 'wywiadW', 'duchy', 'dyplomacja', 'technologia'], bud: [['akademia', 2], ['szkolaKW', 2]] },
    surowce:    { nazwa: 'Surowcowy', ikona: '⛏️', b: ['zloza', 'zloto', 'budowa', 'fabryki', 'gospodarka'], bud: [['huta', 2], ['rafineria', 1], ['zloze', 1]] },
    ludnosc:    { nazwa: 'Ludnościowy', ikona: '👪', b: ['ludnosc', 'stabilnosc', 'szczescie', 'gospodarka', 'wywiadW'], bud: [['osiedle', 2], ['osiedle', 2], ['szpital', 2], ['farma', 2], ['farma', 2], ['liceum', 2]] },
    rownowaga:  { nazwa: 'Zrównoważony', ikona: '⚖️', b: ['gospodarka', 'wojsko', 'dyplomacja', 'technologia', 'stabilnosc'], bud: [['firma', 2], ['zaklPancerne', 1], ['uczelnia', 2]] }
  };
  // budynki zestawu dla konkretnego państwa: [{ typ, poz, s }] – bez morza zakłady lotnicze zamiast stoczni i firma zamiast portu
  Z.budynkiPakietu = function (stan, n, id) {
    const morze = Z.miasta(stan, n).some(m => m.morze);
    return Z.PAKIETY[id].bud.flatMap(([typ, poz]) => (typ === 'zloze' ? Z.zestawKopalni(stan, n, poz).map(k => ({ typ: k.typ, poz: 1, s: k.s }))
      : typ === 'stoczniaWoj' && !morze ? [{ typ: 'zaklLotnicze', poz }] : typ === 'port' && !morze ? [{ typ: 'firma', poz }] : [{ typ, poz }]));
  };
  function dajBudynki(stan, n, id) {
    const N = stan.narody[n];
    for (const b of Z.budynkiPakietu(stan, n, id)) {
      if (b.s) dodajKopalnie(stan, n, b.typ, b.s);
      else if (b.typ === 'port') { const m = Z.miasta(stan, n).filter(x => x.morze).sort((x, y) => y.poz - x.poz || y.lud - x.lud || (x.id < y.id ? -1 : 1))[0]; N.bud.port = (N.bud.port || 0) + 1; N.obiekty.push({ typ: 'port', s: null, t: m.t, p: Z.miejsceWMiescie(stan, m), poz: b.poz, m: m.id }); }   // port z pakietu staje w mieście nad morzem niezależnie od jego poziomu
      else dodajObiekt(stan, n, b.typ, b.poz, N.stolica);
    }
    synchronizuj(stan, n);
  }
  Z.JEDNORAZOWE = Object.keys(Z.DODATKI_KART).filter(k => !Z.DODATKI_KART[k].perk);
  Z.BONUSY_ZETONOW = () => Object.keys(Z.DZIALY).filter(d => !Z.DZIALY[d].minus).map(k => ({ k, dzial: true, nazwa: Z.DZIALY[k].nazwa }))
    .concat(Object.keys(Z.PREMIE).filter(k => Z.PREMIE[k].wartosci).map(k => ({ k, dzial: false, nazwa: Z.PREMIE[k].nazwa })));
  // wartość wyniku w (0–3) dla bonusu k: kroki działu albo ułamek premii
  Z.wartoscZetonu = (k, w) => (Z.PREMIE[k] && Z.PREMIE[k].wartosci ? Z.PREMIE[k].wartosci[w] : Z.ZASADY.zetony.dzial[k][w]);
  // szanse na wyniki przy stawce „ile” żetonów (między progami płynnie)
  Z.szanseZetonow = function (ile) {
    const P = Z.ZASADY.zetony.progi, x = ogr(ile || 0, 0, P[P.length - 1][0]);
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    const u = (x - P[i][0]) / (P[i + 1][0] - P[i][0]);
    return P[i][1].map((a, j) => a + (P[i + 1][1][j] - a) * u);
  };
  const wybierzG = (gen, l) => l[Math.floor(los(gen) * l.length)];
  function rzutZetonem(gen, k, stawka) {
    const S = Z.szanseZetonow(stawka);
    let x = los(gen), w = 0;
    while (w < S.length - 1 && x >= S[w]) { x -= S[w]; w++; }
    return { k, w, v: Z.wartoscZetonu(k, w), ile: stawka };
  }
  // po losowaniu wyniki stają się bonusami startowymi i premiami na całą grę
  function zakonczZetony(stan, n) {
    const N = stan.narody[n], b = {};
    for (const x of N.zetony.wyniki) if (Z.DZIALY[x.k]) b[x.k] = (b[x.k] || 0) + x.v; else if (x.v) dodajPerk(N, x.k, x.v);
    N.zestaw = b; N.zestawy = null;
    dodajBonusStartowy(stan, n, b);
    startTechnologii(N);
    N.stabBaza = poziomy(N).stabilnosc;
  }
  function wezPakiet(stan, n, id, gen) {
    const N = stan.narody[n];
    N.zetony = { wyniki: Z.PAKIETY[id].b.map(k => rzutZetonem(gen, k, Z.ZASADY.zetony.stawka)) };
    const dod = wybierzG(gen, Z.JEDNORAZOWE);   // ukryty bonus
    if (N.gracz === 'czlowiek') N.odkryte = { zetony: N.zetony.wyniki, pakiet: id, dod, rzuty: Z.ZASADY.zetony.rzuty };
    for (const [k, v] of Object.entries(Z.PAKIETY[id].premie || {})) dodajPerk(N, k, v);
    zakonczZetony(stan, n); dajBudynki(stan, n, id); dajDodatek(stan, n, dod); synchronizuj(stan, n);
    if (N.gracz === 'czlowiek') delete N.zetony;
  }
  // Przelosowanie jednego bonusu z pakietu (razem ZASADY.zetony.rzuty razy): zostaje lepszy z dwóch wyników, państwo dostaje tylko różnicę
  Z.bladPrzelosowania = function (stan, n, i) {
    const o = stan.narody[n].odkryte, x = o && o.zetony && o.zetony[i]; if (!x || stan.runda > 1) return 'Nie ma czego losować.';
    return !(o.rzuty > 0) ? 'Nie masz już przelosowań.' : x.w >= Z.ZASADY.zetony.nazwy.length - 1 ? 'Lepszego wyniku nie ma.' : null;
  };
  function przelosuj(stan, n, i) {
    const N = stan.narody[n], x = N.odkryte.zetony[i], y = rzutZetonem(stan, x.k, Z.ZASADY.zetony.stawka); N.odkryte.rzuty--; if (y.w <= x.w) return false;
    const v = Math.round((y.v - x.v) * 1000) / 1000; x.w = y.w; x.v = y.v;
    if (!Z.DZIALY[x.k]) dodajPerk(N, x.k, v);
    else {
      N.zestaw[x.k] = (N.zestaw[x.k] || 0) + v; dodajBonusStartowy(stan, n, { [x.k]: v });
      if (x.k === 'technologia') { N.tw = Math.round((N.tw + v) * 100) / 100; N.tech0 = Math.max(Z.ZASADY.nauka.limit, N.d.technologia + ((N.ul || {}).technologia || 0)); }
      if (x.k === 'stabilnosc') N.stabBaza = zaokr((N.stabBaza || 0) + v, 100);
    }
    return true;
  }
  // ---- Budynki startowe, bonusy startowe, oznaczenia w budynkach (afery, siatki) ----
  // ziemie państwa do rozstawienia budynków: stolica, potem reszta własnej ziemi
  const ziemieStartowe = (stan, n) => { const N = stan.narody[n], l = Z.terytoriaNarodu(stan, n).filter(t => stan.t[t].r === n && t !== N.stolica).sort(); return stan.t[N.stolica] && stan.t[N.stolica].w === n ? [N.stolica].concat(l) : l; };
  // budynek na start (i z bonusów): w mieście z wolnym miejscem i ludźmi do pracy; kopalnie poza miastem; t = zapas, gdy miasta nie ma
  function dodajObiekt(stan, n, typ, poz, t) {
    const N = stan.narody[n], g = Z.gdzie(typ);
    N.bud[typ] = (N.bud[typ] || 0) + 1;
    const id = g === 'oboz' ? null : Z.najlepszeMiasto(stan, n, typ, g === 'poza'), m = id && Z.miasto(stan, id);
    if (m && g !== 'poza') N.obiekty.push({ typ, s: null, t: m.t, p: Z.miejsceWMiescie(stan, m), poz, m: m.id });
    else if (m) { const x = Z.miejscePozaMiastem(stan, n, m, typ); N.obiekty.push({ typ, s: null, t: x.t, p: x.p, poz, m: m.id, poza: 1 }); }
    else N.obiekty.push({ typ, s: null, t, p: Z.miejsceBudynku(stan, n, typ, t), poz });
  }
  // każde państwo zaczyna z tą samą liczbą firm i warsztatów (ZASADY.gospodarka), rozstawionych po jego miastach; portu na start nie ma
  // nikt – buduje się go w mieście nad morzem (BUDYNKI.port.minMiasto)
  function budynkiStartowe(stan, n) {
    const R = Z.ZASADY.gospodarka, ziemie = ziemieStartowe(stan, n);
    if (!ziemie.length) return;
    for (let i = 0; i < R.firmy; i++) dodajObiekt(stan, n, 'firma', R.poziom, ziemie[i % ziemie.length]);
    for (let i = 0; i < R.warsztaty; i++) dodajObiekt(stan, n, 'warsztat', R.poziom, ziemie[(i + 1) % ziemie.length]);
  }
  // każde mocarstwo zaczyna z kopalniami u siebie, na największym z czterech głównych złóż. Wydobycie ma być wszędzie podobne do kopalni
  // na ogromnym złożu (×1,5), więc przy słabszych złożach dochodzi druga: małe = kopalnia + mała kopalnia (1 + 0,5), ubogie = dwie kopalnie (2 × 0,75)
  Z.GLOWNE_ZLOZA = ['wegiel', 'ropa', 'gaz', 'zelazo'];
  Z.najwiekszeZloza = (stan, n) => Z.GLOWNE_ZLOZA.slice().sort((a, b) => Z.stopienZloza(stan, n, b) - Z.stopienZloza(stan, n, a) || Z.zloze(stan, n, b) - Z.zloze(stan, n, a));
  Z.zestawKopalni = (stan, n, ktore = 0) => { const s = Z.najwiekszeZloza(stan, n)[ktore]; return [['kopalnia', 'kopalnia'], ['kopalnia', 'szyb'], ['kopalnia'], ['kopalnia']][Z.stopienZloza(stan, n, s)].map(typ => ({ typ, s })); };
  function dodajKopalnie(stan, n, typ, s) {
    const N = stan.narody[n], id = Z.najlepszeMiasto(stan, n, typ, true, s), m = id && Z.miasto(stan, id), x = m ? Z.miejscePozaMiastem(stan, n, m, typ) : { t: N.stolica, p: Z.miejsceBudynku(stan, n, typ, N.stolica) }, K = kopalnie(N, typ);
    K[s] = (K[s] || 0) + 1;
    N.obiekty.push(Object.assign({ typ, s, t: x.t, p: x.p }, m ? { m: m.id, poza: 1 } : {}));
  }
  function kopalnieStartowe(stan) {
    const losPrzed = stan.los;   // te budynki nie zmieniają pozostałych losowań gry
    for (const n of Object.keys(stan.narody).filter(x => Z.mocarstwo(stan, x)).sort()) { for (const k of Z.zestawKopalni(stan, n)) dodajKopalnie(stan, n, k.typ, k.s); synchronizuj(stan, n); }
    stan.los = losPrzed;
  }
  // elektrownia atomowa ze zdolności państwa (Francja): na start albo – w dawnych latach – gdy przyjdzie epoka atomu
  function dajReaktor(stan, n) {
    const N = stan.narody[n], R = zdN(N).reaktor; if (!R || N.rkDar) return;
    N.rkDar = 1; dodajObiekt(stan, n, 'atomowa', R.poziom, N.stolica); dodajSurowiec(stan, n, 'uran', R.uran); synchronizuj(stan, n);
  }
  Z.dajReaktor = dajReaktor;
  // miasta na start (scenariusze/miasta.js): stolica i pozostałe – wielkość równa dla wszystkich (ZASADY.miasta.start)
  function zalozMiasta(stan, n) {
    const N = stan.narody[n], R = Z.ZASADY.miasta.start;
    let lista = (((global.MIASTA || {})[Z.daneScen(stan)] || {})[n] || []).filter(x => stan.t[x.t] && stan.t[x.t].w === n);
    if (!lista.length && stan.t[N.stolica]) lista = [{ n: Z.nazwaT(stan, N.stolica), p: Z.scen(stan).terytoria[N.stolica].s, t: N.stolica, morze: 0 }];   // państwo bez wpisu: jedno miasto w stolicy
    lista.forEach((x, i) => {
      const S = i === 0 ? R.stolica : R.inne;
      stan.miasta.push({ id: 'm' + stan.nastepneId++, n: x.n, kto: n, r: n, t: x.t, p: x.p.slice(), poz: S.poz, lud: S.lud, um: 0, morze: x.morze ? 1 : 0, stol: i === 0 ? 1 : 0 });
    });
  }
  // ± firmy na starcie (bonus albo minus gospodarki); zostaje co najmniej jedna firma
  function zmienFirmy(stan, n, ile) {
    const N = stan.narody[n], R = Z.ZASADY.gospodarka, ziemie = ziemieStartowe(stan, n);
    for (let i = 0; i < ile && ziemie.length; i++) dodajObiekt(stan, n, 'firma', R.poziom, ziemie[(N.bud.firma || 0) % ziemie.length]);
    for (let i = 0; i < -ile && (N.bud.firma || 0) > 1; i++) {
      const j = N.obiekty.map((o, k) => [o, k]).filter(x => x[0].typ === 'firma').sort((a, b) => (a[0].poz || 1) - (b[0].poz || 1))[0];
      if (!j) break;
      N.obiekty.splice(j[1], 1); N.bud.firma--;
    }
  }
  // afera korupcyjna (rodzaj 'kor') albo obca siatka (rodzaj 'siatka', sponsor = kto ją założył; null = nieznany)
  // w losowym budynku, który jeszcze jej nie ma; zwraca budynek albo null
  function zasiej(stan, n, rodzaj, sponsor) {
    const N = stan.narody[n];
    if (rodzaj === 'kor' && zdN(N).bezKorupcji) return null;
    const wolne = N.obiekty.filter(o => !o.wl && !o[rodzaj]);
    if (!wolne.length) return null;
    const o = wybierz(stan, wolne);
    o[rodzaj] = rodzaj === 'kor' ? stan.runda : (sponsor || '?');
    delete o[rodzaj + 'W'];
    return o;
  }
  Z.zasiej = zasiej;
  function dodajBonusStartowy(stan, n, b) {
    const N = stan.narody[n], zwykle = {};
    for (const [k, v] of Object.entries(b)) {
      if (!Z.DZIALY[k] || !Number.isFinite(v) || !v) continue;
      if (k === 'gospodarka') zmienFirmy(stan, n, Math.round(v * Z.ZASADY.gospodarka.firmyZaKrok));
      else if (k === 'korupcja' || k === 'wplywy') for (let i = 0; i < v; i++) zasiej(stan, n, k === 'korupcja' ? 'kor' : 'siatka', null);
      else zwykle[k] = v;
    }
    dodajBonus(N, zwykle);
    synchronizuj(stan, n);
  }
  // PKB z budynków (mld $): firmy, warsztaty, fabryki i firmy zagraniczne
  Z.pkbBudynkow = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY, zd = zdN(N);
    let p = 0;
    const przetw = N.bud.firma && Z.przetworstwo(stan, n) ? 1 + R.zloza.przetworstwo.pkb : 1;   // premia przetwórstwa dla firm
    for (const [typ, B] of Object.entries(Z.BUDYNKI)) if (B.pkb && N.bud[typ]) p += Z.pkbTypu(stan, n, typ) * mocTypu(N, typ) * (typ === 'firma' ? przetw * (N.gw ? 1 - R.gospodarkaWojenna.firmy : 1) : 1);
    // premia z poziomu miasta dla stojących w nim budynków i zakupy mieszkańców
    for (const m of stan.miasta || []) if (m.kto === n && !(m.za > 0)) {
      const pm = (R.miasta.pkb[m.poz] || 0) + Z.premiaPasazerskiej(stan, m) + Z.premiaMiastaPoIgrzyskach(m), pl = N.bud.liceum && Z.premiaLiceumFirm ? Z.premiaLiceumFirm(stan, n, m.id) : 0;   // liceum przemysłowe: firmy w mieście
      if (pm || pl) for (const o of N.obiekty) if (o.m === m.id && !o.poza && Z.BUDYNKI[o.typ].pkb) p += (pm + (o.typ === 'firma' ? pl : 0)) * Z.pkbTypu(stan, n, o.typ) * mocObiektu(N, o);
      if (!m.okr) p += R.miasta.pkbLudnosci * m.lud / 100;
    }
    p *= 1 + (R.kolej.pkb[Z.poziomKolei(N)] || 0) + (R.port.pkb[Z.poziomPortu(stan, n)] || 0) + (N.wyk || 0) + Z.premiaPkbAtomu(N) + perk(N, 'pkb');   // kolej i port: premia do PKB z budynków; N.wyk = wykształcenie (szkoły i licea)
    const zysk = i => R.inwestycje.zyski[i.poz || 1] || 1;   // ulepszone firmy zagraniczne dają więcej obu stronom
    return p + Z.inwestycjeNarodu(stan, n).reduce((a, i) => a + zysk(i), 0) * R.inwestycje.pkb * (1 + perk(N, 'zagranica')) + Z.inwestycjeW(stan, n).reduce((a, i) => a + zysk(i), 0) * R.inwestycje.pkbGospodarza;
  };
  // PKB budynku danego typu przy pełnej wartości (mld $), ze zdolnościami państwa
  Z.pkbTypu = function (stan, n, typ) {
    const zd = zdN(stan.narody[n]), B = Z.BUDYNKI[typ];
    if (typ === 'firma' && zd.firmyUmowa) return B.pkb * (1 + Z.premiaUmowRegionu(stan, n));
    return (zd.pkbTyp || {})[typ] || (B.fabryka ? Z.pkbFabryki(stan, n, typ) : B.pkb || 0);
  };
  // PKB jednego stojącego budynku (mld $): poziom, fuzja, premia miasta
  Z.pkbObiektu = function (stan, n, o) {
    const m = o.m && !o.poza ? Z.miasto(stan, o.m) : null;
    return Z.pkbTypu(stan, n, o.typ) * mocObiektu(stan.narody[n], o) * (1 + (m && m.kto === n ? (Z.ZASADY.miasta.pkb[m.poz] || 0) + Z.premiaPasazerskiej(stan, m) + Z.premiaMiastaPoIgrzyskach(m) + (o.typ === 'firma' && Z.premiaLiceumFirm ? Z.premiaLiceumFirm(stan, n, m.id) : 0) : 0));
  };
  // PKB fabryki zbrojeniowej (pełna wartość, mld $): stoi bez zamówień – 2, pracuje – więcej, w czasie wojny najwięcej (koszary zawsze 2)
  Z.fabrykaPracuje = (N, typ) => (N.produkcja || []).some(z => Z.SPRZET[z.typ] && Z.SPRZET[z.typ].fab === typ) || (N.pracowaly || []).includes(typ);
  Z.pkbFabryki = function (stan, n, typ) {
    const N = stan.narody[n], R = Z.ZASADY.gospodarkaWojenna;
    if (typ === 'koszary') return Z.BUDYNKI[typ].pkb; if (!Z.fabrykaPracuje(N, typ)) return R.pkbStoi;
    return Z.wrogowie(stan, n).length ? R.pkbWojna : R.pkbPraca;
  };
  // Działy pochodne: gospodarka z PKB, korupcja i wpływy z liczby afer i siatek w budynkach państwa
  function synchronizuj(stan, n) {
    const N = stan.narody[n], R = Z.ZASADY;
    if (!N) return;
    praca(stan, n);   // budynki bez ludzi do pracy stoją
    if (N.go) Z.przeliczPrad(stan, n);
    // (najpierw zaokrąglenie do 0,001 – inaczej np. 2,9996 dałoby poziom 2 i ułamek 1,000)
    const L = Math.round(ogr((Z.pkbBudynkow(stan, n) - R.podatkiBaza) / R.podatkiZaGospodarke, R.minPoziom, R.maxPoziom) * 1000) / 1000, c = Math.floor(L + 1e-9);
    N.d.gospodarka = c; N.ul = N.ul || {}; N.ul.gospodarka = Math.round((L - c) * 1000) / 1000;
    let kor = 0, siat = 0;
    for (const o of N.obiekty) { if (o.kor) kor++; if (o.siatka) siat++; }
    N.d.korupcja = zdN(N).bezKorupcji ? 0 : Math.min(R.maxPoziom, kor); N.ul.korupcja = 0;
    N.d.wplywy = Math.min(R.maxPoziom, siat); N.ul.wplywy = 0;
  }
  Z.synchronizuj = synchronizuj;
  function potasuj(stan, lista) {
    const t = lista.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(los(stan) * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }
  // Karta bonusów ma wartość dla WSZYSTKICH działów (także 0 – kategoria może być pusta). Rodzaje (ZASADY.karty):
  //  • same plusy: 3–5 działów +1…+3 (poza gospodarką +2…+4), reszta 0, bez korupcji i wpływów, 0–2 dodatki;
  //  • plusy i minusy: 2–4 działy +2…+5 (poza gospodarką +3…+6), 1–2 działy −1…−strata, korupcja i wpływy 0…afery (ZASADY.karty) oraz 0–3 dodatki (Z.DODATKI_KART);
  //  • same minusy: 1–3 działy −1…−2, korupcja 0…2, wpływy 0…1.
  function losujZestaw(stan, typ) {
    const plus = Object.keys(Z.DZIALY).filter(d => !Z.DZIALY[d].minus);
    const od = (a, z) => a + Math.floor(los(stan) * (z - a + 1));
    const lista = potasuj(stan, plus), b = {}, K = Z.ZASADY.karty, dod = [];
    // dodatki losuje osobny ciąg (nie przestawia losowań gry)
    const dodatki = szanse => {
      const g = { los: stan.los ^ 0x5bd1e995 }, pula = Object.keys(Z.DODATKI_KART);
      let x = los(g), ile = 0;
      while (ile < szanse.length - 1 && x >= szanse[ile]) { x -= szanse[ile]; ile++; }
      while (dod.length < ile) dod.push(pula.splice(Math.floor(los(g) * pula.length), 1)[0]);
    };
    if (typ === 'plusy') { const m = od(3, 5); lista.forEach((d, i) => { b[d] = i < m ? od(1, 3) : 0; }); dodatki(K.dodatkiPlusy || [1]); }
    else if (typ === 'mieszana') { const m = od(2, 4), s = od(1, 2); lista.forEach((d, i) => { b[d] = i < m ? od(2, 5) : i < m + s ? -od(1, K.strata) : 0; }); b.korupcja = od(0, K.afery); b.wplywy = od(0, K.afery);
      dodatki(K.dodatki);
    }
    else { const s = od(1, 3); lista.forEach((d, i) => { b[d] = i < s ? -od(1, 2) : 0; }); b.korupcja = od(0, 2); b.wplywy = od(0, 1); }
    if (K.wzmocnienie) for (const d in b) if (b[d] > 0 && d !== 'gospodarka' && !Z.DZIALY[d].minus) b[d] += K.wzmocnienie;
    // kolejność jak na liście działów
    const wynik = {};
    for (const d in Z.DZIALY) wynik[d] = b[d] || 0;
    const bud = K.budynki ? wybierzG({ los: stan.los ^ 0x1f83d9ab }, Object.keys(Z.PAKIETY)) : null;   // zestaw budynków jak w losowym pakiecie (osobny ciąg losowy)
    return { b: wynik, typ, dod, bud };
  }

  function ustalKolejnosc(stan) {
    stan.kolejnosc = Object.keys(stan.narody).filter(n => stan.narody[n].zyje)
      .sort((a, b) => Z.potega(stan, b) - Z.potega(stan, a) || (a < b ? -1 : 1));
    stan.kolej = 0;
  }

  // ---- Zapytania o stan ---------------------------------------------------------
  // lista [id, terytorium] w pamięci (bardzo często pytane); obiekty terytoriów powstają tylko na początku gry, właściciel jest zawsze czytany na nowo
  const listaT = new WeakMap(), terytoria = stan => { let l = listaT.get(stan.t); if (!l) { l = Object.entries(stan.t); if (stan.kolejnosc && stan.kolejnosc.length) listaT.set(stan.t, l); } return l; };
  Z.terytoriaNarodu = (stan, n) => { const w = []; for (const x of terytoria(stan)) if (x[1].w === n) w.push(x[0]); return w; };
  // „Ziemie”: 1,0 = cały własny kraj. Każde państwo jest warte tyle samo, niezależnie od liczby regionów.
  Z.ziemie = function (stan, n) {
    let s = 0;
    for (const id in stan.t) { const t = stan.t[id]; if (t.w === n) s += (t.r === n || (!t.ok && Z.mocarstwo(stan, n)) ? 1 : Z.ZASADY.okupacja) / stan.t0[t.r]; }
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
    // natarcie z bazy wojskowej: ziemia wroga obok kraju, w którym stoi baza
    if (!najl && stan.bazyL) for (const k of Z.gospodarzeBaz(stan, zw)) if (k !== prz) for (const t of Z.terytoriaNarodu(stan, k)) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, t))) if (typ === 'l' && stan.t[x].w === prz && (!najl || x < najl.cel)) najl = { z: t, cel: x, typ, baza: k };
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
             postawa: Z.postawa(stan, n, x), postawaWroga: Z.postawa(stan, x, n), umocnienia: Z.bonusUmocnien(stan, n, x), umocnieniaWroga: Z.bonusUmocnien(stan, x, n),
             prognoza: Z.prognozaFrontu(stan, n, x) };
  };
  Z.umowyNarodu = (stan, n) => stan.umowy.filter(u => u.a === n || u.b === n).map(u => (u.a === n ? u.b : u.a));
  Z.maUmowe = (stan, a, b) => stan.umowy.some(u => (u.a === a && u.b === b) || (u.a === b && u.b === a));
  // dobre relacje się opłacają: przyjazne państwa (relacje ≥ prog) podnoszą podatki, a umowa z bliskim przyjacielem jest warta więcej
  // firmy zagraniczne (działające): należące do państwa n oraz stojące na jego ziemi
  Z.inwestycjeNarodu = (stan, n) => (stan.inwestycje || []).filter(i => i.od === n && !(i.za > 0) && stan.narody[i.w].zyje);
  Z.inwestycjeW = (stan, n) => (stan.inwestycje || []).filter(i => i.w === n && !(i.za > 0) && stan.narody[i.od].zyje);
  // id firmy zagranicznej (stare zapisy bez id: z położenia)
  Z.idInwestycji = i => i.id || [i.od, i.w].concat(i.p).join('|');
  Z.wlozoneWInwestycje = i => i.wl || Z.ZASADY.inwestycje.koszt;
  Z.zyskInwestycji = (stan, i) => { const R = Z.ZASADY.inwestycje, z = R.zyski[i.poz || 1]; return { od: R.pkb * z * (1 + perk(stan.narody[i.od], 'zagranica')), w: R.pkbGospodarza * z }; };
  Z.kosztUlepszeniaInwestycji = (stan, i) => { const R = Z.ZASADY.inwestycje, x = R.ulepszenie[(i.poz || 1) + 1]; return x ? zaokr(R.koszt * x * doplata(stan.narody[i.od]) * (Z.zd(stan, i.od).rabatInwestycji || 1)) : null; };
  Z.zwrotInwestycji = i => zaokr(Z.wlozoneWInwestycje(i) * Z.ZASADY.inwestycje.zwrot);
  // firmy, które państwo cel może sprzedać innemu państwu: { poziom: ile } (co najmniej ZASADY.inwestycje.zostaje firm musi mu zostać)
  // sprzedaje tylko firmy na własnej ziemi: nie zajęte w wojnie i nie w mieście z podziału na ziemi sojusznika
  const doWykupu = (stan, cel, o) => o.typ === 'firma' && !o.fuz && !nieDziala(stan.narody[cel], o) && !o.wl && stan.t[o.t].w === cel;
  Z.firmyDoWykupu = function (stan, cel) {
    const w = {}, C = stan.narody[cel], f = C.obiekty.filter(o => doWykupu(stan, cel, o));
    if (Z.liczbaBudynkow(stan, cel, 'firma') <= Z.ZASADY.inwestycje.zostaje) return w;
    for (const o of f) w[o.poz || 1] = (w[o.poz || 1] || 0) + 1;
    return w;
  };
  Z.cenaWykupu = (stan, poz) => zaokr(Z.wlozoneWBudynek('firma', poz) * Z.ZASADY.inwestycje.krotnosc);
  Z.bladWykupu = function (stan, n, cel, poz, uklad) {   // uklad: firma jako składnik układu – o relacjach decyduje druga strona
    const R = Z.ZASADY.inwestycje, C = stan.narody[cel], moje = stan.inwestycje.filter(i => i.od === n);
    if (Z.wWojnie(stan, n, cel)) return 'Nie kupisz firmy w państwie, z którym walczysz.';
    if (!uklad && !Z.kupiony(stan, n, cel) && Z.relacja(stan, n, cel) < R.wykupRelacje) return `${C.nazwa}: za słabe relacje na wykup firmy (potrzeba co najmniej ${R.wykupRelacje}).`;
    if (moje.length >= Z.limitFirmZag(stan, n)) return `Możesz mieć najwyżej ${Z.limitFirmZag(stan, n)} firm zagranicznych.`;
    if (moje.filter(i => i.w === cel).length >= Z.naPanstwo(stan, n, cel, R)) return `${C.nazwa}: najwyżej ${Z.naPanstwo(stan, n, cel, R)} twoje firmy w jednym państwie.`;
    if (!Z.firmyDoWykupu(stan, cel)[poz]) return `${C.nazwa} nie ma na sprzedaż firmy na poziomie ${poz}.`;
    return null;
  };
  // firma państwa cel przechodzi na własność n i działa dalej jako jego firma zagraniczna (pieniądze rozlicza ten, kto wywołuje)
  function wykupFirmy(stan, n, cel, poz, cena) {
    const C = stan.narody[cel], o = C.obiekty.find(x => (x.poz || 1) === poz && doWykupu(stan, cel, x));
    C.obiekty.splice(C.obiekty.indexOf(o), 1); zdejmijBudynek(C, 'firma');
    stan.inwestycje.push({ id: stan.nastepneId++, od: n, w: cel, t: o.t, p: o.p, za: 0, poz, wl: cena });
    spelnijObietnice(stan, n, cel);
  }
  // obietnice inwestycji z układów
  Z.obietniceNarodu = (stan, n) => (stan.obietnice || []).filter(o => o.od === n);
  function spelnijObietnice(stan, n, cel) {
    const o = (stan.obietnice || []).find(x => x.od === n && x.dla === cel);
    if (!o) return;
    stan.obietnice = stan.obietnice.filter(x => x !== o);
    Z.zmienRelacje(stan, n, cel, 5);
    if (wazne(stan, n, cel)) wpis(stan, `🤝 ${stan.narody[n].nazwa} dotrzymuje obietnicy inwestycji w państwie: ${stan.narody[cel].nazwa}.`, 'dyplomacja', [n, cel]);
  }
  function sprawdzObietnice(stan) {
    const U = Z.ZASADY.udogodnienia.obietnica;
    for (const o of (stan.obietnice || []).slice()) {
      const A = stan.narody[o.od], B = stan.narody[o.dla];
      if (A.zyje && B.zyje && !Z.wWojnie(stan, o.od, o.dla) && o.do > stan.runda) continue;
      stan.obietnice = stan.obietnice.filter(x => x !== o);
      if (!A.zyje || !B.zyje || Z.wWojnie(stan, o.od, o.dla)) continue;
      Z.zmienRelacje(stan, o.od, o.dla, -U.kara);
      for (const x of Z.scen(stan).grywalne || []) if (x !== o.od && x !== o.dla && stan.narody[x] && stan.narody[x].zyje) Z.zmienRelacje(stan, o.od, x, -U.opinia);
      if (wazne(stan, o.od, o.dla)) wpis(stan, `💔 ${A.nazwa} nie dotrzymuje obietnicy inwestycji w państwie ${B.nazwa} – relacje −${U.kara}, a z mocarstwami −${U.opinia}.`, 'wazne', [o.od, o.dla]);
    }
  }
  Z.kosztInwestycji = (stan, n) => zaokr(Z.ZASADY.inwestycje.koszt * (1 + 0.15 * (stan.inwestycje || []).filter(i => i.od === n).length) * doplata(stan.narody[n]) * (Z.zd(stan, n).rabatInwestycji || 1));
  Z.przyjaciele = function (stan, n) {
    const w = [], prog = Z.ZASADY.przyjazn.prog;
    for (const x in stan.narody) if (x !== n && stan.narody[x].zyje && (stan.relacje[klucz(n, x)] || 0) >= prog) w.push(x);
    return w;
  };
  // to samo, ale tylko liczba i najwyżej „max” (podatki liczy się bardzo często)
  function iluPrzyjaciol(stan, n, max) {
    let ile = 0; const prog = Z.ZASADY.przyjazn.prog;
    for (const x in stan.narody) if (x !== n && stan.narody[x].zyje && (stan.relacje[klucz(n, x)] || 0) >= prog && ++ile >= max) break;
    return ile;
  }
  Z.wagaUmow = (stan, n) => Z.umowyNarodu(stan, n).reduce((a, x) => a + (Z.relacja(stan, n, x) >= Z.ZASADY.przyjazn.umowaProg ? Z.ZASADY.przyjazn.umowaMnoznik : 1), 0);
  // o ile umowy handlowe podnoszą podatki (0.16 = +16%); zablokowany szlak morski zmniejsza to o połowę
  Z.maKoncesje = (stan, dla, od, typ) => (stan.koncesje || []).some(x => x.dla === dla && x.od === od && x.typ === typ && x.do > stan.runda);
  Z.premiaHandlowa = (stan, n) => ((Z.zd(stan, n).podatkiUmowa || Z.ZASADY.podatkiUmowa) * (Z.wagaUmow(stan, n) + Z.ZASADY.koncesje.umowy * Z.umowyNarodu(stan, n).filter(x => Z.maKoncesje(stan, n, x, 'polityczna')).length) + Z.premiaStazu(stan, n)) * (Z.szlakZablokowany(stan, n) ? Z.ZASADY.handel.zablokowany : 1);
  Z.limitUmow = (stan, n) => Math.max(0, Z.ZASADY.umowyBaza + Math.floor(stan.narody[n].d.dyplomacja / 2)) + (Z.zd(stan, n).umowy || 0) + Z.premiaDzielnic(stan, n, 'umowy');
  Z.wolneUmowy = (stan, n) => Z.limitUmow(stan, n) - Z.umowyNarodu(stan, n).length;

  function brutto(stan, n) {
    const N = stan.narody[n], R = Z.ZASADY, d = poziomy(N);
    // PKB w mld $ = to, co dają budynki (firmy, warsztaty, fabryki, firmy zagraniczne); podatki ≈ 1% PKB na turę.
    // Utracone i okupowane ziemie zabierają PKB razem z budynkami, które na nich stoją.
    const podstawa = Z.pkbBudynkow(stan, n);
    const mnoznik = (1 + perk(N, 'podatki') + Z.premiaDzielnic(stan, n, 'podatki') + Z.premiaRezerwy(stan, n, podstawa)) * (1 + Z.premiaGospodarza(stan, n)) * (1 + R.podatkiTech * d.technologia) * (1 + R.podatkiStab * d.stabilnosc) * (1 - R.podatkiKorupcja * d.korupcja)
      * (1 - R.podatkiWplywy * d.wplywy) * (1 + Z.premiaHandlowa(stan, n))
      * (1 + R.przyjazn.podatki * iluPrzyjaciol(stan, n, R.przyjazn.max))
      * (kryzysU(stan, n) ? { recesja: 0.85, pandemia: 0.9 }[stan.kryzys.typ] || 1 : 1)
      * (1 + (Z.zd(stan, n).podatkiPokoj && !Z.wrogowie(stan, n).length ? Z.zd(stan, n).podatkiPokoj : 0))   // turystyka
      * (1 - Z.karaSankcji(stan, n)) * Z.haki.mnoznikPodatkow.reduce((a, f) => a * (1 + f(stan, n)), 1);
    return { podstawa, mnoznik, brutto: Math.max(0, podstawa * mnoznik) };
  }
  // Co państwo oddaje innym ze swoich podatków: przywileje handlowe, koncesje gospodarcze i trybut dla patrona (razem najwyżej 60%)
  Z.daniny = function (stan, n, br) {
    const R = Z.ZASADY, b = br === undefined ? brutto(stan, n).brutto : br, lista = [];
    for (const x of stan.przywileje) if (x.od === n && stan.narody[x.dla].zyje) lista.push({ dla: x.dla, cz: R.przywilejProcent, co: 'przywilej' });
    for (const x of stan.koncesje) if (x.typ === 'gospodarcza' && x.od === n && stan.narody[x.dla].zyje) lista.push({ dla: x.dla, cz: R.koncesje.podatki, co: 'koncesja' });
    // obce siatki agentów: sponsor dostaje część podatków z budynku (udział budynku w PKB z budynków)
    const N = stan.narody[n], pk = o => (Z.BUDYNKI[o.typ].pkb && !nieDziala(N, o) ? Z.BUDYNKI[o.typ].pkb * mocObiektu(N, o) : 0);
    const siatki = N.obiekty.filter(o => o.siatka && stan.narody[o.siatka] && o.siatka !== n && stan.narody[o.siatka].zyje && pk(o) > 0 && !Z.jestPatronem(stan, o.siatka, n));   // patron bierze już trybut
    if (siatki.length) {
      const suma = N.obiekty.reduce((a, o) => a + pk(o), 0);
      for (const o of siatki) lista.push({ dla: o.siatka, cz: R.sledztwo.siatka * pk(o) / suma, co: 'siatka' });
    }
    const pat = Z.patroni(stan, n);   // wspólny satelita: trybut dzielony po równo między patronów
    // patron sam ustala, ile bierze (0–100%, js/satelity.js); pozostałe obciążenia razem najwyżej 60%, a wszystko razem – najwyżej całe podatki
    let trybut = 0;
    for (const p of pat) { const cz = (Z.nakazy ? Z.nakazy(stan, p, n).pod / 100 : R.satelita.trybut) / pat.length; trybut += cz; if (cz > 0) lista.push({ dla: p, cz, co: 'trybut' }); }
    const suma = lista.reduce((a, x) => a + (x.co === 'trybut' ? 0 : x.cz), 0), wolne = Math.max(0, Math.min(0.6, 1 - trybut)), skala = suma > wolne ? wolne / suma : 1;
    for (const x of lista) x.ile = b * x.cz * (x.co === 'trybut' ? 1 : skala);
    return lista;
  };
  // zdolności „Lider OPEC” i „Opłata od statków”: część wartości kontraktów całego świata na wskazane surowce;
  // przez cieśninę płyną surowce z jej listy (Z.CIESNINY) z kontraktów między państwami, które nie sąsiadują
  Z.oplatyOdKontraktow = function (stan, n) {
    const o = Z.zd(stan, n).odKontraktow;
    if (!o || (o.ciesnina && Z.kontroler(stan, o.ciesnina) !== n)) return 0;
    const sur = o.sur || Z.CIESNINY[o.ciesnina].sur;
    const w = (stan.kontrakty || []).reduce((a, k) => a + (sur.includes(k.s) && !(o.ciesnina && Z.styk(stan, k.od, k.dla)) ? naTure(k) * k.cena : 0), 0);
    return zaokr(ogr(w * o.czesc, o.min, o.max));
  };
  // kryzys światowy, który dotyka państwo n (null, gdy żadnego nie ma albo zdolność „Odporni na kryzysy” przed nim chroni)
  const kryzysU = (stan, n) => (stan.kryzys && !(n && (Z.zd(stan, n).bezKryzysow || (Z.kryzysOmija && Z.kryzysOmija(stan, n)))) ? stan.kryzys : null);
  Z.kryzysU = kryzysU;
  // koszty państwa (24.12.2026): szkoły, szpitale, emerytury, drogi – im bogatszy kraj, tym większa część podatków idzie na nie;
  // hamują ucieczkę najbogatszego i nadmiar pieniędzy w końcówce; wyzwania i kampanie ich nie mają (osobne wyrównanie)
  Z.kosztPanstwa = function (stan, n, b) { const K = Z.ZASADY.panstwo; return stan.misja || !(b > 0) || !Z.mocarstwo(stan, n) ? 0 : K.maks * b * b / (b + K.prog); };
  // jaka część dodatkowego dolara podatków zostaje w skarbcu (dla wyliczeń „kiedy się zwróci”)
  Z.zostajeZPodatkow = function (stan, n, b) { const K = Z.ZASADY.panstwo; return stan.misja || !(b > 0) || !Z.mocarstwo(stan, n) ? 1 : 1 - K.maks * (b * b + 2 * b * K.prog) / ((b + K.prog) * (b + K.prog)); };
  Z.podatki = function (stan, n) {
    const p = brutto(stan, n);
    const oddaje = Z.daniny(stan, n, p.brutto).reduce((a, x) => a + x.ile, 0);
    let dostaje = 0;
    const platnicy = new Set(stan.przywileje.filter(x => x.dla === n).map(x => x.od).concat(stan.koncesje.filter(x => x.dla === n && x.typ === 'gospodarcza').map(x => x.od), Z.satelityNarodu(stan, n), Z.siatkiU(stan, n)));
    for (const x of platnicy) if (stan.narody[x].zyje) for (const d of Z.daniny(stan, x)) if (d.dla === n) dostaje += d.ile;
    // stały dochód ze zdolności (np. opłaty za Kanał Sueski)
    const inne = Z.oplatyOdKontraktow(stan, n) + (Z.zd(stan, n).dochod || 0) + (Z.zd(stan, n).zaUmowe || 0) * Z.umowyNarodu(stan, n).length + Z.haki.dochod.reduce((a, f) => a + f(stan, n), 0);
    const panstwo = Z.kosztPanstwa(stan, n, p.brutto - oddaje);   // liczone od tego, co zostaje po trybucie i koncesjach
    return { podstawa: zaokr(p.podstawa), mnoznik: zaokr(p.mnoznik, 100), brutto: zaokr(p.brutto), oddaje: zaokr(oddaje), panstwo: zaokr(panstwo), dostaje: zaokr(dostaje), inne, netto: zaokr(p.brutto - oddaje - panstwo) };
  };

  Z.pojemnosc = (stan, n) => Math.floor(Z.ZASADY.pojemnosc + Z.ZASADY.pojemnoscMagazynu * mocTypu(stan.narody[n], 'magazyn')
    + Object.entries(Z.BUDYNKI).reduce((a, [typ, B]) => a + (B.pojemnosc && stan.narody[n].bud[typ] ? B.pojemnosc * mocTypu(stan.narody[n], typ) : 0), 0) + 1e-9);
  Z.wDrodze = (stan, n, s) => stan.narody[n].dostawy.reduce((x, d) => x + (d.s === s ? d.ile : 0), 0);
  // Złoża mocarstwa: wielkość 0–5 z pliku zloza.js (zwykłe państwo nie ma wpisu – kopie wszystko jak na złożu małym).
  // Mocarstwo bez własnego złoża, które zdobyło terytorium eksportera tego surowca, ma złoże „zdobyte”.
  Z.zloze = function (stan, n, s) {
    const wpis = ((global.ZLOZA || {})[Z.daneScen(stan)] || {})[n];
    if (!wpis) return 3;
    const r = Math.max(0, Math.min(5, Math.round(wpis[s] || 0)));
    return r || (s in Z.zlozaNarodu(stan, n) ? Z.ZASADY.zloza.zdobyte : 0);
  };
  // stopień złoża dziś: 0 = ubogie, 1 = małe, 2 = średnie, 3 = ogromne (z wielkości 0–5, minus stopnie utracone przez wyczerpanie)
  Z.stopienZloza = (stan, n, s) => Math.max(0, Z.ZASADY.zloza.z5[Z.zloze(stan, n, s)] - ((stan.narody[n].wyczerp || {})[s] || 0));
  // mnożnik wydobycia kopalń na dzisiejszym stopniu złoża (brak złoża = ubogie)
  Z.mnoznikZloza = (stan, n, s) => Z.ZASADY.zloza.mnoznik[Z.stopienZloza(stan, n, s)];
  Z.nazwaZloza = (stan, n, s) => Z.ZASADY.zloza.nazwy[Z.stopienZloza(stan, n, s)];
  // ile trzeba jeszcze wydobyć, żeby złoże spadło o stopień (null = ubogie, nie spada)
  Z.doWyczerpania = function (stan, n, s) {
    const R = Z.ZASADY.zloza, st = Z.stopienZloza(stan, n, s);
    if (st <= 0) return null;
    return Math.max(0, R.wyczerpanie * Z.SUROWCE[s].wydobycie * R.mnoznik[st - 1] - ((stan.narody[n].wydobyte || {})[s] || 0));
  };
  // mała kopalnia wydobywa połowę tego, co duża
  Z.wydobycieSzybu = s => Z.SUROWCE[s].wydobycie / 2;
  // gdzie państwo trzyma liczbę kopalń danego typu (surowiec → ile)
  const kopalnie = (N, typ) => (typ === 'kopalnia' ? N.kopalnie : typ === 'szyb' ? N.szyby : null);
  // „Moc” budynków danego typu: suma mnożników ich poziomów (kopalnie: dla jednego surowca).
  // Budynek, który jeszcze nie stoi na mapie (czeka na wskazanie miejsca), liczy się jak poziom 1.
  // budynek nie działa: bez pracowników, po sabotażu albo w przestoju (cyberatak, strajk, miny) do tury o.stop włącznie
  const nieDziala = (N, o) => !!(o.stoi || o.sab || o.wyl || (o.stop && o.stop >= (N.tura || 0)));
  Z.nieDziala = nieDziala;
  // kolej w przestoju (cyberatak) działa jak poziom 0
  Z.poziomKolei = N => (N.kolejStop && N.kolejStop >= (N.tura || 0) ? 0 : N.kolej || 0);
  // moc jednego budynku: zyski poziomu (0, gdy stoi); firma po fuzji: obie firmy razem, rosnące co turę (o.fuz = { t: tury pracy, p: poziom dołączonej firmy })
  function mocObiektu(N, o) {
    if (nieDziala(N, o)) return 0;
    const P = Z.ZASADY.rozbudowa.zyski, p = P[o.poz || 1] || P[1];
    const e = (N.go && N.go.prad < 1 && Z.ZASADY.finanse.prad.bierze[o.typ] ? N.go.prad : 1) * (o.op === undefined ? 1 : o.op);   // brak prądu (js/gospodarka.js), opór na zajętej ziemi (js/wojna.js)
    return (o.fuz ? (p + (P[o.fuz.p] || P[1])) * Z.mnoznikFuzji(o) : p) * e;
  }
  Z.mocObiektu = (stan, n, o) => mocObiektu(stan.narody[n], o);
  Z.mnoznikFuzji = o => (o.fuz ? Math.min(Z.ZASADY.fuzja.max, 1 + Z.ZASADY.fuzja.wzrost * o.fuz.t) : 1);
  function mocTypu(N, typ, s) {
    const K = kopalnie(N, typ), mam = K ? (K[s] || 0) : (N.bud[typ] || 0);
    if (!mam) return 0;
    const P = Z.ZASADY.rozbudowa.zyski;
    let w = 0, ile = 0;
    for (const o of N.obiekty) if (o.typ === typ && (!K || o.s === s)) { w += mocObiektu(N, o); ile++; }   // budynek bez pracowników albo po sabotażu stoi
    return w + Math.max(0, mam - ile) * P[1];
  }
  Z.mocBudynkow = (stan, n, typ, s) => mocTypu(stan.narody[n], typ, s);
  // elektrownie: ile tys. t paliw obywatele oszczędzają na turę – zwykłe: najpierw węgiel, potem gaz, potem ropa (po 1 na surowiec);
  // atomowe: węgiel i gaz (ZASADY.atom)
  const oszczednosci = N => {
    const e = mocTypu(N, 'elektrownia'), a = Z.mocAtomu(N), c = Z.mocCiepla(N), A = Z.ZASADY.atom;   // atomowe: js/atom.js
    if (!e && !a && !c) return null;
    return { wegiel: Math.min(1, e) + A.wegiel * a + c * A.cieplo.wegiel, gaz: Math.min(1, Math.max(0, e - 1)) + A.gaz * a + c * A.cieplo.gaz, ropa: Math.min(1, Math.max(0, e - 2)) };
  };
  Z.oszczednosci = (stan, n) => oszczednosci(stan.narody[n]) || {};
  // wydobycie samych kopalń i małych kopalń (to wyczerpuje złoża)
  Z.wydobycieKopaln = function (stan, n) {
    const w = {}, N = stan.narody[n];
    for (const s of Object.keys(N.kopalnie)) w[s] = mocTypu(N, 'kopalnia', s) * Z.SUROWCE[s].wydobycie * Z.mnoznikZloza(stan, n, s);
    for (const s of Object.keys(N.szyby)) w[s] = (w[s] || 0) + mocTypu(N, 'szyb', s) * Z.wydobycieSzybu(s) * Z.mnoznikZloza(stan, n, s);   // małe kopalnie
    const pl = N.bud.liceum && Z.premiaLiceumKopaln ? Z.premiaLiceumKopaln(stan, n) : 0, pk = Z.premiaKopalnKolei(stan, n);   // licea górnicze, stacje towarowe
    for (const s in w) { w[s] *= 1 + perk(N, 'zloza') + pl + pk + (zdN(N).kopalnie || 0); if (!(w[s] > 0)) delete w[s]; }
    return w;
  };
  Z.wydobycie = function (stan, n, bezTowarow) {
    const w = Z.wydobycieKopaln(stan, n);
    for (const [s, ile] of Object.entries(Z.zd(stan, n).surowce || {})) w[s] = (w[s] || 0) + ile;   // darmowe surowce ze zdolności
    const rec = mocTypu(stan.narody[n], 'recykling'), RR = Z.ZASADY.zloza.recykling;
    if (rec) for (const [s, ile] of Object.entries(RR.sur)) w[s] = zaokr((w[s] || 0) + ile * rec * (Z.mocarstwo(stan, n) && Z.stopienZloza(stan, n, s) === 0 ? RR.ubogie : 1), 100);
    for (const k of stan.kopZag || []) if (k.od === n && Z.kopalniaZagDziala(stan, k)) w[k.s] = zaokr((w[k.s] || 0) + Z.wydobycieZag(k), 100);   // kopalnie za granicą
    if (Z.mocarstwo(stan, n)) for (const [s, ile] of Object.entries(Z.zlozaNarodu(stan, n))) w[s] = (w[s] || 0) + ile * Z.ZASADY.kontrakty.zdobyte;   // zdobyte złoża eksportowe
    const pz = (stan.narody[n].perki || {}).zloto; if (pz > 0) w.zloto = zaokr((w.zloto || 0) + 2 * pz, 100);   // „Gorączka złota”: własne złoto co turę
    for (const f of Z.haki.wydobycie) f(stan, n, w);   // placówki z ekspansji (js/ekspansja.js)
    const plony = Z.plony(stan, n);
    if (plony > 0) w.zywnosc = zaokr((w.zywnosc || 0) + plony, 100);
    if (!bezTowarow) for (const [s, ile] of Object.entries(Z.przerob(stan, n, w).na)) w[s] = zaokr((w[s] || 0) + ile, 100);   // stal z huty, paliwo z rafinerii
    return w;
  };
  // Zużycie na turę (jednostki, mogą być ułamkowe – magazyn oddaje pełne jednostki, reszta czeka w N.resz):
  // obywatele (paliwa według ludności, minus elektrownie; uran dla elektrowni atomowych) + wojsko
  const zaokr2 = x => Math.round(x * 100) / 100;
  Z.zuzycie = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY, A = R.atom, lud = Z.miasta(stan, n).reduce((x, m) => x + (m.okr ? 0 : m.lud), 0) / 1000;   // okrążone miasta żyją z własnych zapasów
    const cyw = {};
    for (const [s, q] of Object.entries(R.zuzycieObywateli)) cyw[s] = q * lud;
    const osz = oszczednosci(N);
    if (osz) for (const [s, q] of Object.entries(osz)) cyw[s] = Math.max(0, (cyw[s] || 0) - q);
    const atom = Z.mocAtomu(N), ma = Z.uranAtomu(N);
    if (ma) cyw.uran = ma;   // elektrownia atomowa pali uran (bez uranu stoi)
    if (N.go) cyw.zywnosc = R.finanse.rola.zuzycie * lud;   // mniejsze kraje żywią się same
    const wojna = Z.wrogowie(stan, n).length ? R.zuzycieWojna : 1;
    const woj = {};
    for (const [k, co] of Object.entries(R.zuzycieWojska)) for (const [s, q] of Object.entries(co)) woj[s] = (woj[s] || 0) + Math.ceil(q * Math.max(0, N.d[k])) * wojna;
    // sprzęt pali ropę (czołgi, samoloty, okręty), piechota też; elektrownie atomowe zmniejszają zużycie ropy przez wojsko
    let ropa = Z.zolnierze(N) * R.ropaPiechoty;
    for (const [typ, ile] of Object.entries(N.sprzet || {})) ropa += ile * ((Z.SPRZET[typ] || {}).ropa || 0) * R.ropaSprzetu;
    ropa *= 1 - Math.min(A.ropaMax, A.ropa * atom);
    if (ropa > 0) { const s = wojna > 1 ? 'paliwo' : 'ropa'; woj[s] = (woj[s] || 0) + ropa * wojna; }   // na wojnie wojsko pali paliwo, w pokoju zwykłą ropę
    // zdolność „Biopaliwa” i polityka ludnościowa zmieniają zużycie
    for (const [s, q] of Object.entries(Z.zd(stan, n).zuzycie || {})) for (const x of [cyw, woj]) { if (x[s]) x[s] *= q; if (s === 'ropa' && x.paliwo) x.paliwo *= q; }
    const pol = Z.POLITYKI[N.pol && N.pol.typ], oszcz = perk(N, 'zuzycie');
    if (oszcz) for (const s of ['wegiel', 'gaz', 'ropa']) if (cyw[s]) cyw[s] *= 1 + oszcz;
    if (pol && pol.zuzycie) for (const s of ['wegiel', 'gaz', 'ropa']) if (cyw[s]) cyw[s] *= 1 + pol.zuzycie;
    const razem = {}, prz = Z.przerob(stan, n).z;   // prz = surowce dla huty i rafinerii przy pełnej pracy
    for (const x of [cyw, woj, prz]) for (const s of Object.keys(x)) { x[s] = zaokr2(x[s]); if (!(x[s] > 0)) delete x[s]; else razem[s] = zaokr2((razem[s] || 0) + x[s]); }
    return { cyw, woj, prz, razem };
  };
  // Pobiera z magazynu ułamkową ilość surowca: pełne jednostki od razu, ułamek czeka w N.resz, aż uzbiera się jednostka.
  // Zwraca, jaką część potrzeby pokryto (1 = całość); przy braku magazyn oddaje wszystko, co ma, a zaległość przepada.
  function pobierz(N, s, q) {
    if (!(q > 0)) return 1;
    N.resz = N.resz || {};
    const dlug = Math.round(((N.resz[s] || 0) + q) * 1000) / 1000, cale = Math.floor(dlug + 1e-9);
    if ((N.sur[s] || 0) >= cale) { N.sur[s] -= cale; N.resz[s] = Math.round((dlug - cale) * 1000) / 1000; return 1; }
    const cz = (N.sur[s] || 0) / dlug;
    N.sur[s] = 0; N.resz[s] = 0;
    return cz;
  }
  Z.pobierz = pobierz;
  // premia przetwórstwa: co najmniej połowa zużywanych surowców (w jednostkach) przychodzi z kontraktów
  Z.przetworstwo = function (stan, n) {
    const z = Object.fromEntries(Object.entries(Z.zuzycie(stan, n).razem).filter(x => !Z.SUROWCE[x[0]].towar)), suma = Object.values(z).reduce((a, b) => a + b, 0);
    if (!(suma > 0)) return false;
    const k = Object.keys(z).reduce((a, s) => a + Math.min(z[s], Z.zKontraktow(stan, n, s)), 0);
    return k / suma >= Z.ZASADY.zloza.przetworstwo.prog - 1e-9;
  };
  Z.blokadySurowcow = function (stan, n) {
    const s = new Set();
    if (kryzysU(stan, n) && stan.kryzys.typ === 'zator') Z.CIESNINY[stan.kryzys.c].sur.forEach(x => s.add(x));   // zator dotyka wszystkich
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
  // punkty potęgi za budynki: duży pół, mały ćwierć (PKB z firm liczy się osobno – przez poziom gospodarki)
  Z.punktyBudynkow = (stan, n) => Object.keys(Z.BUDYNKI).reduce((s, typ) => s + Z.liczbaBudynkow(stan, n, typ) * (Z.BUDYNKI[typ].maly ? 0.25 : 0.5), 0);

  // Potęga – główny wynik państwa (ranking i warunek zwycięstwa)
  Z.potega = function (stan, n) {
    const N = stan.narody[n], d = N.d;
    let p = 0;
    for (const k in Z.DZIALY) p += Z.DZIALY[k].minus ? -d[k] : d[k];
    // sprzęt: lotnictwo i marynarka – 1 punkt za każde 50 pkt siły (najwyżej 10)
    p += Math.min(10, Math.floor(2 * (mocKat(N, 'lotnictwo') + mocKat(N, 'flota')) / Z.ZASADY.zbrojenia.norma));
    return Math.round(p + 10 * Z.ziemie(stan, n) + Math.min(Z.ZASADY.potegaBudynkiMax, Z.punktyBudynkow(stan, n)) + 2 * Z.umowyNarodu(stan, n).length + Z.ZASADY.satelita.potega * Z.satelityNarodu(stan, n).length);
  };

  // Siła wojska (bez dywizji – liczą się statystyki)
  // Trzy rodzaje wojsk: lądowe (piechota + sprzęt lądowy), lotnictwo, marynarka. Siła rodzaju = suma „mocy” sprzętu
  // (1 = tysiąc żołnierzy) / ZASADY.zbrojenia.norma × „mocny/słaby przeciw” (gdy znany wróg) × technologia, poparcie,
  // zaopatrzenie, mobilizacja, manewry. 250 tys. żołnierzy bez sprzętu = 100 pkt siły.
  Z.WOJSKA = ['wojsko', 'lotnictwo', 'flota'];
  Z.zolnierze = N => Math.max(0, Z.wartoscDzialu('wojsko', N.d.wojsko + ((N.ul || {}).wojsko || 0)));   // tysiące żołnierzy
  Z.ileSprzetu = (N, typ) => (Z.SPRZET[typ] && Z.SPRZET[typ].piechota ? Math.floor(Z.zolnierze(N)) : (N.sprzet || {})[typ] || 0);
  // moc rodzaju wojsk bez mnożników (do potęgi i rankingów)
  function mocKat(N, k) {
    let m = k === 'wojsko' ? Z.zolnierze(N) : 0;
    for (const [typ, ile] of Object.entries(N.sprzet || {})) { const S = Z.SPRZET[typ]; if (S && S.kat === k) m += ile * S.moc; }
    return m;
  }
  Z.mocRodzaju = (stan, n, k) => mocKat(stan.narody[n], k);
  // skład sił: moc w każdej grupie z tabeli KONTRY (do liczenia, kto ma przewagę nad kim)
  function sklad(N, wagi) {
    const g = { piechota: Z.zolnierze(N) * (wagi ? wagi.wojsko || 0 : 1) };
    let razem = g.piechota;
    for (const [typ, ile] of Object.entries(N.sprzet || {})) {
      const S = Z.SPRZET[typ];
      if (!S || !ile) continue;
      const m = ile * S.moc * (wagi ? wagi[S.kat] || 0 : 1);
      g[S.grupa] = (g[S.grupa] || 0) + m; razem += m;
    }
    return { g, razem };
  }
  // mnożnik „mocny/słaby przeciw” dla grupy sprzętu wobec składu sił wroga
  function kontra(grupa, wrogSklad, niewidzialny) {
    const K = Z.KONTRY[grupa], R = Z.ZASADY.zbrojenia;
    if (!K || !wrogSklad || !(wrogSklad.razem > 0)) return 1;
    const udzial = lista => lista.reduce((a, x) => a + (wrogSklad.g[x] || 0), 0) / wrogSklad.razem;
    const slabe = niewidzialny ? K.slaby.filter(x => x !== 'opl') : K.slaby;   // F-35, B-2: obrona przeciwlotnicza słabo je trafia
    return ogr(1 + R.kontry * (udzial(K.mocny) - udzial(slabe)), R.kontryMin, R.kontryMax);
  }
  // panowanie w powietrzu: twoje myśliwce mocniejsze niż myśliwce wroga
  const mysliwce = N => Object.entries(N.sprzet || {}).reduce((a, [typ, ile]) => a + (Z.SPRZET[typ] && Z.SPRZET[typ].grupa === 'mysliwiec' ? ile * Z.SPRZET[typ].moc : 0), 0);
  Z.panowanieWPowietrzu = (stan, n, wrog) => mysliwce(stan.narody[n]) > (wrog ? mysliwce(stan.narody[wrog]) : 0);
  // siła jednego rodzaju wojsk (k); wrog = przeciw komu (z tabelą kontr), front = waga rodzajów u wroga
  Z.silaRodzaju = function (stan, n, k, wrog, front) {
    const N = stan.narody[n], R = Z.ZASADY, Rz = R.zbrojenia, d = poziomy(N);
    const W = wrog && stan.narody[wrog] ? sklad(stan.narody[wrog], front ? R.front[front] : null) : null;
    const sp = N.sprzet || {};
    let m = 0;
    if (k === 'wojsko') {
      const bwp = Math.min(Rz.bwpMax, Rz.bwp * ((sp.bradley || 0)));   // bojowe wozy piechoty wzmacniają piechotę
      m += Z.zolnierze(N) * kontra('piechota', W) * (1 + bwp);
    }
    const panowanie = k === 'lotnictwo' && Object.keys(sp).some(t => Z.SPRZET[t] && Z.SPRZET[t].przewaga) ? Z.panowanieWPowietrzu(stan, n, wrog) : true;
    for (const [typ, ile] of Object.entries(sp)) {
      const S = Z.SPRZET[typ];
      if (!S || S.kat !== k || !ile) continue;
      m += ile * S.moc * kontra(S.grupa, W, S.niewidzialny) * (S.przewaga && !panowanie ? Rz.bezPrzewagi : 1);
    }
    if (k === 'lotnictwo') m *= 1 + Math.min(Rz.awacsMax, Rz.awacs * (sp.e3 || 0));
    m *= 1 + perk(N, 'sila_' + k) + (k === 'flota' ? zdN(N).flota || 0 : 0);   // technologie (js/nauka.js) i zdolność państwa
    let zaop = N.zaop ? 1 : R.wojna.niezaopatrzone;
    if (k === 'wojsko') {
      const log = Math.min(Rz.logistykaMax, Rz.logistyka * ((sp.hemtt || 0) + 10 * (sp.c130 || 0)));
      m *= 1 + log;
      if (!N.zaop) zaop = Math.min(1, zaop + 2 * log);   // ciężarówki i samoloty transportowe łagodzą brak zaopatrzenia
    }
    return m / Rz.norma * Math.max(0.4, 1 + Rz.technologia * Z.techWojska(N)) * (1 + 0.02 * d.stabilnosc)
      * zaop * (N.mob === stan.runda ? Z.premiaMobilizacji(N) : 1) * (1 + Z.premiaManewrow(stan, n) + (N.manewry >= stan.runda ? Z.ZASADY.specjalne18.manewry : 0));
  };
  // zasięg lotnictwa na froncie morskim: bez lotniskowców i tankowców samoloty dolatują tylko częściowo
  Z.zasiegLotnictwa = function (stan, n) {
    const Rz = Z.ZASADY.zbrojenia, sp = stan.narody[n].sprzet || {};
    return Math.min(1, Rz.zasiegMorze + Rz.zasiegLotniskowiec * (sp.ford || 0) + Rz.zasiegTankowiec * (sp.kc46 || 0));
  };
  // front: 'lad' (jest granica lądowa), 'morze' (tylko przez morze) albo nic = ogólna siła państwa (ranking, odstraszanie)
  Z.silaWojska = function (stan, n, front, wrog) {
    const wagi = Z.ZASADY.front[front || 'ogolna'];
    return Z.WOJSKA.reduce((s, k) => s + (wagi[k] || 0) * Z.silaRodzaju(stan, n, k, wrog, front) * (k === 'lotnictwo' && front === 'morze' ? Z.zasiegLotnictwa(stan, n) : 1), 0)
      * (1 + Z.ZASADY.koncesje.bazy * Z.bazy(stan, n)) * (1 + perk(stan.narody[n], 'sila')) * (Z.mnoznikSily ? Z.mnoznikSily(stan, n) : 1);   // bazy z koncesji wojskowych; ustawy, budżet, minister obrony
  };
  Z.frontLadowy = function (stan, a, b) {
    for (const t of Z.terytoriaNarodu(stan, a)) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, t))) if (typ === 'l' && stan.t[x].w === b) return true;
    return !!stan.bazyL && Z.frontZBazy(stan, a, b);   // baza wojskowa w kraju obok wroga (js/wojna.js)
  };
  Z.rodzajFrontu = (stan, a, b) => (Z.frontLadowy(stan, a, b) ? 'lad' : 'morze');
  // Siła na jednym froncie: własna (dzielona między wojny) + sojusznicy walczący z tym samym wrogiem
  Z.silaNaFroncie = function (stan, n, wrog) {
    const front = Z.rodzajFrontu(stan, n, wrog);
    const wlasna = x => Z.silaWojska(stan, x, front, wrog) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length)) * (Z.mnoznikFrontu ? Z.mnoznikFrontu(stan, x, wrog) : 1);   // generałowie, zaopatrzenie, bazy (js/wojna.js)
    let s = wlasna(n) * (Z.zd(stan, n).gory && Z.krajGorski(stan, wrog) ? 1 + Z.zd(stan, n).gory : 1);
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += wlasna(x) * Z.ZASADY.wojna.sojusznik;
    // sojusznicy, którzy pomagają napadniętemu bez wypowiadania wojny
    for (const x of Z.pomocnicy(stan, n, wrog)) s += Z.silaWojska(stan, x, front, wrog) / Math.sqrt(1 + Z.wrogowie(stan, x).length) * Z.ZASADY.pomocSojusznika.sila;
    return s;
  };
  // ---- Zasięg i transport morski ---------------------------------------------------------------
  // gdzie leży cel: 'lad' = wspólna granica lądowa, 'morze' = sąsiad przez morze, 'daleko' = brak sąsiedztwa
  Z.zasieg = (stan, a, b) => (Z.frontLadowy(stan, a, b) ? 'lad' : Z.styk(stan, a, b) ? 'morze' : 'daleko');
  // czy państwo ma wybrzeże (miasto nad morzem albo terytorium z brzegiem morza)
  Z.maMorze = function (stan, n) {
    if ((stan.miasta || []).some(m => m.kto === n && m.morze)) return true;
    const K = (global.MIASTA_TERYTORIA || {})[Z.daneScen(stan)] || {};
    return Z.terytoriaNarodu(stan, n).some(t => K[t] && K[t].w && K[t].w.length > 0);
  };
  // Czego (oprócz zwykłego sprzętu) wymaga działanie A przeciw państwu cel ze względu na odległość:
  // { gdzie, blad (niewykonalne w ogóle), wym: [{ typy, ile }] }
  Z.zasiegOperacji = function (stan, n, cel, A) {
    const w = { gdzie: null, blad: null, wym: [] };
    if (!cel || !stan.narody[cel] || !A) return w;
    const R = Z.ZASADY.transport, g = w.gdzie = Z.zasieg(stan, n, cel), C = stan.narody[cel];
    if (A.lad && g !== 'lad') w.blad = `${A.nazwa}: potrzebna granica lądowa z celem – ${C.nazwa} jest poza zasięgiem.`;
    else if (A.wybrzeze && !Z.maMorze(stan, cel)) w.blad = `${A.nazwa}: ${C.nazwa} nie ma wybrzeża.`;
    if (w.blad || g === 'lad') return w;
    if (A.transport) {
      const okrety = Math.max(1, Math.ceil(A.wym.ile / R.pojazdy)) * (g === 'daleko' ? R.daleko : 1);
      w.wym.push({ typy: ['america'], ile: okrety });
      if (g === 'daleko') w.wym.push({ typy: ['burke', 'constellation'], ile: okrety * R.eskorta });
    }
    for (const x of (A.morze || []).concat(g === 'daleko' ? A.daleko || [] : [])) w.wym.push(x);
    return w;
  };
  // komunikat, dlaczego cel jest poza zasięgiem (null = w zasięgu)
  Z.bladZasiegu = function (stan, n, cel, A) {
    const z = Z.zasiegOperacji(stan, n, cel, A);
    if (z.blad) return z.blad;
    for (const x of z.wym) if (Z.brakSprzetu(stan, n, x)) return `${A.nazwa}: ${stan.narody[cel].nazwa} leży ${z.gdzie === 'daleko' ? 'daleko' : 'za morzem'} – potrzeba ${x.ile} szt. (${x.typy.map(t => Z.nazwaSprzetu(stan, t)).join(' / ')}), masz ${Z.maSprzetu(stan, n, x)}.`;
    return null;
  };
  // jaka część wojsk może iść naprzód na froncie: lądem całość, przez morze – według liczby okrętów desantowych (własnych i walczących sojuszników)
  Z.przerzut = function (stan, n, wrog) {
    const g = Z.zasieg(stan, n, wrog);
    if (g === 'lad') return 1;
    let ile = Z.ileSprzetu(stan.narody[n], 'america');
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) { if (Z.frontLadowy(stan, x, wrog)) return 1; ile += Z.ileSprzetu(stan.narody[x], 'america'); }
    return Math.min(1, ile / Z.ZASADY.transport.front[g]);
  };
  // jeden rodzaj wojsk (lotnictwo, flota) na froncie – z sojusznikami walczącymi z tym samym wrogiem, tak jak cała siła na froncie
  Z.silaRodzajuNaFroncie = function (stan, n, wrog, k) {
    const front = Z.rodzajFrontu(stan, n, wrog);
    const wlasna = x => Z.silaRodzaju(stan, x, k, wrog, front) * (k === 'lotnictwo' && front === 'morze' ? Z.zasiegLotnictwa(stan, x) : 1) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length));
    let s = wlasna(n);
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += wlasna(x) * Z.ZASADY.wojna.sojusznik;
    return s;
  };
  // ile z siły na froncie dają sojusznicy (do pokazania w oknie wojny)
  // pomocnicy: sojusznicy z traktatu państwa n napadniętego przez wroga, którzy nie walczą (nie graniczą z agresorem) – naraz najwyżej
  // ZASADY.pomocSojusznika.max najsilniejszych; satelity i patroni nie pomagają w ten sposób (tylko kontyngentem na prośbę)
  Z.napadniety = (stan, n, wrog) => (stan.wojny || []).some(w => w.a === wrog && w.b === n && !w.dolaczyl);
  Z.pomocnicy = function (stan, n, wrog) {
    if (!Z.napadniety(stan, n, wrog)) return [];
    return Z.sojusznicyTraktatowi(stan, n).filter(x => x !== wrog && stan.narody[x].zyje && !Z.wWojnie(stan, x, wrog) && !Z.wSojuszu(stan, x, wrog) && !Z.zalezne(stan, x, wrog))
      .sort((a, b) => poziomy(stan.narody[b]).wojsko - poziomy(stan.narody[a]).wojsko || (a < b ? -1 : 1)).slice(0, Z.ZASADY.pomocSojusznika.max);
  };
  Z.silaSojusznikowNaFroncie = function (stan, n, wrog) {
    const front = Z.rodzajFrontu(stan, n, wrog);
    let s = 0;
    for (const x of Z.wrogowie(stan, wrog)) if (x !== n && Z.wSojuszu(stan, x, n)) s += Z.silaWojska(stan, x, front, wrog) / Math.sqrt(Math.max(1, Z.wrogowie(stan, x).length)) * Z.ZASADY.wojna.sojusznik;
    for (const x of Z.pomocnicy(stan, n, wrog)) s += Z.silaWojska(stan, x, front, wrog) / Math.sqrt(1 + Z.wrogowie(stan, x).length) * Z.ZASADY.pomocSojusznika.sila;
    return s;
  };
  // ---- Wojna pozycyjna: postawy ------------------------------------------
  Z.POSTAWY = {
    natarcie:  { nazwa: 'Natarcie', ikona: '⚔️', opis: 'siła +15% przy ruchu frontu na koniec tury, ale co turę tracisz 5 tys. żołnierzy' },
    rownowaga: { nazwa: 'Równowaga', ikona: '⚖️', opis: 'bez premii i bez strat' },
    obrona:    { nazwa: 'Obrona', ikona: '🧱', opis: 'siła +25% w obronie, ale na koniec tury front nie przesunie się na twoją korzyść (okopy i bunkry kupisz w sklepie: Zbrojenia)' }
  };
  const stronaWojny = (w, n) => (w.a === n ? 'a' : 'b');
  Z.postawa = (stan, n, x) => { const w = Z.wojna(stan, n, x); return (w && w['p' + stronaWojny(w, n)]) || 'rownowaga'; };
  Z.postawaZmieniona = (stan, n, x) => { const w = Z.wojna(stan, n, x); return !!w && w['z' + stronaWojny(w, n)] === stan.runda; };

  // ---- Geometria: położenie punktu względem linii frontu --------------------------------
  // Linia frontu przesuwa się przez sporne terytorium t od strony terytorium z (tak samo rysuje ją mapa):
  // ułamek 0 = granica od strony napastnika, 1 = drugi koniec terytorium. Kształty: scenariusze/ksztalty.js.
  const ksztalt = (stan, t) => ((global.KSZTALTY || {})[Z.daneScen(stan)] || {})[t] || null;
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + ogr(lat, -85, 85) * Math.PI / 360)) * 180 / Math.PI;
  const pamiecRzutow = {};
  function osFrontu(stan, z, t) {
    const kl = stan.scenariusz + '|' + z + '|' + t;
    if (pamiecRzutow[kl]) return pamiecRzutow[kl];
    const sc = Z.scen(stan), A = sc.terytoria[z] && sc.terytoria[z].s, B = sc.terytoria[t] && sc.terytoria[t].s, K = ksztalt(stan, t);
    if (!A || !B || !K) return (pamiecRzutow[kl] = null);
    let nx = B[1] - A[1], ny = merc(B[0]) - merc(A[0]);
    const dl = Math.hypot(nx, ny);
    if (!(dl > 0)) return (pamiecRzutow[kl] = null);
    nx /= dl; ny /= dl;
    let min = Infinity, max = -Infinity;
    for (const q of K.h) { const v = q[1] * nx + merc(q[0]) * ny; if (v < min) min = v; if (v > max) max = v; }
    return (pamiecRzutow[kl] = max > min ? { nx, ny, min, max } : null);
  }
  // ---- Kształt fortyfikacji (wersja 18): linia p → p2 albo koło o środku p i promieniu r ----
  Z.ksztaltUmocnienia = typ => (Z.ZASADY.umocnienia.kola[typ] ? 'kolo' : 'linia');
  // punkty, w których sprawdza się front: 5 wzdłuż linii albo środek i 4 punkty na obwodzie koła
  Z.punktyUmocnienia = function (o) {
    if (o.p2) return [0, 0.25, 0.5, 0.75, 1].map(f => [o.p[0] + (o.p2[0] - o.p[0]) * f, o.p[1] + (o.p2[1] - o.p[1]) * f]);
    if (o.r) return [o.p, [o.p[0] + o.r, o.p[1]], [o.p[0] - o.r, o.p[1]], [o.p[0], o.p[1] + o.r], [o.p[0], o.p[1] - o.r]];
    return [o.p];
  };
  const naTerytorium = (o, t) => o.t === t || o.t2 === t;
  // udziały frontu (0–1) wszystkich punktów kształtu
  const ulamkiUmocnienia = (stan, z, t, o) => Z.punktyUmocnienia(o).map(p => Z.ulamekFrontu(stan, z, t, p));
  // czy fortyfikacja działa przy linii frontu u: obrońca – któryś punkt przed linią w zasięgu, okupant – któryś punkt za linią w zasięgu
  const dzialaPrzy = (stan, c, o, u, okupant) => ulamkiUmocnienia(stan, c.z, c.cel, o).some(q => (okupant ? q <= u && u - q <= Z.ZASADY.umocnienia.zasieg : q >= u && q - u <= Z.ZASADY.umocnienia.zasieg));
  Z.ulamekFrontu = function (stan, z, t, p) {
    const o = osFrontu(stan, z, t);
    return o && p ? ogr((p[1] * o.nx + merc(p[0]) * o.ny - o.min) / (o.max - o.min), 0, 1) : 0.5;
  };
  // Front wojny n z x: sporne terytorium, skąd idzie natarcie, kto naciera i jaka część jest zajęta (null = brak styku)
  function frontWojny(stan, w) {
    if (!w || !w.postep) return null;
    const zw = w.postep > 0 ? w.a : w.b, prz = zw === w.a ? w.b : w.a, c = Z.celFrontu(stan, zw, prz);
    return c ? { zw, prz, t: c.cel, z: c.z, u: Math.min(1, Math.abs(w.postep) / 100) } : null;
  }
  // Premia z fortyfikacji dla n na froncie z x: obrońca – fortyfikacje przed linią frontu (najwyżej „zasieg” od niej),
  // nacierający – fortyfikacje postawione na zajętej części ziemi wroga, tuż za linią frontu (bronią jej przed kontratakiem)
  Z.bonusUmocnien = function (stan, n, x) {
    const w = Z.wojna(stan, n, x), R = Z.ZASADY.umocnienia;
    if (!w || !(stan.umocnienia || []).length) return 0;
    const f = frontWojny(stan, w), c = f ? { cel: f.t, z: f.z } : Z.celFrontu(stan, x, n);
    if (!c) return 0;
    const okupant = !!f && f.zw === n, u = f ? f.u : 0;
    let s = 0;
    for (const o of stan.umocnienia) {
      if (o.kto !== n || !naTerytorium(o, c.cel) || o.za > 0) continue;
      if (dzialaPrzy(stan, c, o, u, okupant)) s += Z.UMOCNIENIA[o.typ].obrona;
    }
    return Math.min(R.max, s);
  };
  // fortyfikacje państwa n działające teraz na froncie z x (do okna wojny i ostrzału artyleryjskiego)
  Z.umocnieniaNaFroncie = function (stan, n, x) {
    const w = Z.wojna(stan, n, x), R = Z.ZASADY.umocnienia;
    if (!w) return [];
    const f = frontWojny(stan, w), c = f ? { cel: f.t, z: f.z } : Z.celFrontu(stan, x, n);
    if (!c) return [];
    const okupant = !!f && f.zw === n, u = f ? f.u : 0;
    return (stan.umocnienia || []).filter(o => {
      if (o.kto !== n || !naTerytorium(o, c.cel) || o.za > 0) return false;
      return dzialaPrzy(stan, c, o, u, okupant);
    });
  };
  // Czy n może postawić fortyfikację w punkcie p terytorium t: na własnej ziemi (poza częścią zajętą przez wroga)
  // albo na zajętej już przez siebie części spornego terytorium
  Z.mozeUmocnic = function (stan, n, t, p) {
    if (!stan.t[t]) return false;
    const fronty = stan.wojny.map(w => frontWojny(stan, w)).filter(f => f && f.t === t);
    if (stan.t[t].w === n) return !fronty.some(f => f.prz === n && Z.ulamekFrontu(stan, f.z, t, p) < f.u);
    return fronty.some(f => f.zw === n && Z.ulamekFrontu(stan, f.z, t, p) < f.u);
  };
  // Dobre miejsce na fortyfikację n na froncie z x: punkt w zasięgu linii frontu (obrońca – przed nią, okupant – tuż za nią)
  Z.miejsceUmocnienia = function (stan, n, x) {
    const w = Z.wojna(stan, n, x), R = Z.ZASADY.umocnienia;
    const f = w ? frontWojny(stan, w) : null, c = f ? { cel: f.t, z: f.z } : Z.celFrontu(stan, x, n);
    if (!c || !stan.t[c.cel]) return null;
    const okupant = !!f && f.zw === n, u = f ? f.u : 0, K = ksztalt(stan, c.cel), sr = Z.scen(stan).terytoria[c.cel].s;
    const pkt = (K && K.m && K.m.length ? K.m : [sr]).map(p => ({ p, q: Z.ulamekFrontu(stan, c.z, c.cel, p) }))
      .filter(o => (okupant ? o.q < u && u - o.q <= R.zasieg : o.q >= u && o.q - u <= R.zasieg) && Z.mozeUmocnic(stan, n, c.cel, o.p));
    if (!pkt.length) return null;
    // tam, gdzie fortyfikacji jest najmniej, możliwie blisko linii frontu
    const srodek = u2 => (u2.p2 ? [(u2.p[0] + u2.p2[0]) / 2, (u2.p[1] + u2.p2[1]) / 2] : u2.p);
    const zajete = o => stan.umocnienia.filter(u2 => u2.kto === n && naTerytorium(u2, c.cel) && Math.abs(srodek(u2)[0] - o.p[0]) + Math.abs(srodek(u2)[1] - o.p[1]) < 0.3).length;
    pkt.sort((a, b) => zajete(a) - zajete(b) || Math.abs(a.q - u) - Math.abs(b.q - u));
    // linia biegnie wzdłuż frontu (prostopadle do kierunku natarcia): kierunek do Z.liniaUmocnienia
    const os = osFrontu(stan, c.z, c.cel);
    return { t: c.cel, p: [Math.round(pkt[0].p[0] * 100) / 100, Math.round(pkt[0].p[1] * 100) / 100], kier: os ? [os.nx, -os.ny] : [0, 1] };
  };
  // koniec linii fortyfikacji o długości dl stopni z punktu p w kierunku kier ([szer., dł.] w przybliżeniu)
  Z.koniecLinii = function (p, kier, dl) {
    const k = Math.hypot(kier[0], kier[1]) || 1;
    return [Math.round((p[0] + kier[0] / k * dl) * 100) / 100, Math.round((p[1] + kier[1] / k * dl) * 100) / 100];
  };
  // Po każdym ruchu frontu: budynki za linią frontu pracują dla okupanta (wracają, gdy front się cofnie),
  // fortyfikacje, przez które przeszedł front, przepadają. Po pokoju wszystko wraca do prawowitych właścicieli.
  function przeliczFronty(stan) {
    const fronty = stan.wojny.map(w => frontWojny(stan, w)).filter(Boolean), ruszone = new Set();
    const przenies = (od, dla, o, wl) => {
      const A = stan.narody[od], B = stan.narody[dla];
      ruszone.add(od); ruszone.add(dla);
      A.obiekty.splice(A.obiekty.indexOf(o), 1); zdejmijBudynek(A, o.typ, o.s);
      const K = kopalnie(B, o.typ);
      if (K) K[o.s] = (K[o.s] || 0) + 1; else B.bud[o.typ] = (B.bud[o.typ] || 0) + 1;
      if (wl) o.wl = wl; else delete o.wl;
      B.obiekty.push(o);
    };
    const zajeteTeraz = new Set();
    // miasta: za linią frontu = okrążone (bronią się dalej); zdobyte wracają, gdy front się cofnie albo zawarto pokój
    const zaLinia = (f, p) => f.u >= 0.99 || Z.ulamekFrontu(stan, f.z, f.t, p) < f.u;
    for (const m of stan.miasta || []) {
      if (m.za > 0) continue;
      if (m.wl) {
        const f = fronty.find(x => x.t === m.t && x.zw === m.kto && x.prz === m.wl);
        if (stan.t[m.t].w === m.kto) delete m.wl;   // całe terytorium już w rękach zdobywcy
        else if (!f || !zaLinia(f, m.p)) {
          const W = stan.narody[m.wl], stary = m.kto;
          m.kto = W && W.zyje && stan.t[m.t].w === m.wl ? m.wl : stan.t[m.t].w; delete m.wl;
          ruszone.add(stary); ruszone.add(m.kto);
          wpis(stan, `🏙️ ${m.n} wraca do: ${stan.narody[m.kto].nazwa}.`, 'wojna', [stary, m.kto]);
        }
        continue;
      }
      const f = fronty.find(x => x.t === m.t && x.prz === m.kto && stan.narody[x.zw].zyje && zaLinia(x, m.p));
      if (f && !m.okr) okrazenie(stan, m, f.zw);
      else if (!f && m.okr) koniecOkrazenia(stan, m);
      else if (f && m.okr.zw !== f.zw) m.okr.zw = f.zw;
    }
    const miastoBudynku = o => (o.m && !o.poza ? Z.miasto(stan, o.m) : null);
    for (const f of fronty) {
      const P = stan.narody[f.prz], ZW = stan.narody[f.zw];
      if (!P.zyje || !ZW.zyje || stan.t[f.t].w !== f.prz) continue;
      for (const o of P.obiekty.slice()) {
        if (o.t !== f.t) continue;
        const m = miastoBudynku(o);
        if (m && m.kto === f.prz) continue;   // miasto się broni – budynki w nim pracują dla obrońcy
        if (!(m && m.kto === f.zw) && Z.ulamekFrontu(stan, f.z, f.t, o.p) >= f.u) continue;
        przenies(f.prz, f.zw, o, f.prz);
        if (ZW.gracz === 'czlowiek' || P.gracz === 'czlowiek') wpis(stan, `🏭 ${ZW.nazwa} zajmuje: ${Z.BUDYNKI[o.typ].nazwa} (${Z.nazwaT(stan, f.t)}) – budynek pracuje teraz dla okupanta.`, 'wojna', [f.zw, f.prz]);
      }
      for (const o of ZW.obiekty) if (o.wl === f.prz && o.t === f.t) { const m = miastoBudynku(o); if (m ? m.kto === f.zw : Z.ulamekFrontu(stan, f.z, f.t, o.p) < f.u) zajeteTeraz.add(o); }
      // fortyfikacje, które zostały za linią frontu (obrońcy) albo przed nią (okupanta, po kontrataku)
      stan.umocnienia = stan.umocnienia.filter(o => {
        if (!naTerytorium(o, f.t)) return true;
        const qs = ulamkiUmocnienia(stan, f.z, f.t, o);   // przepada dopiero, gdy front minie cały kształt
        if (o.kto === f.prz && Math.max(...qs) < f.u) return false;
        if (o.kto !== f.prz && o.kto !== stan.t[f.t].w && Math.min(...qs) > f.u) return false;
        return true;
      });
    }
    // budynki zajęte wcześniej, a teraz przed linią frontu (front się cofnął albo przyszedł pokój) wracają do właściciela
    for (const [n, N] of Object.entries(stan.narody)) for (const o of N.obiekty.slice()) {
      if (!o.wl || zajeteTeraz.has(o)) continue;
      const W = stan.narody[o.wl];
      if (stan.t[o.t].w === n) delete o.wl;   // terytorium już całe w rękach okupanta
      else if (W && W.zyje && stan.t[o.t].w === o.wl) przenies(n, o.wl, o, null);
      else { N.obiekty.splice(N.obiekty.indexOf(o), 1); zdejmijBudynek(N, o.typ, o.s); }
    }
    // fortyfikacje na cudzej ziemi bez trwającego natarcia (pokój, front wrócił do zera) przepadają
    stan.umocnienia = stan.umocnienia.filter(o => stan.t[o.t].w === o.kto || (o.t2 && stan.t[o.t2] && stan.t[o.t2].w === o.kto) || fronty.some(f => f.zw === o.kto && naTerytorium(o, f.t)));
    for (const x of dopasujMiejsca(stan)) ruszone.add(x);
    for (const x of ruszone) synchronizuj(stan, x);   // PKB, afery i siatki idą razem z budynkami
  }
  // Miasto, które po wojnie ma więcej budynków niż miejsc (zdobyte budynki + rozpoczęte budowy): nadmiar – najpierw budowy – przechodzi
  // do innego miasta właściciela z wolnym miejscem; gdy takiego nie ma, budynek zostaje samodzielny (bez miasta).
  function dopasujMiejsca(stan) {
    const ruszone = new Set(), ile = {};   // ile = zajęte miejsca w miastach (policzone raz – większość miast jest w porządku)
    for (const N of Object.values(stan.narody)) for (const l of [N.obiekty, N.budowy, N.czeka]) for (const o of l || []) if (o.m && !o.poza) ile[o.m] = (ile[o.m] || 0) + 1;
    for (const m of stan.miasta || []) {
      const N = stan.narody[m.kto];
      if (!N || m.za > 0 || m.wl || (ile[m.id] || 0) <= Z.miejscaMiasta(stan, m)) continue;
      for (let z = Z.zatrudnienie(stan, m), i = 0; z.zajete > z.miejsca && i < 40; z = Z.zatrudnienie(stan, m), i++) {
        const swoje = l => l.filter(o => o.m === m.id && !o.poza && !o.wl), lista = swoje(N.budowy).length ? swoje(N.budowy) : swoje(N.czeka).length ? swoje(N.czeka) : swoje(N.obiekty);
        const o = lista[lista.length - 1];
        if (!o) break;
        delete o.m;
        const id = Z.najlepszeMiasto(stan, m.kto, o.typ, false, o.s), nm = id && id !== m.id ? Z.miasto(stan, id) : null;
        if (nm) { if (o.p) { o.p = Z.miejsceWMiescie(stan, nm); o.t = nm.t; } o.m = nm.id; }
        ruszone.add(m.kto);
      }
    }
    return ruszone;
  }
  Z.przeliczFronty = przeliczFronty;
  // wyczerpanie natarcia: im głębiej front wszedł na teren wroga, tym słabiej naciera strona, która go przesunęła
  Z.wyczerpanie = (stan, n, x) => 1 - Z.ZASADY.pozycyjna.wyczerpanie * Math.max(0, Math.min(100, Z.postep(stan, n, x))) / 100;
  // siła, z jaką n naciera na x (działania lądowe): siła na froncie × wyczerpanie × premia za postawę „natarcie”
  Z.silaNatarcia = (stan, n, x) => Z.silaNaFroncie(stan, n, x) * Z.wyczerpanie(stan, n, x) * (Z.postawa(stan, n, x) === 'natarcie' ? Z.ZASADY.pozycyjna.natarcie : 1) * (1 - (Z.karaPogody ? Z.karaPogody(stan, n, x, 'natarcie') : 0));
  // siła, z jaką n broni się przed działaniem x: siła na froncie × premia obrońcy × postawa „obrona” × fortyfikacje przy froncie
  Z.silaObrony = (stan, n, x) => Z.silaNaFroncie(stan, n, x) * Z.premiaObroncy(stan, n, x) * (Z.postawa(stan, n, x) === 'obrona' ? Z.ZASADY.pozycyjna.obrona : 1) * (1 + Z.bonusUmocnien(stan, n, x));
  // spodziewany ruch frontu na koniec tury z punktu widzenia n (bez losu)
  Z.prognozaFrontu = function (stan, n, x) {
    const w = Z.wojna(stan, n, x);
    if (!w) return 0;
    const r = ruchFrontu(stan, w, 1, 1);
    return Math.round(w.a === n ? r : -r);
  };
  // ruch na każdym z trzech kierunków (dodatni = na korzyść strony a; null = kierunek już przełamany)
  function ruchyFrontu(stan, w, la, lb) {
    const W = Z.ZASADY.wojna, P = Z.ZASADY.pozycyjna, mn = p => (p === 'natarcie' ? P.natarcie : p === 'obrona' ? P.obrona : 1);
    const pa = w.pa || 'rownowaga', pb = w.pb || 'rownowaga';
    const A = Z.silaNaFroncie(stan, w.a, w.b) * Z.wyczerpanie(stan, w.a, w.b) * mn(pa) * (1 + Z.bonusUmocnien(stan, w.a, w.b)) * la;
    const B = Z.silaNaFroncie(stan, w.b, w.a) * Z.premiaObroncy(stan, w.b, w.a) * Z.wyczerpanie(stan, w.b, w.a) * mn(pb) * (1 + Z.bonusUmocnien(stan, w.b, w.a)) * lb;
    if (!(A + B > 0)) return [0, 0, 0];
    const tempo = W.tempo * (1 - (Z.pogodaFrontu ? Z.pogodaFrontu(stan, w) : 0));
    const licz = (x, y) => {
      let ruch = (x / (x + y) - 0.5) * tempo;
      if ((ruch > 0 && pa === 'obrona') || (ruch < 0 && pb === 'obrona')) ruch = 0;   // kto się broni, ten nie idzie naprzód
      if (ruch) ruch *= ruch > 0 ? Z.przerzut(stan, w.a, w.b) : Z.przerzut(stan, w.b, w.a);   // przez morze – tylko z okrętami desantowymi
      return ruch;
    };
    const K = Z.mnoznikiKierunkow && Z.mnoznikiKierunkow(stan, w);   // podział wojsk na kierunki (js/wojna.js); bez niego cały front rusza się tak samo
    if (!K) { const r = licz(A, B); return [r, r, r]; }
    return K.map(k => (k ? licz(A * k[0], B * k[1]) : null));
  }
  // średni ruch całego frontu
  function ruchFrontu(stan, w, la, lb) { const r = ruchyFrontu(stan, w, la, lb).filter(x => x !== null); return r.length ? r.reduce((a, x) => a + x, 0) / r.length : 0; }
  // szturm lądowy (ofensywa, uderzenie pancerne, kontratak) – zapamiętany do okna wojny
  function szturm(stan, w, n) { w['s' + stronaWojny(w, n)] = stan.runda; }
  // odstraszanie: okręty z rakietami jądrowymi (pancerniki w 1936) – tyle razy silniej wyglądasz w oczach grożącego
  Z.odstraszanie = (stan, n) => 1 + Z.ZASADY.zbrojenia.odstraszanie * Math.min(Z.ZASADY.zbrojenia.odstraszanieMax, (stan.narody[n].sprzet || {}).columbia || 0);
  // Siła odstraszania: państwo + sojusznicy, którzy przystąpiliby do wojny
  Z.silaKoalicji = function (stan, n, bezKogo) {
    let s = Z.silaWojska(stan, n);
    for (const a of Z.sojusznicy(stan, n)) if (a !== bezKogo && !Z.wSojuszu(stan, a, bezKogo)) s += Z.silaWojska(stan, a) * Z.ZASADY.wojna.sojusznik;
    return s * Z.odstraszanie(stan, n);
  };

  Z.relacja = (stan, a, b) => stan.relacje[klucz(a, b)] || 0;
  Z.zmienRelacje = function (stan, a, b, o) {
    const k = klucz(a, b);
    if (o < 0 && Z.zalezne(stan, a, b) && !Z.wWojnie(stan, a, b)) return;   // rząd satelity jest przychylny patronowi: relacje nie spadają (niezadowolenie = opór, js/satelity.js)
    if (o < 0) for (const x of [a, b]) { const lag = stan.narody[x] && Z.zd(stan, x).relacje; if (lag) o *= lag; }   // stolica dyplomacji
    stan.relacje[k] = ogr((stan.relacje[k] || 0) + Math.round(o), -100, 100);
  };
  // Podbój świata: uraz państwa x do n. Sojusznicy (i patron z satelitami) się nie obrażają – tracą relacje tylko, gdy n szkodzi im samym.
  // Ofiara jest dyktaturą: demokracje złoszczą się o połowę mniej (ZASADY.dyktator).
  Z.urazPodboju = (stan, n, x, ile, ofiara) => { if (Z.wSojuszu(stan, n, x)) return; const q = ile * (ofiara && Z.ustroj && Z.ustroj(stan, ofiara) === 'dyktatura' && Z.ustroj(stan, x) === 'demokracja' ? Z.ZASADY.dyktator : 1), c = Math.floor(q); Z.zmienRelacje(stan, n, x, -(c + (q > c ? stan.runda % 2 : 0))); };   // połówka punktu: cały punkt co drugą turę
  // Do wojny z graczem dołączają najwyżej ZASADY.dolacza.ilu państwa naraz i tylko sąsiedzi albo zdecydowani wrogowie (nie liczy się wojna, którą zaczął sam gracz)
  Z.moznaDolaczyc = (stan, s, l) => { const L = stan.narody[l], D = Z.ZASADY.dolacza; if (!L || L.gracz !== 'czlowiek' || stan.misja || stan.narody[s].gracz === 'czlowiek') return true; return stan.wojny.filter(w => w.b === l && w.a !== s && !Z.patron(stan, w.a)).length < D.ilu && (Z.styk(stan, s, l) || Z.relacja(stan, s, l) <= D.wrog); };
  Z.wWojnie = (stan, a, b) => stan.wojny.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  Z.wojna = (stan, a, b) => stan.wojny.find(w => (w.a === a && w.b === b) || (w.a === b && w.b === a));
  // postęp wojny z punktu widzenia państwa n (−100…100; plus = n wygrywa)
  Z.postep = (stan, n, x) => { const w = Z.wojna(stan, n, x); return w ? (w.a === n ? w.postep : -w.postep) : 0; };
  Z.wojnaDozwolona = stan => stan.runda > Z.ZASADY.pokojStart;   // pokój na start (ZASADY.pokojStart)
  Z.wrogowie = (stan, n) => stan.wojny.filter(w => w.a === n || w.b === n).map(w => (w.a === n ? w.b : w.a));
  // Państwa satelickie: patron (p) i satelita (s) są wobec siebie jak sojusznicy – nie atakują się i bronią nawzajem
  Z.patron = (stan, n) => { const z = (stan.satelity || []).find(x => x.s === n); return z && stan.narody[z.p].zyje ? z.p : null; };
  Z.satelityNarodu = (stan, n) => (stan.satelity || []).filter(x => x.p === n && stan.narody[x.s].zyje).map(x => x.s);
  // wspólny satelita (wersja 18): państwo może mieć dwóch patronów – Z.patron zwraca pierwszego, Z.patroni wszystkich
  Z.patroni = (stan, n) => (stan.satelity || []).filter(x => x.s === n && stan.narody[x.p].zyje).map(x => x.p);
  Z.jestPatronem = (stan, p, s) => Z.patroni(stan, s).includes(p);
  Z.zalezne = (stan, a, b) => Z.jestPatronem(stan, b, a) || Z.jestPatronem(stan, a, b);
  // Kontyngent: wojska państwa satelickiego służące przez kilka tur w armii patrona
  Z.kontyngent = (stan, sat) => (stan.kontyngenty || []).find(k => k.od === sat && !k.uklad) || null;
  Z.kontyngentyNarodu = (stan, n) => (stan.kontyngenty || []).filter(k => k.dla === n);
  // co satelita może teraz wysłać: kroki piechoty (wojsko) i część każdego sprzętu (sprzet: typ → sztuki)
  Z.mozliwyKontyngent = function (stan, sat, R = Z.ZASADY.kontyngent) {
    const N = stan.narody[sat], w = {};
    const x = Math.round(Math.min(R.kroki, poziomy(N).wojsko - minPoziom('wojsko')) * 1000) / 1000;
    if (x > 0) w.wojsko = x;
    const sp = {};
    for (const [typ, ile] of Object.entries(N.sprzet || {})) { const q = Math.floor(ile * R.sprzet); if (q > 0) sp[typ] = q; }
    if (Object.keys(sp).length) w.sprzet = sp;
    return w;
  };
  Z.opisKontyngentu = (w, stan) => [w.wojsko > 0 ? Math.round(w.wojsko * Z.DZIALY.wojsko.jedn.krok) + Z.DZIALY.wojsko.jedn.po : '']
    .concat(Object.entries(w.sprzet || {}).map(([typ, q]) => `${q}× ${Z.nazwaSprzetu(stan, typ)}`)).filter(Boolean).join(', ');
  const dodajSprzet = (N, typ, ile) => { N.sprzet = N.sprzet || {}; N.sprzet[typ] = Math.max(0, (N.sprzet[typ] || 0) + ile); if (!N.sprzet[typ]) delete N.sprzet[typ]; };
  // wysyłka kontyngentu od → dla według zasad R (kroki, sprzet, tury); zwraca zapis kontyngentu albo null, gdy nie ma czego wysłać
  function wyslijKontyngent(stan, od, dla, R, dodatki) {
    const C = stan.narody[od], N = stan.narody[dla], dal = Z.mozliwyKontyngent(stan, od, R);
    if (!Object.keys(dal).length) return null;
    const wzial = {};
    if (dal.wojsko) { const przed = poziomy(N).wojsko; dodajUlamek(C, 'wojsko', -dal.wojsko); dodajUlamek(N, 'wojsko', dal.wojsko); wzial.wojsko = Math.round((poziomy(N).wojsko - przed) * 1000) / 1000; }
    if (dal.sprzet) { wzial.sprzet = {}; for (const [typ, q] of Object.entries(dal.sprzet)) { dodajSprzet(C, typ, -q); dodajSprzet(N, typ, q); wzial.sprzet[typ] = q; } }
    const k = Object.assign({ od, dla, do: stan.runda + R.tury, dal, wzial }, dodatki || {});
    stan.kontyngenty.push(k);
    return k;
  }
  function zwrocKontyngent(stan, k, powod) {
    const P = stan.narody[k.dla], S = stan.narody[k.od];
    stan.kontyngenty = stan.kontyngenty.filter(x => x !== k);
    if (P && P.zyje) { if (k.wzial.wojsko) dodajUlamek(P, 'wojsko', -k.wzial.wojsko); for (const [typ, q] of Object.entries(k.wzial.sprzet || {})) { const ma = P.sprzet[typ] || 0, wraca = Math.min(ma, q); dodajSprzet(P, typ, -wraca); k.wzial.sprzet[typ] = wraca; } }
    if (S && S.zyje) { if (k.dal.wojsko) dodajUlamek(S, 'wojsko', k.dal.wojsko); for (const [typ, q] of Object.entries((k.wzial || k.dal).sprzet || {})) dodajSprzet(S, typ, Math.min(q, (k.dal.sprzet || {})[typ] || 0)); }
    if (P && S && S.zyje) wpis(stan, `🪖 Kontyngent wraca do domu: ${S.nazwa} (${Z.opisKontyngentu(k.dal, stan)}) – ${powod}.`, 'dyplomacja', [k.dla, k.od]);
  }
  // odsyła kontyngenty, którym minął czas albo których państwo przestało być satelitą
  function porzadkujKontyngenty(stan) {
    for (const k of (stan.kontyngenty || []).slice()) {
      const S = stan.narody[k.od], P = stan.narody[k.dla];
      if (!S || !S.zyje || !P || !P.zyje) zwrocKontyngent(stan, k, 'państwo upadło');
      else if (k.wspolny) {   // wspólny atak: wojska służą, dopóki trwa wojna z celem i sojusz
        if (!Z.wWojnie(stan, k.dla, k.cel)) zwrocKontyngent(stan, k, 'wojna się skończyła');
        else if (!Z.wSojuszu(stan, k.od, k.dla) || Z.wWojnie(stan, k.od, k.dla)) zwrocKontyngent(stan, k, 'koniec sojuszu');
      }
      else if (k.pomoc) {   // pomoc sojusznika: do końca czasu, wojny proszącego albo sojuszu
        if (!Z.wrogowie(stan, k.dla).length) zwrocKontyngent(stan, k, 'wojna się skończyła');
        else if (!Z.wSojuszu(stan, k.od, k.dla) || Z.wWojnie(stan, k.od, k.dla)) zwrocKontyngent(stan, k, 'koniec sojuszu');
        else if (stan.runda >= k.do) zwrocKontyngent(stan, k, 'minął czas służby');
      }
      else if (k.uklad) {   // wojska z układu (negocjacje): do końca umówionego czasu, chyba że wybuchnie wojna
        if (Z.wWojnie(stan, k.od, k.dla)) zwrocKontyngent(stan, k, 'wojna między stronami');
        else if (stan.runda >= k.do) zwrocKontyngent(stan, k, 'minął czas służby');
      }
      else if (!Z.zalezne(stan, k.dla, k.od)) zwrocKontyngent(stan, k, 'koniec zależności');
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
    for (const p of Z.patroni(stan, n)) s.add(p);
    for (const x of Z.satelityNarodu(stan, n)) s.add(x);
    return [...s];
  };
  // przekupiony rząd kraju k (płaci n) i własny blok gospodarczy (js/niezaleznosc.js): handel i inwestycje bez względu na relacje i sankcje
  Z.kupiony = (stan, n, k) => !!stan.kup && stan.kup.some(x => x.n === n && x.k === k);
  Z.czlonkowieBloku = (stan, n) => [...new Set(Z.satelityNarodu(stan, n).concat(Z.sojusznicyTraktatowi(stan, n), (stan.kup || []).filter(x => x.n === n).map(x => x.k)))].filter(x => x !== n && stan.narody[x].zyje);
  Z.wBloku = (stan, a, b) => !!stan.bloki && stan.bloki.some(l => { if (!stan.narody[l].zyje) return false; const cz = Z.czlonkowieBloku(stan, l); return (l === a || cz.includes(a)) && (l === b || cz.includes(b)); });
  Z.wolnyHandel = (stan, a, b) => Z.kupiony(stan, a, b) || Z.kupiony(stan, b, a) || Z.wBloku(stan, a, b);
  Z.wSojuszu = (stan, a, b) => stan.sojusze.some(g => g.czlonkowie.includes(a) && g.czlonkowie.includes(b)) || Z.zalezne(stan, a, b);
  // Przewaga wojskowa potrzebna do groźby: siła żądającego wobec obrony celu (z sojusznikami i premią obrońcy)
  Z.przewaga = (stan, n, cel) => Z.silaWojska(stan, n) * (((stan.narody[n].pokaz || {})[cel] || 0) >= stan.runda ? 1 + Z.ZASADY.specjalne18.pokaz : 1) / Math.max(0.01, Z.silaKoalicji(stan, cel, n) * Z.premiaObroncy(stan, cel, n));
  Z.eskorta = (stan, n) => (stan.narody[n].eskorta || 0) >= stan.runda;
  // Szansa, że państwo ustąpi przed ultimatum (0 = groźba niewiarygodna)
  Z.szansaUltimatum = function (stan, n, cel) {
    const R = Z.ZASADY.koncesje, p = Z.przewaga(stan, n, cel);
    if (p < R.przewaga) return 0;
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    return ogr(0.3 + 0.35 * (p - R.przewaga) + 0.04 * (N.dyplomacja - C.dyplomacja) - 0.04 * C.stabilnosc + (Z.styk(stan, n, cel) ? 0.1 : -0.1)
      + (Z.patron(stan, cel) === n ? 0.4 : 0) - (Z.wrogowie(stan, n).length ? 0.15 : 0), 0.05, 0.9);
  };
  // finansowanie opozycji: skuteczność (0,2–1) i szansa wykrycia na turę zależą od wywiadu obu stron
  Z.kosztOpozycji = (stan, n, cel) => zaokr(Z.ZASADY.opozycja.koszt * (1 + Z.ZASADY.doplataKorupcja * stan.narody[n].d.korupcja) * znizkaWywiadu(stan, n, cel));   // rata na turę
  // zniżka na działania wywiadu w państwie cel: przewaga własnego wywiadu zagranicznego nad jego kontrwywiadem i własna placówka na miejscu
  Z.rabatWywiadu = function (stan, n, cel) {
    if (!cel || !stan.narody[cel]) return 0;
    const R = Z.ZASADY.rabatWywiadu, p = Z.placowka(stan, n, cel);
    return ogr(R.zaPoziom * Math.max(0, poziomy(stan.narody[n]).wywiadZ - poziomy(stan.narody[cel]).wywiadW) + (p ? Z.ZASADY.placowki.gospodarz[p.rodzaj].wywiad : 0), 0, R.max);
  };
  const znizkaWywiadu = (stan, n, cel) => (1 - Z.rabatWywiadu(stan, n, cel)) * (1 - perk(stan.narody[n], 'wywiad'));
  Z.opozycjaNarodu = (stan, n) => (stan.opozycja || []).filter(o => o.od === n && stan.narody[o.cel].zyje).map(o => o.cel);
  Z.skutecznoscOpozycji = (stan, n, cel) => ogr(0.6 + 0.1 * (poziomy(stan.narody[n]).wywiadZ - poziomy(stan.narody[cel]).wywiadW), 0.2, 1);
  Z.wykrycieOpozycji = (stan, n, cel) => ogr(Z.ZASADY.opozycja.wykrycie + 0.04 * (poziomy(stan.narody[cel]).wywiadW - poziomy(stan.narody[n]).wywiadZ), 0.03, 0.4) * (1 - perk(stan.narody[n], 'duchy'));
  Z.sasiedniNarody = function (stan, n) {
    const s = new Set();
    for (const t of Z.terytoriaNarodu(stan, n)) for (const x in Z.sasiedzi(stan, t)) { const w = stan.t[x].w; if (w !== n) s.add(w); }
    return [...s];
  };
  Z.styk = function (stan, a, b, bezBaz) {
    for (const [t, T] of terytoria(stan)) if (T.w === a) for (const x in Z.sasiedzi(stan, t)) if (stan.t[x].w === b) return true;
    return !bezBaz && !!stan.bazyL && Z.wWojnie(stan, a, b) && Z.frontZBazy(stan, a, b);
  };

  // ---- Ceny i koszty --------------------------------------------------------------
  // Z.doplata: ta sama dopłata dla okien, żeby cena na przycisku była dokładnie tą, którą gra pobiera
  const doplata = Z.doplata = N => (1 + Z.ZASADY.doplataKorupcja * N.d.korupcja) * (N.trud || 1) * (1 + perk(N, 'koszty')) * (1 + ((N.go || {}).k || 0));   // trud = poziom trudności (js/start.js), go.k = inflacja (js/gospodarka.js)

  // ---- Stabilność: poziom docelowy z sytuacji kraju (co turę poparcie zbliża się do niego o ZASADY.stabilnosc.dryf) ----
  // Zwraca { cel, skladniki: [{ opis, v }] } – v w krokach (1 krok = 5% poparcia)
  Z.celStabilnosci = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY.stabilnosc, sk = [];
    const dodaj = (opis, v) => { if (Math.abs(v) >= 0.005) sk.push({ opis, v: Math.round(v * 100) / 100 }); };
    dodaj('punkt wyjścia (bonusy na starcie)', N.stabBaza || 0);
    const szp = mocTypu(N, 'szpital');
    if (szp) dodaj('szpitale', R.szpital * szp);
    const h = N.pkbHist || [];
    if (h.length >= 2 && h[0] > 0) { const p1 = Z.pkbBudynkow(stan, n), w = ogr((p1 - h[0]) / h[0] * R.wzrost, R.wzrostMin, R.wzrostMax); dodaj(w >= 0 ? 'wzrost PKB (ostatnie tury)' : 'spadek PKB (ostatnie tury)', w); }
    const wr = Z.wrogowie(stan, n);
    if (wr.length) {
      dodaj(`trwające wojny (${wr.length})`, R.wojna * wr.length);
      const w = wr.reduce((a, x) => a + Z.postep(stan, n, x), 0) / 100;
      dodaj(w >= 0 ? 'sukcesy na froncie' : 'porażki na froncie', ogr(w * R.wynik, R.wynikMin, R.wynikMax));
    }
    let stracone = 0;
    for (const t of Object.values(stan.t)) if (t.r === n && t.w !== n) stracone++;
    if (stracone) dodaj(`utracone ziemie (${stracone})`, Math.max(R.ziemieMax, R.ziemia * stracone));
    if (N.d.korupcja) dodaj(`afery korupcyjne (${N.d.korupcja})`, R.korupcja * N.d.korupcja);
    if (N.d.wplywy) dodaj(`obce siatki agentów (${N.d.wplywy})`, R.wplywy * N.d.wplywy);
    if (N.braki && N.braki >= stan.runda - 1) dodaj('braki paliw dla obywateli', R.braki);
    if (Z.patron(stan, n)) dodaj('zależność od patrona', R.satelita * (Z.wyzysk ? 1 + 2 * Z.patroni(stan, n).reduce((a, p) => Math.max(a, Z.wyzysk(stan, p, n).razem - 0.2), 0) : 1));
    const op = stan.opozycja.filter(o => o.cel === n).length;
    if (op) dodaj('opozycja opłacana z zagranicy', R.opozycja * op);
    if (N.skarb < 0) dodaj('dług państwa', R.dlug);
    if (N.gw) dodaj('gospodarka wojenna', Z.ZASADY.gospodarkaWojenna.poparcie);
    // miasta i ludność
    const RM = Z.ZASADY.miasta, metro = Z.premiaDzielnic(stan, n, 'poparcie'), pol = Z.POLITYKI[N.pol && N.pol.typ], bz = Z.bezrobocie(stan, n);
    if (metro) dodaj('metro w dużych miastach', metro);
    if (pol && pol.poparcie) dodaj(pol.nazwa.toLowerCase(), pol.poparcie);
    if (bz > RM.bezrobocie.prog) dodaj(`bezrobocie (${Math.round(bz * 100)}% mieszkańców bez pracy)`, Math.max(RM.bezrobocie.max, RM.bezrobocie.poparcie * (bz - RM.bezrobocie.prog)));
    const pelne = Z.miasta(stan, n).filter(m => !m.wl && m.lud >= RM.pelne * Z.maxLudnosc(m)).length;
    if (pelne) dodaj(`przeludnione miasta (${pelne})`, RM.pelneKara * pelne);
    for (const f of Z.haki.poparcie) f(stan, n, N, dodaj);   // ustrój, ustawy, budżet, szkoły… (js/kraj.js)
    const cel = ogr(sk.reduce((a, x) => a + x.v, 0), Z.ZASADY.minStabilnosc, Z.ZASADY.maxPoziom);
    return { cel: Math.round(cel * 100) / 100, skladniki: sk };
  };

  // ---- Korupcja i obce siatki w budynkach: szansa, śledztwa, wymiana kadry ----------------
  Z.szansaKorupcji = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY.korupcja, d = poziomy(N);
    if (zdN(N).bezKorupcji) return 0;
    return ogr(R.szansa + R.naBudynek * N.obiekty.length - R.wywiadW * d.wywiadW - R.stabilnosc * d.stabilnosc + perk(N, 'korupcja'), R.min, R.max);
  };
  // państwa, w których budynkach n ma swoje siatki agentów
  Z.siatkiU = function (stan, n) {
    const w = [];
    for (const x in stan.narody) { const X = stan.narody[x]; if (x !== n && X.zyje && X.d.wplywy > 0) for (const o of X.obiekty) if (o.siatka === n) { w.push(x); break; } }
    return w;
  };
  Z.kosztSledztwa = (stan, n) => zaokr(Z.ZASADY.sledztwo.koszt * doplata(stan.narody[n]));
  // miasto śledztwa: wskazane albo najbliższe własne miasto przy punkcie (w zasięgu dojazdu)
  Z.miastoSledztwa = function (stan, n, a) {
    if (a.miasto) { const m = Z.miasto(stan, a.miasto); return m && m.kto === n ? m : null; }
    if (!Array.isArray(a.p)) return null;
    const p = [+a.p[0], +a.p[1]], R = Z.ZASADY.miasta;
    const naj = Z.miasta(stan, n).map(m => [m, odleglosc(m.p, p)]).sort((x, y) => x[1] - y[1])[0];
    return naj && naj[1] <= Z.promienMiasta(naj[0]) + R.dojazd ? naj[0] : null;
  };
  Z.limitSledztw = (stan, n) => 2 + Math.floor(Math.max(0, stan.narody[n].d.wywiadW) / Z.ZASADY.sledztwo.co);
  Z.promienSledztwa = () => Z.ZASADY.sledztwo.promien;
  // szansa, że śledztwo wykryje sprawę w budynku o (siatkę trudniej znaleźć, gdy sponsor ma silny wywiad zagraniczny)
  Z.szansaSledztwa = function (stan, n, o) {
    const R = Z.ZASADY.sledztwo, S = o && o.siatka && stan.narody[o.siatka];
    let s = R.szansa + R.zaWywiadW * poziomy(stan.narody[n]).wywiadW;
    if (S) s -= R.zaWywiadZ * Math.max(0, poziomy(S).wywiadZ);
    return ogr(s, R.min, R.max);
  };
  // pełna wartość budynku (cena budowy na jego poziomie) i koszt wymiany kadry w budynku z aferą
  Z.wartoscBudynku = (typ, poz) => Z.BUDYNKI[typ].koszt * Z.ZASADY.rozbudowa.poziomy[poz || 1];
  Z.kosztKadry = (stan, n, i) => { const N = stan.narody[n], o = N.obiekty[i]; return o ? zaokr(Z.ZASADY.korupcja.kadra * Z.wartoscBudynku(o.typ, o.poz) * doplata(N)) : null; };

  // ---- Placówki dyplomatyczne: ambasady i konsulaty w innych państwach ---------------------
  Z.placowka = (stan, kto, w) => (stan.placowki || []).find(p => p.kto === kto && p.w === w) || null;
  Z.placowkiNarodu = (stan, n) => (stan.placowki || []).filter(p => p.kto === n);
  Z.placowkiW = (stan, n) => (stan.placowki || []).filter(p => p.w === n);
  // koszt nowej placówki (albo podniesienia konsulatu do ambasady – płaci się różnicę); rośnie z liczbą placówek
  Z.kosztPlacowki = function (stan, n, rodzaj, cel) {
    const R = Z.ZASADY.placowki, jest = cel ? Z.placowka(stan, n, cel) : null;
    if (!R[rodzaj] || (jest && (jest.rodzaj === rodzaj || rodzaj === 'konsulat'))) return null;
    const mn = (1 + R.wzrost * Z.placowkiNarodu(stan, n).length) * doplata(stan.narody[n]) * (Z.zd(stan, n).rabatPlacowek || 1);
    return zaokr((R[rodzaj].koszt - (jest ? R[jest.rodzaj].koszt : 0)) * mn);
  };
  // o ile łatwiej o zgodę w negocjacjach z gospodarzem (w punktach relacji): placówka proszącego u niego
  Z.premiaPlacowki = (stan, kto, w) => { const p = Z.placowka(stan, kto, w); return p ? Z.ZASADY.placowki[p.rodzaj].negocjacje : 0; };
  // co gospodarz ma z cudzych placówek u siebie: wyższe podatki (siła dyplomacji – p.wkladG, tańsze kontrakty – Z.cenaKontraktu)
  Z.premiaGospodarza = function (stan, n) {
    const G = Z.ZASADY.placowki.gospodarz;
    return Math.min(G.podatkiMax, Z.placowkiW(stan, n).reduce((a, p) => a + (G[p.rodzaj] ? G[p.rodzaj].podatki : 0), 0));
  };
  // zwrot po zamknięciu własnej placówki
  Z.zwrotPlacowki = p => zaokr(Z.ZASADY.placowki[p.rodzaj].koszt * Z.ZASADY.placowki.zwrot);
  // zamknięcie placówek między dwoma państwami (wojna) albo wszystkich placówek państwa (upadek)
  function zamknijPlacowki(stan, a, b, powod) {
    const lista = (stan.placowki || []).filter(p => b ? ((p.kto === a && p.w === b) || (p.kto === b && p.w === a)) : (p.kto === a || p.w === a));
    if (!lista.length) return;
    stan.placowki = stan.placowki.filter(p => !lista.includes(p));
    for (const p of lista) {
      const K = stan.narody[p.kto];
      const G = stan.narody[p.w];
      if (K && K.zyje) dodajUlamek(K, 'dyplomacja', -p.wklad);
      if (G && G.zyje && p.wkladG) dodajUlamek(G, 'dyplomacja', -p.wkladG);
      if (K && K.gracz === 'czlowiek') wpis(stan, `🏛️ ${Z.ZASADY.placowki[p.rodzaj].nazwa} w państwie ${stan.narody[p.w].nazwa} zamknięta – ${powod}.`, 'dyplomacja', [p.kto, p.w], p.kto);
    }
  }

  // ---- Naukowcy z zagranicy (drenaż mózgów) ------------------------------------------------
  // { ok, powod, zysk (ułamek kroku technologii), koszt }
  Z.naukowcy = function (stan, n, cel) {
    const R = Z.ZASADY.naukowcy, N = stan.narody[n], C = stan.narody[cel];
    const w = { ok: false, powod: '', zysk: 0, koszt: zaokr(R.koszt * doplata(N)) };
    if (!C || !C.zyje || cel === n) { w.powod = 'nieprawidłowe państwo'; return w; }
    const t = poziomy(N).technologia, tc = poziomy(C).technologia;
    w.zysk = Math.round((R.zysk + R.zaRoznice * ogr(tc - t, 0, R.maxRoznica)) * 100) / 100;
    if (Z.wWojnie(stan, n, cel)) w.powod = 'trwa wojna';
    else if (Z.relacja(stan, n, cel) < R.minRelacje) w.powod = `relacje poniżej ${R.minRelacje}`;
    else if (tc <= Z.ZASADY.minPoziom + 1) w.powod = 'tam prawie nie ma już naukowców';
    else if (N.naukaTura === stan.runda) w.powod = 'raz na turę';
    else if (N.nauka && N.nauka[cel] && stan.runda - N.nauka[cel] < R.przerwa) w.powod = `stamtąd znów za ${R.przerwa - (stan.runda - N.nauka[cel])} tur`;
    else if (N.skarb < w.koszt) w.powod = 'za mało pieniędzy';
    else w.ok = true;
    return w;
  };
  const czescSurowcow = (sur, cz) => Object.fromEntries(Object.entries(sur || {}).map(([x, q]) => [x, Math.max(1, Math.ceil(q * cz - 1e-9))]));
  // ile razy budynek albo miasto rozbudowano już w tej turze; każdy kolejny poziom w tej samej turze jest o „wTurze” droższy
  Z.rozbWTurze = (stan, x) => (x && x.rozb === stan.runda ? x.rozbN || 1 : 0);
  Z.doplataTury = (stan, n, x) => 1 + Z.ZASADY.rozbudowa.wTurze * Z.rozbWTurze(stan, x);
  const liczRozb = (stan, x) => { x.rozbN = Z.rozbWTurze(stan, x) + 1; x.rozb = stan.runda; };
  // Koszt rozbudowy budynku nr i (N.obiekty[i]) o jeden poziom; null = nie ma takiego budynku albo to już najwyższy poziom
  Z.kosztRozbudowy = function (stan, n, i) {
    const N = stan.narody[n], o = N.obiekty[i], R = Z.ZASADY.rozbudowa;
    if (!o || (o.poz || 1) >= R.poziomy.length - 1) return null;
    const B = Z.BUDYNKI[o.typ], poz = o.poz || 1, przyrost = R.poziomy[poz + 1] - R.poziomy[poz], rb = zdN(N).rabatBudowy, rabat = rb && rb.rozbudowa && rb.typy.includes(o.typ) ? rb.ile : 1;
    return { pieniadze: zaokr(B.koszt * przyrost * R.cena * (B.rozbudowa || 1) * (o.typ === 'atomowa' ? Z.reaktor(o).cena : 1) * doplata(N) * rabat * (1 - perk(N, 'budowa')) * Z.doplataTury(stan, n, o)), sur: czescSurowcow(B.sur, przyrost * R.cena), poziom: poz + 1 };
  };
  // s = surowiec kopalni: na ubogim i małym złożu kopalnie są tańsze (ZASADY.zloza.cenaKopalni)
  Z.kosztBudowy = function (stan, n, typ, tryb, s) {
    const N = stan.narody[n], B = Z.BUDYNKI[typ];
    const zl = B.wybor && Z.SUROWCE[s] ? Z.ZASADY.zloza.cenaKopalni[Z.stopienZloza(stan, n, s)] : 1;
    const mn = (1 + (B.wzrost || 0) * Z.liczbaBudynkow(stan, n, typ, true)) * doplata(N) * zl * (1 - perk(N, 'budowa'));
    const zd = zdN(N);
    const p1 = Z.ZASADY.rozbudowa.poziomy[1];   // nowy budynek to poziom 1: część pełnej ceny
    const praca = zd.rabatBudowy && zd.rabatBudowy.typy.includes(typ) ? zd.rabatBudowy.ile : 1;   // tania siła robocza
    if (typ === 'atomowa' && tryb !== 'kupno') { const r = Z.ZASADY.atom.reaktory[Z.reaktorBudowy(stan, n)]; return { pieniadze: zaokr(B.koszt * p1 * mn * praca * r.cena), sur: czescSurowcow(B.sur, p1), tury: Math.max(1, (r.tury || B.tury) - (N.d.technologia >= 5 ? 1 : 0)) }; }
    if (tryb === 'kupno') return B.kupno ? { pieniadze: zaokr(B.kupno * p1 * mn * (zd.rabatKupna || 1) * praca), sur: {}, tury: 1 } : null;   // małych budynków się nie odkupuje
    return { pieniadze: zaokr(B.koszt * p1 * mn * praca), sur: czescSurowcow(B.sur, p1), tury: Math.max(1, B.tury - (N.d.technologia >= 5 ? 1 : 0)) };
  };
  // ile budynków tego typu można jeszcze odkupić od inwestorów (limit na całą grę)
  Z.zostaloOdkupu = (stan, n, typ) => Math.max(0, Z.ZASADY.odkup - ((stan.narody[n].odk || {})[typ] || 0));
  // ---- Kontrakty surowcowe ------------------------------------------------------
  // Mocarstwo = państwo, którym można grać (albo którym gra człowiek). Tylko mocarstwa podpisują kontrakty.
  const zbioryG = new WeakMap(), zbiorG = l => { let z = zbioryG.get(l); if (!z) zbioryG.set(l, z = new Set(l)); return z; };   // lista mocarstw jako zbiór (pytana bardzo często)
  Z.mocarstwo = (stan, n) => { const l = Z.scen(stan).grywalne; return (!!l && zbiorG(l).has(n)) || stan.narody[n].gracz === 'czlowiek'; };
  const eksportScen = stan => (global.EKSPORT || {})[Z.daneScen(stan)] || {};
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
    const pelna = listyZloz[stan.scenariusz], R = Z.ZASADY.kontrakty.rozwoj;
    if (!stan.eksR || stan.runda >= R.pelny) return pelna;
    const id = stan.scenariusz + '|' + stan.runda;
    return listyZloz[id] || (listyZloz[id] = pelna.map(([s, t, ile, poziom]) => [s, t, Math.round(ile * czescEksportu(stan.runda, s + t)), poziom]));
  }
  // jaka część złoża już pracuje: rośnie co turę od 0 w 1. turze do 1 w turze „pelny”
  function czescEksportu(r, klucz) {
    const R = Z.ZASADY.kontrakty.rozwoj, op = [...klucz].reduce((a, z) => (a * 31 + z.charCodeAt(0)) % 9973, 7) % (R.opoznienie + 1);
    return ogr((r - 1 - op) / (R.pelny - 1 - op), 0, 1);
  }
  // jaka część eksportu mniejszych krajów już działa (do pokazania w Kontraktach); 1 = wszystko
  Z.rozwojEksportu = function (stan) {
    if (!stan.eksR || stan.runda >= Z.ZASADY.kontrakty.rozwoj.pelny) return 1;
    const l = listaZloz(stan), p = listyZloz[stan.scenariusz], suma = x => x.reduce((a, z) => a + z[2] * Z.SUROWCE[z[0]].cena, 0);
    return p.length ? suma(l) / suma(p) : 1;
  };
  // złoża eksportowe państwa: ile jednostek surowca na turę dają razem jego terytoria (plik scenariusze/eksport.js)
  Z.zlozaNarodu = function (stan, n) {
    const w = {};
    for (const x of listaZloz(stan)) if (stan.t[x[1]].w === n) w[x[0]] = (w[x[0]] || 0) + x[2];
    return w;
  };
  // to samo po pełnym uruchomieniu eksportu: na początku gry kraj jeszcze nic nie sprzedaje, ale złoże już ma (i można tam kupić kopalnię)
  Z.pelneZlozaNarodu = function (stan, n) {
    const w = {}; listaZloz(stan);
    for (const x of listyZloz[stan.scenariusz]) if (stan.t[x[1]].w === n) w[x[0]] = (w[x[0]] || 0) + x[2];
    return w;
  };
  // złoża jednego terytorium (do opisu na mapie): surowiec → jednostki na turę
  Z.zlozaTerytorium = function (stan, t) {
    const w = {};
    for (const x of listaZloz(stan)) if (x[1] === t) w[x[0]] = x[2];
    return w;
  };
  // ---- Kopalnie za granicą: stan.kopZag = [{ id, od, w (kraj), t (terytorium), s, za, wl, poz (poziom, brak = 2), roz (tury do końca rozbudowy) }] ----
  // kupuje się gotową kopalnię poziomu 2 (100% wydobycia); poziomy 3 i 4 dają tyle, co w kraju (ZASADY.rozbudowa.zyski)
  Z.poziomKopalniZag = k => k.poz || 2;
  Z.wydobycieZag = (k, poz) => zaokr(Z.SUROWCE[k.s].wydobycie * Z.ZASADY.rozbudowa.zyski[poz || Z.poziomKopalniZag(k)], 100);
  // koszt następnego poziomu (jak w kraju: przyrost wartości budynku); null = najwyższy poziom
  Z.kosztRozbudowyZag = function (stan, k) {
    const R = Z.ZASADY.zloza.zagranica, B = Z.ZASADY.rozbudowa, S = Z.SUROWCE[k.s], p = Z.poziomKopalniZag(k), przyrost = B.poziomy[p + 1] - B.poziomy[p];
    return przyrost > 0 ? zaokr(R.krotnosc * S.cena * S.wydobycie * przyrost * doplata(stan.narody[k.od])) : null;
  };
  Z.bladRozbudowyZag = function (stan, n, k) {
    if (!k || k.od !== n) return 'Nie masz takiej kopalni za granicą.'; if (k.za > 0) return 'Ta kopalnia jest jeszcze w budowie.'; if (k.roz > 0) return 'Rozbudowa już trwa.';
    if (!Z.kopalniaZagDziala(stan, k)) return 'Trwa wojna z tym krajem.'; const c = Z.kosztRozbudowyZag(stan, k);
    return c === null ? 'Najwyższy poziom.' : stan.narody[n].skarb < c ? `Za mało pieniędzy (potrzeba ${Z.kasa(c)}).` : null;
  };
  // działa, gdy jest gotowa, a z krajem nie trwa wojna; zdobywca złoża przejmuje kopalnię (wtedy od = w, bez limitu)
  Z.kopalnieZag = (stan, n) => (stan.kopZag || []).filter(k => k.od === n);
  Z.kopalniaZagDziala = (stan, k) => !(k.za > 0) && (k.od === k.w || !Z.wWojnie(stan, k.od, k.w));
  Z.limitKopalniZag = (stan, n) => { const R = Z.ZASADY.zloza.zagranica; return (Z.kontraktyZaUbogie(stan, n) > 0 ? R.maxUbogi : R.max) + Z.zRozmiaru(stan, n, 'kopalnie') + Z.zKupionych(stan, n); };
  // kupiony rząd: +2 firmy i +2 kopalnie w tym kraju, a łączny limit rośnie o 2 za każdy taki rząd
  Z.naPanstwo = (stan, n, k, R) => R.naPanstwo + (Z.kupiony(stan, n, k) ? 2 : 0);
  Z.zKupionych = (stan, n) => (stan.kup ? 2 * stan.kup.filter(x => x.n === n).length : 0);
  Z.kosztKopalniZag = function (stan, n, s) {
    const R = Z.ZASADY.zloza.zagranica, S = Z.SUROWCE[s];
    return zaokr(R.krotnosc * S.cena * S.wydobycie * (1 + R.wzrost * Z.kopalnieZag(stan, n).filter(k => k.od !== k.w).length) * doplata(stan.narody[n]));
  };
  // wolne miejsca na kopalnie: [{ t, s, wolne }] we wszystkich złożach kraju (tylko kraje spoza mocarstw)
  Z.miejscaKopalni = function (stan, cel) {
    if (Z.mocarstwo(stan, cel)) return [];
    const zaj = {};
    for (const k of stan.kopZag || []) zaj[k.t + '|' + k.s] = (zaj[k.t + '|' + k.s] || 0) + 1;
    return listaZloz(stan).filter(x => stan.t[x[1]].w === cel && !Z.SUROWCE[x[0]].towar).map(([s, t, , poziom]) => ({ t, s, wolne: Math.max(0, Math.ceil(poziom / Z.ZASADY.zloza.zagranica.miejsca) - (zaj[t + '|' + s] || 0)) }));
  };
  // mniejsze kraje, które mają złoże surowca
  Z.krajeZeZlozem = (stan, s) => [...new Set(listaZloz(stan).filter(x => x[0] === s && !Z.SUROWCE[s].towar).map(x => stan.t[x[1]].w))].filter(x => stan.narody[x].zyje && !Z.mocarstwo(stan, x));
  Z.bladKopalniZag = function (stan, n, cel, s) {
    const R = Z.ZASADY.zloza.zagranica, C = stan.narody[cel], moje = Z.kopalnieZag(stan, n).filter(k => k.od !== k.w);
    if (!C || !C.zyje || cel === n) return 'Wybierz inne państwo.';
    if (!Z.mocarstwo(stan, n)) return 'Kopalnie za granicą kupują tylko mocarstwa.';
    if (Z.mocarstwo(stan, cel)) return `${C.nazwa} to mocarstwo – kopalnie kupisz tylko w mniejszych krajach.`;
    if (Z.wWojnie(stan, n, cel)) return 'Nie kupisz kopalni w państwie, z którym walczysz.';
    if (!Z.kupiony(stan, n, cel) && Z.relacja(stan, n, cel) < R.relacje) return `${C.nazwa}: za słabe relacje na kopalnię (potrzeba co najmniej ${R.relacje}).`;
    if (!Z.kupiony(stan, n, cel)) for (const f of Z.haki.kopalnia) { const bl = f(stan, n, cel, s); if (bl) return bl; }
    if (moje.length >= Z.limitKopalniZag(stan, n)) return `Możesz mieć najwyżej ${Z.limitKopalniZag(stan, n)} kopalni za granicą.`;
    if (moje.filter(k => k.w === cel).length >= Z.naPanstwo(stan, n, cel, R)) return `${C.nazwa}: najwyżej ${Z.naPanstwo(stan, n, cel, R)} twoje kopalnie w jednym kraju.`;
    const M = Z.miejscaKopalni(stan, cel).filter(x => x.s === s);
    if (!M.length) return `${C.nazwa} nie ma złoża tego surowca.`;
    if (!M.some(x => x.wolne > 0)) return `${C.nazwa}: wszystkie miejsca na kopalnie tego surowca są już zajęte.`;
    return null;
  };
  // ziemia zmienia właściciela: kopalnię przejmuje mocarstwo, które ją zdobyło; w rękach mniejszego kraju kopalnia przepada
  Z.przejmijKopalnieZag = przejmijKopalnieZag;
  function przejmijKopalnieZag(stan, t, nowy) {
    if (!(stan.kopZag || []).some(k => k.t === t)) return;
    for (const k of stan.kopZag.filter(k => k.t === t)) {
      const ok = Z.mocarstwo(stan, nowy);
      if (k.od !== nowy) wpis(stan, `⛏️ ${stan.narody[k.od].nazwa} traci kopalnię (${Z.SUROWCE[k.s].nazwa.toLowerCase()}, ${Z.nazwaT(stan, t)})${ok ? ` – przejmuje ją ${stan.narody[nowy].nazwa}` : ''}.`, 'wazne', [k.od, nowy]);
      if (ok) { k.od = nowy; k.w = nowy; } else stan.kopZag.splice(stan.kopZag.indexOf(k), 1);
    }
  }
  // ile jednostek surowca na turę państwo może sprzedawać w kontraktach: zwykłe państwo – ze złóż, mocarstwo – tyle, ile wystawiło
  Z.podazEksportu = function (stan, n, s) {
    const N = stan.narody[n];
    if (!N || !N.zyje) return 0;
    if (Z.mocarstwo(stan, n)) return Math.max(0, ((N.eksport || {})[s] || {}).ile || 0);
    return Math.max(0, (Z.zlozaNarodu(stan, n)[s] || 0) - dlaPatronow(stan, n, s));
  };
  // część eksportu, którą państwo satelickie oddaje patronom za darmo – nie trafia na rynek (js/satelity.js)
  const dlaPatronow = (stan, n, s) => (Z.daninaSurowcow ? Z.patroni(stan, n).reduce((a, p) => a + (Z.daninaSurowcow(stan, p, n)[s] || 0), 0) : 0) + (Z.wywozKraju ? Z.wywozKraju(stan, n, s) : 0);   // + wywóz do mocarstw, które kontrolują gospodarkę kraju (js/kontrola.js)
  const naTure = k => k.ile * (k.czarny ? Z.ZASADY.kontrakty.czarny.naTure : 1);   // ile jednostek na turę zabiera kontrakt (przemyt: dwie dostawy)
  Z.sprzedane = (stan, n, s) => (stan.kontrakty || []).reduce((a, k) => a + (k.od === n && k.s === s ? naTure(k) : 0), 0);
  Z.wolnyEksport = (stan, n, s) => Math.max(0, Z.podazEksportu(stan, n, s) - Z.sprzedane(stan, n, s));
  // ile z wolnego eksportu może wziąć państwo n: człowiek – wszystko, komputer zostawia część innym (ZASADY.kontrakty.komputer);
  // ofert mocarstw i własnych satelitów to nie dotyczy
  Z.wolneDla = function (stan, n, od, s, podaz, wolne) {
    const p = podaz === undefined ? Z.podazEksportu(stan, od, s) : podaz, w = wolne === undefined ? Z.wolnyEksport(stan, od, s) : wolne, R = Z.ZASADY.kontrakty.komputer;
    if (w <= 0 || stan.narody[n].gracz === 'czlowiek' || Z.mocarstwo(stan, od) || Z.jestPatronem(stan, n, od)) return w;
    const moje = (stan.kontrakty || []).reduce((a, k) => a + (k.od === od && k.s === s && k.dla === n ? naTure(k) : 0), 0);
    return Math.max(0, Math.min(w - Math.round(p * R.wolne), Math.max(2, Math.ceil(p * R.udzial)) - moje));
  };
  Z.kontraktyNarodu = (stan, n) => (stan.kontrakty || []).filter(k => k.dla === n);     // to, co państwo kupuje
  Z.kontraktySprzedazy = (stan, n) => (stan.kontrakty || []).filter(k => k.od === n);   // to, co państwo sprzedaje
  // wielkość państwa: ile progów PKB z budynków przekroczyło (liczona na początku tury); z nią rosną limity (ZASADY.rozmiar)
  Z.rozmiar = (stan, n) => (Z.mocarstwo(stan, n) ? stan.narody[n].roz || 0 : 0);
  Z.zRozmiaru = (stan, n, co) => Math.floor(Z.rozmiar(stan, n) * (Z.ZASADY.rozmiar[co] || 0) + 1e-9);
  Z.limitFirmZag = (stan, n) => Z.ZASADY.inwestycje.max + Z.zRozmiaru(stan, n, 'firmy') + Z.zKupionych(stan, n);
  Z.limitKontraktow = function (stan, n) {
    const N = stan.narody[n], K = Z.ZASADY.kontrakty;
    return Math.max(1, K.limit + Z.zRozmiaru(stan, n, 'kontrakty') + Math.floor(N.d.dyplomacja / K.dyplomacja)) + Math.floor(K.port * mocTypu(N, 'port') + 1e-9) + K.umowa * Z.umowyNarodu(stan, n).length + Z.premiaDzielnic(stan, n, 'kontrakty') + Z.kontraktyZaUbogie(stan, n);
  };
  // kraj z ubogimi złożami ma więcej miejsc na kontrakty (ZASADY.zloza.wyrownanie)
  Z.kontraktyZaUbogie = (stan, n) => { const W = Z.ZASADY.zloza.wyrownanie; return Z.mocarstwo(stan, n) ? Math.floor(W.surowce.filter(s => Z.stopienZloza(stan, n, s) === 0).length / W.na) : 0; };
  // poziom najlepszego działającego portu państwa (0 = brak portu)
  Z.poziomPortu = (stan, n) => stan.narody[n].obiekty.reduce((a, o) => (o.typ === 'port' && !nieDziala(stan.narody[n], o) ? Math.max(a, o.poz || 1) : a), 0);
  Z.wolneKontrakty = (stan, n) => Z.limitKontraktow(stan, n) - Z.kontraktyNarodu(stan, n).filter(k => !k.czarny).length;   // przemyt ma osobny limit
  Z.przemyt = (stan, n) => Z.kontraktyNarodu(stan, n).filter(k => k.czarny);
  // ile surowca co turę przychodzi państwu z kontraktów
  Z.zKontraktow = (stan, n, s) => Z.kontraktyNarodu(stan, n).reduce((a, k) => a + (k.s === s ? naTure(k) : 0), 0);
  const naftowy = (stan, s, n) => (kryzysU(stan, n) && stan.kryzys.typ === 'kryzysNaftowy' && (s === 'ropa' || s === 'gaz') ? Z.ZASADY.kontrakty.naftowy : 1);
  // wahania cen: każdy dostawca ma co turę inną cenę każdego surowca (od −15% do +15%), taką samą dla wszystkich kupców
  Z.wahanieCeny = function (stan, od, s) {
    const max = Z.ZASADY.kontrakty.wahania;
    if (!max) return 0;
    let h = 2166136261;
    for (const c of `${stan.ziarno || 0}|${stan.runda}|${od}|${s}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h ^= h >>> 13;
    return Math.round(((h >>> 0) / 4294967296 * 2 - 1) * max * 100) / 100;
  };
  // Cena jednostki surowca w kontrakcie kupca n z dostawcą od na „tury” tur: { cena, odmowa, czynniki }; czarny = przemyt (drożej, bez pytania o relacje)
  Z.cenaKontraktu = function (stan, n, od, s, tury, czarny) {
    const K = Z.ZASADY.kontrakty, S = Z.SUROWCE[s], D = stan.narody[od], rel = Z.relacja(stan, n, od), sat = Z.jestPatronem(stan, n, od), wolny = Z.wolnyHandel(stan, n, od);   // wolny = kupiony rząd albo wspólny blok: bez względu na sankcje i relacje
    const czynniki = [];
    let m = 1, odmowa = null;
    if (!D || !D.zyje || od === n) odmowa = 'nie ma takiego dostawcy';
    else if (Z.wWojnie(stan, n, od)) odmowa = 'trwa wojna';
    else if (!czarny && !wolny && Z.sankcje(stan, n, od)) odmowa = 'obowiązują sankcje';
    else if (!czarny && !wolny && Z.embargo(stan, n, od)) odmowa = 'obowiązuje embargo';
    else if ((((D.eksport || {})[s] || {}).zakaz || []).includes(n)) odmowa = 'nie sprzedaje tobie';
    else if (!czarny && !sat && !wolny && rel < K.minRelacje) odmowa = `zbyt złe relacje (${rel}, potrzeba co najmniej ${K.minRelacje})`;
    if (rel >= K.przyjazne) { m *= 1 - K.rabatPrzyjazny; czynniki.push(`przyjazne relacje −${Math.round(K.rabatPrzyjazny * 100)}%`); }
    else if (rel < K.chlodne) { m *= 1 + K.doplataChlodna; czynniki.push(`chłodne relacje +${Math.round(K.doplataChlodna * 100)}%`); }
    if (K.czas[tury] && K.czas[tury] !== 1) { m *= K.czas[tury]; czynniki.push(`${tury} tur −${Math.round((1 - K.czas[tury]) * 100)}%`); }
    if (Z.maUmowe(stan, n, od)) { m *= 1 - K.rabatUmowy; czynniki.push(`umowa handlowa −${Math.round(K.rabatUmowy * 100)}%`); }
    if (Z.traktat(stan, n, od)) { m *= 1 - Z.ZASADY.sojusz.kontrakty; czynniki.push(`sojusz −${Math.round(Z.ZASADY.sojusz.kontrakty * 100)}%`); }
    const pl = Z.placowka(stan, n, od);
    if (pl) { const P = Z.ZASADY.placowki[pl.rodzaj]; m *= 1 - P.rabat; czynniki.push(`${P.nazwa.toLowerCase()} −${Math.round(P.rabat * 100)}%`); }
    const plG = D && Z.placowka(stan, od, n);   // placówka dostawcy u kupca: gospodarz też kupuje taniej
    if (plG) { const P = Z.ZASADY.placowki[plG.rodzaj]; m *= 1 - P.rabat; czynniki.push(`${P.nazwa.toLowerCase()} dostawcy u ciebie −${Math.round(P.rabat * 100)}%`); }
    if (perk(stan.narody[n], 'kontrakty')) { const r = perk(stan.narody[n], 'kontrakty'); m *= 1 - r; czynniki.push(r > 0 ? `dobry negocjator −${Math.round(r * 100)}%` : `słaby negocjator +${Math.round(-r * 100)}%`); }
    for (const f of Z.haki.cenaKontraktu) { const w = f(stan, n, od, s, czarny); if (w && w.odmowa && !odmowa && !wolny) odmowa = w.odmowa; if (w && w.m) { m *= w.m; if (w.opis) czynniki.push(w.opis); } }   // sama odmowa nie ma opisu ceny
    const wah = Z.wahanieCeny(stan, od, s);
    if (wah) { m *= 1 + wah; czynniki.push(`cena w tej turze ${wah > 0 ? '+' : '−'}${Math.round(Math.abs(wah) * 100)}%`); }
    if (sat) { m *= 1 - K.rabatSatelity; czynniki.push(`twój satelita −${Math.round(K.rabatSatelity * 100)}%`); }
    if (Z.maKoncesje(stan, n, od, 'polityczna')) { const r = Z.ZASADY.koncesje.kontrakty; m *= 1 - r; czynniki.push(`koncesja polityczna −${Math.round(r * 100)}%`); }
    if (Z.mocarstwo(stan, n) && !S.towar && Z.stopienZloza(stan, n, s) === 0) { m *= 1 - Z.ZASADY.zloza.importUbogie; czynniki.push(`ubogie złoże −${Math.round(Z.ZASADY.zloza.importUbogie * 100)}%`); }
    const zd = Z.zd(stan, n).rabatKart;
    if (zd) { m *= zd; czynniki.push(`${Z.zd(stan, n).nazwa} −${Math.round((1 - zd) * 100)}%`); }
    const zs = Z.zd(stan, n).kontraktySasiad;
    if (zs && Z.styk(stan, n, od)) { m *= zs; czynniki.push(`${Z.zd(stan, n).nazwa} −${Math.round((1 - zs) * 100)}%`); }
    const tr = stan.narody[n].trud;
    if (tr && tr !== 1) { m *= tr; czynniki.push(`poziom trudności ${tr > 1 ? '+' : '−'}${Math.round(Math.abs(tr - 1) * 100)}%`); }
    if (naftowy(stan, s, n) !== 1) { m *= naftowy(stan, s, n); czynniki.push('kryzys naftowy +60%'); }
    const sw = Z.cenaSwiata(stan, s);
    if (Math.abs(sw - 1) >= 0.005) { m *= sw; czynniki.push(`cena świata ${sw > 1 ? '+' : '−'}${Math.round(Math.abs(sw - 1) * 100)}%`); }
    // mocarstwo nie sprzedaje własnego towaru za bezcen (poza swoim patronem)
    if (D && Z.mocarstwo(stan, od) && !sat) { const lo = K.mocarstwo.min * sw, hi = K.mocarstwo.max * sw; if (m < lo) { m = lo; czynniki.push(`mocarstwo sprzedaje najtaniej za ${Math.round(K.mocarstwo.min * 100)}% ceny świata`); } else if (m > hi && naftowy(stan, s, n) === 1) m = hi; }
    if (czarny) { m *= K.czarny.cena; czynniki.push(`przemyt +${Math.round((K.czarny.cena - 1) * 100)}%`); }
    // nigdy taniej niż tyle, żeby surowca z kontraktu nie dało się od razu odsprzedać z zyskiem
    m = Math.max(m, Z.cenaSprzedazy(stan, n, s) / S.cena + 0.02);   // (do ceny dochodzi jeszcze cło, więc odsprzedaż zawsze przynosi stratę)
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
    if (Z.daninaSurowcow) for (const x of stan.satelity || []) if (x.u && pule[x.s] && !moc.has(x.s)) for (const [s, q] of Object.entries(Z.daninaSurowcow(stan, x.p, x.s))) if (pule[x.s][s]) pule[x.s][s] = Math.max(0, pule[x.s][s] - q);
    if (Z.wywozKraju && stan.wp) for (const od in pule) if ((stan.wp.k[od] || {}).kg) for (const s in pule[od]) pule[od][s] = Math.max(0, pule[od][s] - Z.wywozKraju(stan, od, s));
    for (const [od, D] of Object.entries(stan.narody)) if (D.zyje && D.eksport && (moc.has(od) || D.gracz === 'czlowiek')) for (const [s, e] of Object.entries(D.eksport)) if (e.ile > 0) (pule[od] = pule[od] || {})[s] = e.ile;
    return pule;
  }
  // Wszystkie oferty świata dla kupca n (opcjonalnie tylko jeden surowiec): kto ile ma jeszcze wolne i po ile
  Z.ofertyKontraktow = function (stan, n, tylko, czarny) {
    const pule = puleEksportu(stan);   // dostawca → surowiec → podaż
    const sprzedane = {};
    for (const k of stan.kontrakty || []) sprzedane[k.od + '|' + k.s] = (sprzedane[k.od + '|' + k.s] || 0) + naTure(k);
    const w = [];
    for (const [od, P] of Object.entries(pule)) {
      if (od === n) continue;
      for (const [s, podaz] of Object.entries(P)) {
        if (podaz <= 0 || (tylko && s !== tylko)) continue;
        const c = Z.cenaKontraktu(stan, n, od, s, 4, czarny);
        w.push({ od, s, podaz, wolne: Z.wolneDla(stan, n, od, s, podaz, Math.max(0, podaz - (sprzedane[od + '|' + s] || 0))), cena: c.cena, odmowa: c.odmowa, czynniki: c.czynniki, ladem: Z.styk(stan, n, od) });
      }
    }
    return w;
  };
  // szansa na turę, że świat wykryje przemyt państwa n
  Z.wykryciePrzemytu = (stan, n) => { const C = Z.ZASADY.kontrakty.czarny, N = stan.narody[n]; return Math.max(C.min, C.wykrycie - C.zaWywiad * poziomy(N).wywiadZ) * (1 - perk(N, 'duchy')); };
  // koszt pierwszej dostawy (z cłem i dopłatą za blokadę) – tyle trzeba mieć przy podpisaniu
  Z.kosztPierwszejDostawy = function (stan, n, od, s, ile, cena, czarny) {
    if (czarny) return zaokr(ile * cena * Z.ZASADY.kontrakty.czarny.naTure);
    return zaokr(ile * cena * (1 + Z.ZASADY.kontrakty.clo + (!Z.styk(stan, n, od) && Z.blokadySurowcow(stan, n).has(s) ? Z.ZASADY.blokadaCena - 1 : 0)));
  };
  // Cło od eksportu między państwami (płaci kupujący): dzielone między kraje na trasie lądowej; przy dostawie morzem albo między sąsiadami nie dostaje go nikt
  function rozdajClo(stan, trasa, kwota) {
    const kraje = (trasa || []).filter(x => stan.narody[x] && stan.narody[x].zyje);
    for (const x of kraje) { const q = zaokr(kwota / kraje.length, 100); stan.narody[x].skarb = zaokr(stan.narody[x].skarb + q, 100); stan.narody[x].cla = zaokr((stan.narody[x].cla || 0) + q, 100); }
  }
  // wolny eksport mocarstwa, z którego mogą dziś skorzystać mniejsze kraje (bez kontraktu, jednorazowo): oferta − kontrakty − to, co już kupiły w tej rundzie
  Z.eksportDrobny = function (stan, od, s) {
    const X = stan.narody[od], w = Z.wolnyEksport(stan, od, s); if (w <= 0) return 0;
    const byl = X.eksDr && X.eksDr.r === stan.runda ? X.eksDr.s[s] || 0 : 0;
    return Math.max(0, Math.min(w - byl, Math.floor((X.sur[s] || 0) - Z.sprzedane(stan, od, s))));
  };
  Z.sprzedawcaDlaKraju = function (stan, n, s, ile) {
    let naj = null, r = Z.ZASADY.kontrakty.minRelacje - 1;
    for (const od of Z.scen(stan).grywalne || []) {
      const X = stan.narody[od]; if (od === n || !X || !X.zyje || !(X.eksport || {})[s] || (X.eksport[s].zakaz || []).includes(n) || Z.eksportDrobny(stan, od, s) < ile) continue;
      const q = Z.relacja(stan, n, od); if (q > r && !Z.wWojnie(stan, n, od) && !Z.sankcje(stan, n, od) && !Z.embargo(stan, n, od)) { naj = od; r = q; }
    }
    return naj;
  };
  Z.cenaKrajowa = (stan, n, s) => zaokr(Z.SUROWCE[s].cena * Z.ZASADY.kontrakty.krajowy.cena * naftowy(stan, s, n) * Z.cenaSwiata(stan, s) * (Z.blokadySurowcow(stan, n).has(s) ? Z.ZASADY.blokadaCena : 1), 100);
  const opisKontraktu = k => `${Z.SUROWCE[k.s].nazwa} – ${Z.ilosc(k.s, k.ile)} ${k.czarny ? `× ${Z.ZASADY.kontrakty.czarny.naTure} dostawy ` : ''}na turę`;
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
  // Dostawca nie wysłał towaru: płaci tę samą karę, co strona zrywająca kontrakt (część = jaka część dostawy nie dotarła)
  function karaDostawcy(stan, k, czesc = 1) {
    const K = Z.ZASADY.kontrakty, A = stan.narody[k.dla], D = stan.narody[k.od], kara = zaokr(Math.min(Math.max(0, D.skarb), K.kara * k.ile * k.cena * czesc));
    D.skarb = zaokr(D.skarb - kara); A.skarb = zaokr(A.skarb + kara);
    const rel = Math.round(K.relacjeZerwania * czesc); if (rel) Z.zmienRelacje(stan, k.dla, k.od, -rel);
    if (D.gracz === 'czlowiek') wpis(stan, `⚠ Brak dostawy dla: ${A.nazwa} (${Z.SUROWCE[k.s].nazwa}). Płacisz karę ${Z.kasa(kara)}, relacje −${rel}.`, 'dyplomacja', [k.od], k.od);
    return `kara od dostawcy +${Z.kasa(kara)}, relacje −${rel}`;
  }
  // Kolejna dostawa z kontraktu wyrusza do kupca (dotrze na początku jego następnej tury). Zwraca krótki opis do raportu.
  function dostawaKontraktu(stan, k) {
    const R = Z.ZASADY, K = R.kontrakty, N = stan.narody[k.dla], D = stan.narody[k.od], co = `${Z.SUROWCE[k.s].nazwa} (${D.nazwa})`;
    k.zostalo--;   // czas kontraktu biegnie także wtedy, gdy dostawa nie dotrze
    if (k.czarny) return dostawaPrzemytu(stan, k, co);
    if (k.wstrzymany) return `⏸ Kontrakt: ${co} – dostawca wstrzymał dostawy (nie płacisz).`;
    // sąsiad lądowy dostarcza koleją – blokady morskie go nie dotyczą; od wersji 18 także przez 1–2 kraje tranzytowe
    const trasa = Z.trasaLadowa(stan, k.od, k.dla), ladem = !!trasa;
    const blokTr = (trasa || []).filter(x => Z.blokujeTranzyt(stan, x, k.od) || Z.blokujeTranzyt(stan, x, k.dla));
    if (blokTr.length) {
      k.karyTr = k.karyTr || [];
      for (const x of blokTr.filter(x => !k.karyTr.includes(x))) { k.karyTr.push(x); Z.zmienRelacje(stan, x, k.od, -R.tranzyt.relacje); Z.zmienRelacje(stan, x, k.dla, -R.tranzyt.relacje); }
    }
    if (!ladem && Z.szlakZablokowany(stan, k.dla)) return `⛔ Kontrakt: ${co} – dostawa wstrzymana, twój szlak morski jest zablokowany (nie płacisz).`;
    let ile = k.ile, uwaga = '';
    if (Z.wrogowie(stan, k.od).length) { ile = Math.max(1, Math.ceil(ile * K.wojnaDostawcy)); uwaga = ' – dostawca prowadzi wojnę, przysyła mniej'; }
    if (Z.mocarstwo(stan, k.od)) {
      // mocarstwo sprzedaje z własnych magazynów
      ile = Math.min(ile, Math.floor(D.sur[k.s]));
      if (ile <= 0) {
        k.pusto = (k.pusto || 0) + 1; const kr = karaDostawcy(stan, k);
        if (k.pusto >= K.brakMax) { zakonczKontrakt(stan, k, `${D.nazwa} nie ma czego dostarczyć`); return `⚠ Kontrakt: ${co} – dostawca drugi raz nie miał towaru (${kr}), kontrakt wygasa.`; }
        return `⚠ Kontrakt: ${co} – dostawca nie ma towaru w magazynach, dostawa przepada (${kr}).`;
      }
      k.pusto = 0;
    }
    if (ile < k.ile) uwaga += ` – ${karaDostawcy(stan, k, 1 - ile / k.ile)}`;   // niepełna dostawa: kara za brakującą część
    const koszt = zaokr(ile * k.cena), drozej = !ladem && Z.blokadySurowcow(stan, k.dla).has(k.s);
    const clo = (drozej ? zaokr(koszt * (R.blokadaCena - 1)) : 0) + (blokTr.length ? zaokr(koszt * R.tranzyt.cena) : 0) + zaokr(koszt * K.clo, 100);
    if (N.skarb < koszt + clo) {
      k.brak = (k.brak || 0) + 1;
      if (k.brak >= K.brakMax) { const kara = zakonczKontrakt(stan, k, `${N.nazwa} nie płaci za dostawy`, k.dla); return `⚠ Kontrakt: ${co} – druga nieopłacona dostawa z rzędu, kontrakt zerwany (kara ${Z.kasa(kara)}, relacje −${K.relacjeZerwania}).`; }
      return `⚠ Kontrakt: ${co} – brak ${Z.kasa(koszt + clo)} na dostawę, surowiec nie przypłynie. Druga taka tura zerwie kontrakt.`;
    }
    k.brak = 0;
    N.skarb = zaokr(N.skarb - koszt - clo);
    rozdajClo(stan, trasa, koszt * K.clo);
    if (Z.mocarstwo(stan, k.od)) { D.sur[k.s] -= ile; D.skarb = zaokr(D.skarb + koszt); }
    else D.skarb = zaokr(D.skarb + koszt * K.zyskEksportera);
    if (drozej) { const blok = Z.blokujacy(stan, k.dla), c1 = zaokr(koszt * (R.blokadaCena - 1)); if (blok && stan.narody[blok].zyje && Z.SUROWCE[k.s].tony) stan.narody[blok].skarb = zaokr(stan.narody[blok].skarb + c1); }
    // kolej (dostawca – sąsiad lądowy) albo port (dostawa morska): szansa, że dotrze podwójna ilość bez dopłaty
    const szansa = ladem ? (R.kolej.dostawa[Z.poziomKolei(N)] || 0) + (Z.poziomKolei(N) ? Z.premiaDostawKolei(N) : 0) : (R.port.dostawa[Z.poziomPortu(stan, k.dla)] || 0);
    const podwojna = szansa > 0 && los(stan) < szansa;
    if (podwojna && !ladem) Z.zmienRelacje(stan, k.dla, k.od, R.port.relacje);
    N.dostawy.push({ s: k.s, ile: podwojna ? ile * 2 : ile, za: 1 + (drozej ? 1 : 0) + (blokTr.length ? R.tranzyt.tury : 0), k: k.id });
    return `📦 Kontrakt: ${co} – ${Z.ilosc(k.s, podwojna ? ile * 2 : ile)} w drodze, zapłacono ${Z.kasa(koszt + clo)} (w tym cło ${Math.round(K.clo * 100)}%)${podwojna ? ` (podwójna dostawa – ${ladem ? 'kolej' : 'port'})` : ''}${drozej ? ' (blokada: +50%, o turę dłużej)' : ''}${blokTr.length ? ` (tranzyt zablokowany: ${blokTr.map(x => stan.narody[x].nazwa).join(', ')} – +${Math.round(R.tranzyt.cena * 100)}%, o turę dłużej)` : ''}${uwaga}${k.zostalo > 0 ? `; zostało dostaw: ${k.zostalo}` : '; to ostatnia dostawa'}.`;
  }
  // Dostawa przemycana: bez cła, bez blokad i opóźnień; małe partie docierają od razu, większe w następnej turze
  function dostawaPrzemytu(stan, k, co) {
    const C = Z.ZASADY.kontrakty.czarny, N = stan.narody[k.dla], D = stan.narody[k.od];
    let ile = k.ile;
    if (Z.mocarstwo(stan, k.od)) ile = Math.min(ile, Math.floor(D.sur[k.s]));
    if (ile <= 0) return `⚠ Przemyt: ${co} – dostawca nie ma towaru, dostawa przepada.`;
    const koszt = zaokr(ile * k.cena);
    if (N.skarb < koszt) return `⚠ Przemyt: ${co} – brak ${Z.kasa(koszt)}, dostawa przepada.`;
    N.skarb = zaokr(N.skarb - koszt);
    if (Z.mocarstwo(stan, k.od)) { D.sur[k.s] -= ile; D.skarb = zaokr(D.skarb + koszt); }
    else D.skarb = zaokr(D.skarb + koszt * Z.ZASADY.kontrakty.zyskEksportera);
    const odRazu = ile <= C.odReki;
    if (odRazu) dodajSurowiec(stan, k.dla, k.s, ile); else N.dostawy.push({ s: k.s, ile, za: 1, k: k.id });
    return `🕶️ Przemyt: ${co} – ${Z.ilosc(k.s, ile)} ${odRazu ? 'już w magazynie' : 'w drodze'}, zapłacono ${Z.kasa(koszt)}; zostało dostaw: ${Math.max(0, k.zostalo)}.`;
  }
  // Co turę: czy świat wykrył przemyt? Wtedy kontrakt się kończy, a relacje obu państw z całą resztą świata spadają.
  function kontrolaPrzemytu(stan, k) {
    const C = Z.ZASADY.kontrakty.czarny, A = stan.narody[k.dla], B = stan.narody[k.od];
    if (los(stan) >= Z.wykryciePrzemytu(stan, k.dla)) return false;
    stan.kontrakty = stan.kontrakty.filter(x => x !== k);
    for (const x of Object.keys(stan.narody)) if (stan.narody[x].zyje) for (const y of [k.dla, k.od]) if (x !== k.dla && x !== k.od) Z.zmienRelacje(stan, x, y, -C.relacje);
    wpis(stan, `🕶️ Wykryto przemyt: ${B.nazwa} → ${A.nazwa} (${Z.SUROWCE[k.s].nazwa}). Kontrakt przepada, a relacje obu państw z resztą świata −${C.relacje}.`, 'wazne', [k.dla, k.od]);
    A.raport.push(`🕶️ Przemyt wykryty – kontrakt z państwem ${B.nazwa} przepada, relacje z resztą świata −${C.relacje}.`);
    return true;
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
    for (const k of stan.kontrakty) suma[k.od + '|' + k.s] = (suma[k.od + '|' + k.s] || 0) + naTure(k);
    for (const [kl, ile] of Object.entries(suma)) {
      const [od, s] = kl.split('|');
      let nadmiar = ile - ((pule[od] || {})[s] || 0);
      if (nadmiar <= 0) continue;
      for (const k of stan.kontrakty.filter(x => x.od === od && x.s === s).reverse()) { if (nadmiar <= 0) break; nadmiar -= naTure(k); zakonczKontrakt(stan, k, `${stan.narody[od].nazwa} nie ma już tego surowca na eksport`, od); }
    }
  }
  Z.szansaOperacji = function (stan, n, cel) {
    const N = poziomy(stan.narody[n]), C = poziomy(stan.narody[cel]);
    const wywiadSojuszu = stan.sojusze.length ? Z.ZASADY.sojusz.wywiad * Math.min(Z.ZASADY.sojusz.manewryMax, Z.sojusznicyTraktatowi(stan, cel).length) : 0;   // sojusznicy celu ostrzegają jego służby
    const siatki = stan.narody[cel].obiekty.reduce((a, o) => a + (o.siatka === n ? 1 : 0), 0);   // własne siatki agentów u celu pomagają
    return ogr(0.5 + (Z.zd(stan, n).tajneSzansa || 0) + 0.08 * (N.wywiadZ - C.wywiadW) + 0.02 * C.wplywy + 0.04 * siatki + 0.02 * (N.technologia - C.technologia) - wywiadSojuszu + perk(stan.narody[n], 'zwiad'), 0.1, 0.9);
  };
  Z.kosztFlagi = (stan, n, cel) => zaokr(Z.ZASADY.tajne.flaga * doplata(stan.narody[n]) * znizkaWywiadu(stan, n, cel));
  // cele nowych operacji tajnych (wersja 18): wskazane w a albo domyślne; { blad } gdy nie da się
  Z.celeOperacji = function (stan, n, cel, a) {
    const C = stan.narody[cel], w = {};
    if (a.rodzaj === 'cyber') {
      const el = C.obiekty.filter(o => (o.typ === 'elektrownia' || o.typ === 'atomowa') && !nieDziala(C, o)).sort((x, y) => (y.poz || 1) - (x.poz || 1))[0];
      w.co = a.co || (el ? 'elektrownia' : 'kolej');
      if (w.co === 'kolej' && !(Z.poziomKolei(C) > 0)) return { blad: `${C.nazwa} nie ma działającej kolei.` };
      if (w.co === 'elektrownia') { if (!el) return { blad: `${C.nazwa} nie ma działającej elektrowni.` }; w.obiekt = el; }
    } else if (a.rodzaj === 'werbunek') {
      w.typ = a.sprzet || Object.keys(C.sprzet || {}).filter(t => Z.SPRZET[t] && !Z.SPRZET[t].piechota && C.sprzet[t] > 0).sort((x, y) => C.sprzet[y] * Z.SPRZET[y].cena - C.sprzet[x] * Z.SPRZET[x].cena)[0];
      if (!w.typ || !(C.sprzet[w.typ] > 0) || Z.SPRZET[w.typ].piechota) return { blad: `${C.nazwa} nie ma takiego sprzętu.` };
    } else if (a.rodzaj === 'strajki') {
      w.miasto = a.miasto ? Z.miasto(stan, a.miasto) : Z.miasta(stan, cel).sort((x, y) => C.obiekty.filter(o => o.m === y.id && o.typ === 'firma').length - C.obiekty.filter(o => o.m === x.id && o.typ === 'firma').length)[0];
      if (!w.miasto || w.miasto.kto !== cel) return { blad: `Wybierz miasto państwa ${C.nazwa}.` };
      if (!C.obiekty.some(o => o.m === w.miasto.id && o.typ === 'firma')) return { blad: `${w.miasto.n}: w tym mieście nie ma firm.` };
    } else if (a.rodzaj === 'zamach') {
      if (poziomy(C).technologia - Z.ZASADY.tajne.zamach < minPoziom('technologia') - 1e-9) return { blad: `${C.nazwa} ma już za mało naukowców.` };
    } else if (a.rodzaj === 'magazyn') {
      w.s = a.s || Object.keys(C.sur).filter(x => C.sur[x] > 0).sort((x, y) => Math.min(Z.ZASADY.tajne.magazyn, C.sur[y]) * Z.SUROWCE[y].cena - Math.min(Z.ZASADY.tajne.magazyn, C.sur[x]) * Z.SUROWCE[x].cena)[0];
      if (!w.s || !(C.sur[w.s] > 0)) return { blad: `${C.nazwa} nie ma tego surowca w magazynach.` };
    } else if (a.rodzaj === 'dezinformacja') {
      w.wobec = a.wobec || Object.keys(stan.narody).filter(x => x !== n && x !== cel && stan.narody[x].zyje).sort((x, y) => Z.relacja(stan, cel, y) - Z.relacja(stan, cel, x))[0];
      if (!w.wobec || !zywy(stan, n, w.wobec) || w.wobec === cel) return { blad: 'Wskaż państwo, z którym cel ma się poróżnić.' };
    }
    return w;
  };
  // koszt operacji: w darmowym limicie zwykła cena, każda kolejna w tej turze droższa o 50%
  Z.kosztOperacji = function (stan, n, rodzaj, cel) {
    const N = stan.narody[n], ponad = Math.max(0, N.ops.length - Z.limitOperacji(stan, n) + 1);
    return zaokr(Z.OPERACJE[rodzaj].koszt * doplata(N) * (1 + Z.ZASADY.operacjaDoplata * ponad) * (Z.zd(stan, n).tajneRabat || 1) * znizkaWywiadu(stan, n, cel));
  };
  // szansa powodzenia nalotu / uderzenia rakietowego
  // Czego się spodziewać po działaniu, które przesuwa front: { ruch: przeciętny ruch frontu, szansa: szansa powodzenia (uderzenie pancerne) }
  Z.prognozaAtaku = function (stan, n, cel, rodzaj) {
    const A = Z.ATAKI[rodzaj], W = Z.ZASADY.wojna;
    if (!A || !Z.wWojnie(stan, n, cel)) return null;
    const sa = Z.silaNatarcia(stan, n, cel), sb = Z.silaObrony(stan, cel, n), r = sa / (sa + sb);
    if (rodzaj === 'ofensywa') return { ruch: Math.round((r - 0.5) * W.tempoOfensywy) };
    if (rodzaj === 'artyleria') return { ruch: Math.max(1, Math.round(2 + 10 * r)) };
    if (rodzaj === 'pancerne') { const szansa = ogr(r + Z.ZASADY.zbrojenia.techOperacje * (Z.techWojska(stan.narody[n]) - Z.techWojska(stan.narody[cel])), 0.15, 0.85); return { szansa, ruch: Math.round(szansa * 25 - (1 - szansa) * 8) }; }
    if (A.rodzaj) { const x = Z.silaRodzajuNaFroncie(stan, n, cel, A.rodzaj), y = Z.silaRodzajuNaFroncie(stan, cel, n, A.rodzaj); return { ruch: Math.round(ogr((x / (x + y) - 0.4) * 50, -10, 20)) }; }
    if (rodzaj === 'kontratak') { const p = Z.postep(stan, n, cel), s2 = Z.silaNaFroncie(stan, n, cel) * 1.3, o2 = Z.silaObrony(stan, cel, n) / Z.premiaObroncy(stan, cel, n) * Z.wyczerpanie(stan, cel, n); return { ruch: p >= 0 ? 0 : Math.min(-p, Math.max(0, Math.round((s2 / (s2 + o2) - 0.35) * W.tempoOfensywy * 0.85))) }; }
    return null;
  };
  // przewaga w rodzaju wojsk (log2 stosunku sił; +1 = dwa razy silniej) – do szans operacji
  const przewagaRodzaju = (stan, n, cel, k) => Math.log2((Z.silaRodzaju(stan, n, k, cel) + 0.1) / (Z.silaRodzaju(stan, cel, k, n) + 0.1));
  // obrona powietrzna: myśliwce i baterie przeciwlotnicze celu
  Z.obronaPowietrzna = (stan, n) => (mysliwce(stan.narody[n]) + 2 * Z.ileSprzetu(stan.narody[n], 'patriot') * Z.SPRZET.patriot.moc) / Z.ZASADY.zbrojenia.norma;
  // naloty (bombowce przeciw myśliwcom i obronie przeciwlotniczej celu) i uderzenia rakietowe (wyrzutnie przeciw wyrzutniom)
  Z.szansaAtaku = function (stan, n, cel, rodzaj) {
    const T = Z.ZASADY.zbrojenia.techOperacje * (Z.techWojska(stan.narody[n]) - Z.techWojska(stan.narody[cel])) + ((Z.zd(stan, n).ataki || {}).szansa || 0);
    if (rodzaj === 'uderzenie') return ogr(0.6 + T, 0.15, 0.9);
    const lot = Z.silaRodzaju(stan, n, 'lotnictwo', cel);
    return ogr(0.55 + T - (Z.karaPogody ? Z.karaPogody(stan, n, cel, 'lot') : 0) + 0.12 * Math.log2((lot + 0.1) / (Z.obronaPowietrzna(stan, cel) + 0.1)), 0.15, 0.9);
  };
  // operacje specjalne: szansa zależy od przewagi w tym rodzaju wojsk, który je wykonuje
  Z.szansaSpecjalnej = function (stan, n, cel, rodzaj) {
    const S = Z.SPECJALNE[rodzaj];
    if (S.pewna) return 1;
    if (S.szansa) return S.szansa;
    if (rodzaj === 'zrzut' && (!cel || !stan.narody[cel])) return 0.6;   // bez wskazanego oblegającego – szansa wyjściowa
    if (rodzaj === 'zrzut') return ogr(0.6 + 0.12 * Math.log2((Z.silaRodzaju(stan, n, 'lotnictwo') + 0.1) / (Z.silaRodzaju(stan, cel, 'lotnictwo') + 0.1)), 0.15, 0.9);   // cel = oblegający
    if (!cel || !stan.narody[cel]) return 1;
    const esk = (rodzaj === 'konwoj' || rodzaj === 'blokada') && Z.eskorta(stan, cel) ? Z.ZASADY.specjalne18.eskorta : 1;   // eskorta konwojów celu
    const f35 = rodzaj === 'zwiad' && Z.ileSprzetu(stan.narody[n], 'f35') > 0 ? 0.05 : 0;   // F-35: mały bonus do zwiadu
    const przewaga = rodzaj === 'bombowce' ? Math.log2((Z.silaRodzaju(stan, n, 'lotnictwo', cel) + 0.1) / (Z.obronaPowietrzna(stan, cel) + 0.1)) : przewagaRodzaju(stan, n, cel, S.rodzaj);
    return esk * ogr(0.6 + 0.12 * przewaga + Z.ZASADY.zbrojenia.techOperacje * (Z.techWojska(stan.narody[n]) - Z.techWojska(stan.narody[cel])) + f35 + ((Z.zd(stan, n).ataki || {}).szansa || 0), 0.15, 0.9);
  };
  // sprzęt operacji: pierwsza spełniona lista z „alt” (albo pierwsza, gdy żadna), inaczej „wym”
  // wymagany sprzęt operacji; alt = do wyboru (pokaz siły: czołgi tylko przez granicę lądową, za morzem – okręty)
  Z.wymOperacji = function (stan, n, S, cel) {
    if (!S.alt) return S.wym;
    const lista = cel && stan.narody[cel] && !Z.frontLadowy(stan, n, cel) ? S.alt.filter(w => w.typy.some(t => Z.SPRZET[t] && Z.SPRZET[t].kat !== 'wojsko')) : S.alt;
    return lista.find(w => !Z.brakSprzetu(stan, n, w)) || lista[0] || S.alt[0];
  };
  // ---- Sprzęt: wymagania operacji, straty ---------------------------------------------------
  // ile sztuk z listy wymagań ma państwo (piechota w tysiącach żołnierzy)
  Z.maSprzetu = (stan, n, wym) => (wym ? wym.typy.reduce((a, t) => a + Z.ileSprzetu(stan.narody[n], t), 0) : Infinity);
  Z.brakSprzetu = function (stan, n, wym) {
    if (!wym || Z.maSprzetu(stan, n, wym) >= wym.ile) return null;
    return `Brakuje sprzętu: potrzeba ${wym.ile} szt. (${wym.typy.map(t => Z.nazwaSprzetu(stan, t)).join(' / ')}), masz ${Z.maSprzetu(stan, n, wym)}.`;
  };
  // Niszczy część sprzętu państwa: rodzaj wojsk (kat) albo lista typów; czesc = ułamek każdej pozycji (los zaokrągla).
  // Wsparcie techniczne (M88) zmniejsza straty sprzętu lądowego. Zwraca opis strat albo ''.
  function stracSprzet(stan, n, kat, czesc, typy) {
    const N = stan.narody[n], Rz = Z.ZASADY.zbrojenia, stracone = [];
    const pojazdy = (N.sprzet.abrams || 0) + (N.sprzet.bradley || 0) + (N.sprzet.stryker || 0) + (N.sprzet.m109 || 0);
    const lad = kat === 'wojsko' || (!!typy && typy.every(t => Z.SPRZET[t] && Z.SPRZET[t].kat === 'wojsko'));
    const naprawy = lad && pojazdy ? Math.min(0.4, 2 * (N.sprzet.m88 || 0) / pojazdy) : 0;
    for (const [typ, ile] of Object.entries(N.sprzet || {})) {
      const S = Z.SPRZET[typ];
      if (!S || !ile || (typy ? !typy.includes(typ) : S.kat !== kat)) continue;
      const x = ile * czesc * (1 - naprawy), q = Math.min(ile, Math.floor(x) + (los(stan) < x - Math.floor(x) ? 1 : 0));
      if (q > 0) { dodajSprzet(N, typ, -q); stracone.push(`${q}× ${Z.nazwaSprzetu(stan, typ)}`); }
    }
    return stracone.join(', ');
  }
  Z.stracSprzet = stracSprzet;
  // nieudana operacja: z pewną szansą ginie jedna sztuka (albo ćwierć wymaganej liczby) najliczniejszego użytego sprzętu
  function stratyOperacji(stan, n, wym) {
    const N = stan.narody[n];
    if (!wym || los(stan) >= Math.max(0.2, Z.ZASADY.zbrojenia.stratyOperacji - 0.04 * Math.max(0, Z.techWojska(N)))) return '';   // lepsza technologia wojska – mniejsze straty
    const typ = wym.typy.filter(t => !Z.SPRZET[t].piechota && (N.sprzet[t] || 0) > 0).sort((a, b) => N.sprzet[b] - N.sprzet[a])[0];
    if (!typ) return '';
    const q = Math.min(N.sprzet[typ], Math.max(1, Math.ceil(wym.ile / 4)));
    dodajSprzet(N, typ, -q);
    return `${q}× ${Z.nazwaSprzetu(stan, typ)}`;
  }

  // ---- Produkcja sprzętu: fabryki zbrojeniowe, zamówienia, import ---------------------------
  // moc produkcji fabryk danego typu na turę (×10 mln $) i najlepszy poziom (do rabatu)
  Z.mocProdukcji = (stan, n, fab) => { const N = stan.narody[n]; return N.bud[fab] ? Z.BUDYNKI[fab].fabryka * mocTypu(N, fab) * (1 + perk(N, 'fabryki')) * (zdN(N).fabryki || 1) * (N.gw && fab !== 'koszary' ? 1 + Z.ZASADY.gospodarkaWojenna.produkcja : 1) * (Z.armiaNaStart(stan, n) ? 1 + Z.ZASADY.startArmii.produkcja : 1) * (1 + Z.premiaZajetych(stan, n)) : 0; };
  Z.armiaNaStart = (stan, n) => stan.runda <= Z.ZASADY.startArmii.tury && Z.mocarstwo(stan, n);   // początek gry: tańsza armia
  // zajęte terytoria (satelita liczy się za pół) powiększają zaplecze zbrojeniowe: więcej fabryk każdego rodzaju i większa ich moc
  Z.zajeteTerytoria = (stan, n) => { let ile = 0; for (const t of Object.values(stan.t)) if (t.w === n && t.r !== n) ile++; for (const x of stan.satelity || []) if (x.p === n && stan.narody[x.s].zyje) ile += Z.ZASADY.zajete.satelita; return ile; };
  Z.premiaZajetych = (stan, n) => Math.min(Z.ZASADY.zajete.mocMax, Z.ZASADY.zajete.moc * Z.zajeteTerytoria(stan, n));
  // ile budynków tego rodzaju może mieć państwo (undefined = bez limitu)
  Z.limitBudynku = (stan, n, typ) => { const B = Z.BUDYNKI[typ], R = Z.ZASADY.zajete; return !B.max || !B.fabryka ? B.max : Math.max(B.max, Math.min(R.fabrykMax, B.max + Math.floor(Z.zajeteTerytoria(stan, n) / R.naFabryke))); };
  Z.poziomFabryki = (stan, n, fab) => { const N = stan.narody[n]; if (!N.bud[fab]) return 0; let p = 1; for (const o of N.obiekty) if (o.typ === fab) p = Math.max(p, o.poz || 1); return p; };
  // cena jednej sztuki u producenta (z rabatem za poziom fabryki); kupiec: import drożej, zdolność „armia” taniej
  Z.cenaSprzetu = function (stan, n, typ, od) {
    const S = Z.SPRZET[typ], P = od || n, Rz = Z.ZASADY.zbrojenia;
    if (!S) return null;
    const rabat = Rz.rabaty[Z.poziomFabryki(stan, P, S.fab)] || 0, zd = zdN(stan.narody[n]), N = stan.narody[n], obcy = !!od && od !== n;
    return Math.round(S.cena * (1 - rabat) * (obcy ? Rz.import * (1 + Z.ZASADY.kontrakty.clo) : N.gw && !S.piechota ? 1 - Z.ZASADY.gospodarkaWojenna.rabat : 1) * (Z.armiaNaStart(stan, n) ? 1 - Z.ZASADY.startArmii.cena : 1) * (1 - perk(N, S.piechota ? 'rekrut' : 'sprzet')) * ((zd.rabatSprzetu || {})[S.kat] || 1) * 10000) / 10000;
  };
  // surowce potrzebne do zamówienia
  Z.surowceZamowienia = function (typ, wartosc) {
    const S = Z.SPRZET[typ], Rz = Z.ZASADY.zbrojenia, sur = {};
    if (S && S.piechota) { const r = Math.ceil(wartosc / S.cena * Z.ZASADY.ropaRekruta - 1e-9); if (r > 0) sur.ropa = r; return sur; }   // rekruci: ropa na transport
    if (!S) return sur;
    if (Rz.stal.fabryki.includes(S.fab)) { const x = Math.ceil(wartosc * Rz.stal.ile - 1e-9); if (x > 0) sur.stal = x; return sur; }
    for (const [s, q] of Object.entries(Rz.surowce[S.grupa === 'opl' ? 'opl' : S.kat] || {})) { const x = Math.ceil(wartosc * q - 1e-9); if (x > 0) sur[s] = x; }
    return sur;
  };
  Z.kosztZamowienia = function (stan, n, typ, ile, od) {
    const c = Z.cenaSprzetu(stan, n, typ, od);
    if (c === null || !(ile > 0)) return null;
    const pieniadze = zaokr(c * ile * doplata(stan.narody[n]), 100);
    return { pieniadze, sur: Z.surowceZamowienia(typ, Z.SPRZET[typ].cena * ile), cena: c };
  };
  // kto sprzeda kupcowi n sprzęt danego typu: państwa z taką fabryką, wystawioną ofertą, dobrymi relacjami i bez wojny
  Z.sprzedawcy = function (stan, n, typ) {
    const S = Z.SPRZET[typ], R = Z.ZASADY.zbrojenia;
    if (!S || S.piechota) return [];
    return Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && stan.narody[x].bud[S.fab] > 0 && (stan.narody[x].oferta || {})[S.fab] && Z.znaTechnologie(stan, x, typ)
      && !Z.wWojnie(stan, n, x) && (Z.relacja(stan, n, x) >= R.importRelacje || Z.wSojuszu(stan, n, x)));
  };
  // czy państwo zna technologię sprzętu (poziom technologii wojska ≥ SPRZET.tech) – tylko wtedy produkuje go we własnych fabrykach
  Z.wymaganaTechnologia = typ => (Z.SPRZET[typ] && Z.SPRZET[typ].tech) || 0;
  Z.znaTechnologie = (stan, n, typ) => Z.techWojska(stan.narody[n]) >= Z.wymaganaTechnologia(typ) - 1e-9;
  // technologia wojska do pokazania („poziom 4,25”)
  Z.fmtTw = x => 'poziom ' + liczba(x, 2);
  // ile tur potrwa produkcja kolejki fabryki danego typu (przybliżenie do pokazania)
  Z.czasProdukcji = function (stan, prod, fab, dodatkowo = 0) {
    const moc = Z.mocProdukcji(stan, prod, fab);
    if (!moc) return null;
    const praca = stan.narody[prod].produkcja.filter(z => Z.SPRZET[z.typ].fab === fab).reduce((a, z) => a + z.zostalo * Z.SPRZET[z.typ].cena - (z.postep || 0), 0) + dodatkowo;
    return Math.max(1, Math.ceil(praca / moc - 1e-9));
  };
  // Co turę (na początku tury producenta) fabryki pracują nad kolejką: gotowe sztuki od razu trafiają do zamawiającego.
  // Fabryka bez zamówień nic nie robi; zamówienie czeka, dopóki nie stanie fabryka danego typu.
  function produkuj(stan, n) {
    const N = stan.narody[n];
    N.pracowaly = [];   // fabryki, które w tej turze pracowały (większy PKB – Z.pkbFabryki)
    if (!N.produkcja.length) return;
    const moce = {};
    for (const z of N.produkcja) {
      const S = Z.SPRZET[z.typ];
      if (moce[S.fab] === undefined) moce[S.fab] = Z.mocProdukcji(stan, n, S.fab);
      if (!(moce[S.fab] > 0)) continue;
      if (!N.pracowaly.includes(S.fab)) N.pracowaly.push(S.fab);
      z.postep = zaokr((z.postep || 0) + moce[S.fab], 1000);
      moce[S.fab] = 0;
      const gotowe = Math.min(z.zostalo, Math.floor(z.postep / S.cena + 1e-9));
      if (gotowe <= 0) continue;
      z.postep = zaokr(z.postep - gotowe * S.cena, 1000); z.zostalo -= gotowe;
      const K = stan.narody[z.dla];
      if (K && K.zyje) {
        if (S.piechota) { dodajUlamek(K, 'wojsko', gotowe / Z.DZIALY.wojsko.jedn.krok); zmienLudnosc(stan, z.dla, -gotowe); }   // rekruci ubywają z ludności miast
        else dodajSprzet(K, z.typ, gotowe);
        const tekst = `🏭 Gotowe: ${gotowe}× ${Z.nazwaSprzetu(stan, z.typ)}${z.dla !== n ? ` (zamówienie z fabryk: ${N.nazwa})` : ''}${z.zostalo > 0 ? ` – zostało ${z.zostalo}` : ''}.`;
        if (z.dla === n) N.raport.push(tekst); else if (K.gracz === 'czlowiek') wpis(stan, tekst, 'info', [z.dla], z.dla);
      }
      // nadwyżka mocy z ukończonego zamówienia przechodzi na następne w kolejce tej fabryki
      if (z.zostalo <= 0) moce[S.fab] = z.postep;
    }
    N.produkcja = N.produkcja.filter(z => z.zostalo > 0 && stan.narody[z.dla] && stan.narody[z.dla].zyje);
  }
  Z.produkuj = produkuj;
  Z.kosztSpecjalnej = (stan, n, rodzaj) => ({ pieniadze: zaokr(Z.SPECJALNE[rodzaj].koszt * doplata(stan.narody[n]) * ((Z.zd(stan, n).ataki || {}).cena || 1)), sur: Z.SPECJALNE[rodzaj].sur });
  // ochrona prewencyjna: aktywne tarcze (do której tury działają) i cena następnej
  Z.tarcze = (stan, n) => (stan.narody[n].tarcze || []).filter(d => d >= stan.runda).sort((a, b) => a - b);
  Z.kosztOchrony = (stan, n) => zaokr(Z.ZASADY.ochrona.koszt * (1 + Z.ZASADY.ochrona.wzrost * Z.tarcze(stan, n).length) * doplata(stan.narody[n]));
  Z.wglad = (stan, n, cel) => ((stan.narody[n].wglad || {})[cel] || 0) >= stan.runda;
  // ten sam atak kilka razy w turze: każdy następny droższy (ZASADY.wojna.powtorzenie), najwyżej „powtorzen” razy
  Z.ileAtakow = (stan, n, klucz) => ((stan.narody[n].ataki || []).filter(x => x === klucz)).length;
  const zaKolejny = (stan, n, klucz) => 1 + Z.ZASADY.wojna.powtorzenie * Z.ileAtakow(stan, n, klucz);
  Z.kosztAtaku = (stan, n, rodzaj, cel) => ({ pieniadze: zaokr(Z.ATAKI[rodzaj].koszt * doplata(stan.narody[n]) * ((Z.zd(stan, n).ataki || {}).cena || 1) * (cel ? zaKolejny(stan, n, rodzaj + ':' + cel) : 1)), sur: Z.ATAKI[rodzaj].sur });
  // wartość złota w banku przy sprzedaży
  Z.wartoscBanku = (stan, n, ile) => { const B = stan.narody[n].bank || { ile: 0, premia: 0 }; return zaokr((ile === undefined ? B.ile : ile) * Z.cenaSprzedazy(stan, n, 'zloto') * (1 + B.premia)); };
  Z.kryzys = stan => (stan.kryzys ? Object.assign({ zostalo: stan.kryzys.do - stan.runda }, Z.KATASTROFY.globalne[stan.kryzys.typ], stan.kryzys) : null);
  // cena sprzedaży jednej jednostki surowca i koszt mobilizacji (zależą od zdolności państwa)
  // (rynek: wspólny dla świata mnożnik ceny – spada przy każdej sprzedanej porcji, co rundę wraca)
  // (stan.rynek: obniżka po sprzedanych porcjach, wraca co rundę; stan.ceny: światowa cena zależna od popytu – js/gospodarka.js)
  const obnizka = (stan, s) => ((stan.rynek || {})[s] === undefined ? 1 : stan.rynek[s]);
  Z.cenaSwiata = (stan, s) => (stan.ceny || {})[s] || 1;
  Z.cenaRynkowa = (stan, s) => obnizka(stan, s) * Z.cenaSwiata(stan, s);
  Z.cenaSprzedazy = (stan, n, s) => Z.SUROWCE[s].cena * Math.max(Z.SUROWCE[s].sprzedaz || Z.ZASADY.sprzedaz, Z.zd(stan, n).sprzedaz || 0)
    * (s === 'zloto' ? (kryzysU(stan, n) && stan.kryzys.typ === 'krachZlota' ? 0.7 : 1) * (1 + perk(stan.narody[n], 'zloto')) : 1) * Z.cenaRynkowa(stan, s);
  // ile porcji surowca państwo może jeszcze sprzedać w tej turze
  Z.limitPorcji = (stan, n) => Z.ZASADY.rynek.naTure + Z.zRozmiaru(stan, n, 'porcje');
  Z.porcjeDoSprzedazy = (stan, n, s) => { const N = stan.narody[n], x = (N.sprzedaz || {})[s]; return Z.limitPorcji(stan, n) - (x && x.r === stan.runda ? x.ile : 0); };
  // sprzedaż „porcje” porcji po kolei: każda po cenie z chwili sprzedaży, potem cena spada (zmienia stan.rynek, gdy zmien)
  function sprzedazPorcji(stan, n, s, porcje, zmien) {
    const R = Z.ZASADY.rynek;
    let kw = 0, c = obnizka(stan, s);
    for (let i = 0; i < porcje; i++) { kw += R.porcja * Z.cenaSprzedazy(stan, n, s) / obnizka(stan, s) * c; c = Math.max(R.min, Math.round((c - R.spadek) * 1000) / 1000); }
    if (zmien) { stan.rynek = stan.rynek || {}; stan.rynek[s] = c; }
    return zaokr(kw);
  }
  Z.wartoscSprzedazy = (stan, n, s, porcje) => sprzedazPorcji(stan, n, s, porcje, false);
  Z.kosztMobilizacji = (stan, n) => ({ pieniadze: 0, sur: Z.zd(stan, n).darmowaMobilizacja ? {} : Z.ZASADY.mobilizacja.sur });
  // przeciw = napastnik; kto ma u obrońcy bazy (koncesja wojskowa), przeciw temu obrońca nie ma zwykłej premii
  Z.premiaObroncy = (stan, n, przeciw) => (przeciw && Z.maBazy(stan, przeciw, n) ? 1 : (Z.zd(stan, n).obronca || Z.ZASADY.wojna.obronca) + (Z.krajGorski(stan, przeciw) ? 0 : Z.zd(stan, n).gory || 0)) + Z.ZASADY.glowicaObrona * Math.min(Z.ZASADY.atom.glowica.nietykalny, stan.narody[n].glowice || 0);
  // ---- atom (wersja 18) ----
  // 5 głowic: państwa nie da się pokonać (ziemia nie przechodzi, nie zostanie satelitą)
  Z.nietykalny = (stan, n) => (stan.narody[n].glowice || 0) >= Z.ZASADY.atom.glowica.nietykalny;
  // dawne epoki: elektrownia atomowa i głowice dopiero od pewnej technologii wojska (1936: 5, 1914 i 1945: „atom” w scenariuszu)
  Z.atomOd = stan => (Z.scen(stan).atom !== undefined ? Z.scen(stan).atom : Z.epoka(stan) === '1936' ? Z.ZASADY.atom.tech1936 : null);
  function blokadaAtomu(stan, n, typ) {
    const B = Z.BUDYNKI[typ];
    if (B && B.odRoku && stan.rok < B.odRoku) return `${B.nazwa}: dopiero od ${B.odRoku} roku.`;
    if (typ !== 'atomowa' && typ !== 'glowica') return null;
    const od = Z.atomOd(stan);
    if (od !== null && Z.techWojska(stan.narody[n]) < od - 1e-9) return `W tej epoce atom wymaga technologii wojska na poziomie ${od} (masz ${Z.fmtTw(Z.techWojska(stan.narody[n]))}).`;
    return null;
  }
  Z.blokadaAtomu = (stan, n, typ) => blokadaAtomu(stan, n, typ);
  // najwyższy poziom działającej elektrowni atomowej
  Z.poziomAtomu = (stan, n) => stan.narody[n].obiekty.reduce((a, o) => (o.typ === 'atomowa' && !o.stoi ? Math.max(a, o.poz || 1) : a), 0);
  // mat = ile materiału z elektrowni w trybie wojskowym zabierze (js/atom.js); wtedy taniej, szybciej i z mniejszą ilością uranu
  Z.kosztGlowicy = (stan, n) => { const M0 = Z.ZASADY.atom.material, mat = ((stan.narody[n].at || {}).mat || 0) >= M0.glowica ? M0.glowica : 0; return { pieniadze: zaokr((mat ? M0.cena : 1) * Z.ZASADY.atom.glowica.koszt * doplata(stan.narody[n]) * (Z.mnoznikCenBroni ? Z.mnoznikCenBroni(stan, n) : 1)), sur: mat ? { uran: M0.uran } : Z.ZASADY.atom.glowica.sur, tury: mat ? M0.tury : Z.ZASADY.atom.glowica.tury, mat }; };
  // czy można zacząć nową głowicę (null = można)
  Z.bladGlowicy = function (stan, n) {
    const G = Z.ZASADY.atom.glowica, N = stan.narody[n];
    const ba = blokadaAtomu(stan, n, 'glowica');
    if (ba) return ba;
    if (Z.poziomAtomu(stan, n) < G.poziom) return `Głowice powstają w elektrowni atomowej na poziomie co najmniej ${G.poziom}.`;
    if ((N.glowice || 0) + (N.glowiceW || []).length >= G.max) return `Najwyżej ${G.max} głowic jądrowych (razem z tymi w produkcji).`;
    return null;
  };
  // szansa awarii reaktora na turę (na jedną elektrownię atomową)
  Z.szansaAwarii = (stan, n) => { const A = Z.ZASADY.atom.awaria; return Math.max(A.min, A.szansa - A.zaTech * Math.max(0, Z.techWojska(stan.narody[n]))); };
  // awaria reaktora: elektrownia znika, skażenie (ludność kraju i sąsiadów maleje przez kilka tur), poparcie w dół
  // ---- Sabotaż budynku, odbudowa, sprzedaż (wersja 18) ----
  // ile pieniędzy włożono w budynek: cena budowy (poziom 1) i rozbudowy do jego poziomu – bez narzutu korupcji i bez surowców
  Z.wlozoneWBudynek = function (typ, poz) {
    const B = Z.BUDYNKI[typ], R = Z.ZASADY.rozbudowa, P = R.poziomy;
    let w = B.koszt * P[1];
    for (let k = 1; k < (poz || 1); k++) w += B.koszt * (P[k + 1] - P[k]) * R.cena * (B.rozbudowa || 1);
    return w;
  };
  Z.cenaSprzedazyBudynku = (stan, n, i) => { const o = stan.narody[n].obiekty[i]; return o ? zaokr(Z.ZASADY.sabotaz.sprzedaz * (Z.wlozoneWBudynek(o.typ, o.poz) + (o.fuz ? Z.wlozoneWBudynek(o.typ, o.fuz.p) : 0))) : null; };
  // ---- Fuzja firm (ZASADY.fuzja): dwie firmy z jednego miasta stają się jedną ----
  // powód, dla którego firma nr i nie może wejść w fuzję (null = może)
  const bladFirmyFuzji = function (stan, n, i) {
    const N = stan.narody[n], o = N.obiekty[i], m = o && o.m && !o.poza ? Z.miasto(stan, o.m) : null;
    if (!o || o.typ !== 'firma') return 'Łączyć można tylko firmy.';
    if (o.wl || !m || m.kto !== n || m.wl) return 'Ta firma stoi na zajętej ziemi – nie można jej połączyć.';
    if (o.fuz) return 'Ta firma powstała już z fuzji – nie można jej połączyć drugi raz.';
    if (nieDziala(N, o)) return 'Ta firma stoi – najpierw musi pracować.';
    if (m.okr) return `${m.n}: miasto jest okrążone.`;
    return null;
  };
  Z.bladFuzji = function (stan, n, i, j) {
    const N = stan.narody[n];
    if (i === j) return 'Wybierz dwie różne firmy.';
    const b = bladFirmyFuzji(stan, n, i) || bladFirmyFuzji(stan, n, j);
    return b || (N.obiekty[i].m !== N.obiekty[j].m ? 'Obie firmy muszą stać w tym samym mieście.' : null);
  };
  // z kim firma nr i może się połączyć: numery budynków, od najlepszych
  Z.partnerzyFuzji = (stan, n, i) => (bladFirmyFuzji(stan, n, i) ? [] : stan.narody[n].obiekty.map((o, j) => j).filter(j => !Z.bladFuzji(stan, n, i, j)).sort((a, b) => (stan.narody[n].obiekty[b].poz || 1) - (stan.narody[n].obiekty[a].poz || 1) || a - b));
  Z.kosztFuzji = (stan, n, i, j) => { const N = stan.narody[n]; return zaokr(Z.ZASADY.fuzja.koszt * (Z.pkbObiektu(stan, n, N.obiekty[i]) + Z.pkbObiektu(stan, n, N.obiekty[j])) * doplata(N)); };
  Z.kosztOdbudowy = (stan, n, i) => { const N = stan.narody[n], o = N.obiekty[i]; return o ? zaokr(Z.ZASADY.sabotaz.odbudowa * Z.wartoscBudynku(o.typ, o.poz) * doplata(N)) : null; };
  // cel sabotażu: znany obiekt { typ, p } (ze zwiadu budynków), miasto + rodzaj budynku, albo losowy budynek
  Z.celSabotazu = function (stan, cel, a) {
    const C = stan.narody[cel];
    if (a.obiekt && a.obiekt.p) return C.obiekty.find(o => o.typ === a.obiekt.typ && o.p && odleglosc(o.p, a.obiekt.p) < 0.01) || null;
    if (a.miasto) { const w = C.obiekty.filter(o => o.m === a.miasto && (!a.bud || o.typ === a.bud)); return w.length ? wybierz(stan, w) : null; }
    return C.obiekty.length ? wybierz(stan, C.obiekty) : null;
  };
  function sabotujObiekt(stan, n, o) {
    const C = stan.narody[n], R = Z.ZASADY.sabotaz, B = Z.BUDYNKI[o.typ];
    if (o.typ === 'atomowa' && los(stan) < Z.awariaPoSabotazu(o)) { awariaReaktora(stan, n, o, 'sabotaż'); return 'elektrownia atomowa – awaria reaktora!'; }
    let r = los(stan), k = 1;
    for (let j = 0; j < R.poziomy.length; j++) { if (r < R.poziomy[j]) { k = j + 1; break; } r -= R.poziomy[j]; }
    const poz = (o.poz || 1) - k;
    if (poz < 1) {
      C.obiekty.splice(C.obiekty.indexOf(o), 1); zdejmijBudynek(C, o.typ, o.s);
      synchronizuj(stan, n);
      return `${B.nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)}) zniszczony doszczętnie`;
    }
    o.poz = poz; o.sab = 1; delete o.naprawa;
    synchronizuj(stan, n);
    return `${B.nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)}) stoi i traci ${k} ${k === 1 ? 'poziom' : 'poziomy'} – zostaje poziom ${poz}`;
  }
  function awariaReaktora(stan, n, o, powod) {
    const N = stan.narody[n], A = Z.ZASADY.atom.awaria, i = N.obiekty.indexOf(o);
    if (i < 0) return;
    N.obiekty.splice(i, 1); zdejmijBudynek(N, 'atomowa');
    N.skazenie = (N.skazenie || []).concat({ ile: A.kraj, do: stan.runda + A.turyKraj });
    for (const x of Z.sasiedniNarody(stan, n)) if (stan.narody[x] && stan.narody[x].zyje) stan.narody[x].skazenie = (stan.narody[x].skazenie || []).concat({ ile: A.sasiedzi, do: stan.runda + A.turySasiedzi, od: n });
    N.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, N.d.stabilnosc - A.poparcie);
    wpis(stan, `☢️ Awaria reaktora: ${N.nazwa} (${Z.nazwaT(stan, o.t)})${powod ? ' – ' + powod : ''}. Elektrownia atomowa zniszczona, skażenie: ludność kraju −${Math.round(A.kraj * 100)}% na turę przez ${A.turyKraj} tur, u sąsiadów −${Math.round(A.sasiedzi * 100)}% przez ${A.turySasiedzi} tury; poparcie −${A.poparcie * 5}%.`, 'wazne', [n]);
    synchronizuj(stan, n);
  }
  // początek tury: skażenie zabiera ludność
  function skazenie(stan, n) {
    const N = stan.narody[n];
    if (!(N.skazenie || []).length) return;
    N.skazenie = N.skazenie.filter(x => x.do >= stan.runda);
    const ile = N.skazenie.reduce((a, x) => a + x.ile, 0);
    if (ile > 0) { const lud = Z.ludnosc(stan, n); zmienLudnosc(stan, n, -lud * ile); N.raport.push(`☢️ Skażenie: ludność −${Z.liczba(lud * ile)} tys.`); }
  }
  // dofinansowanie uczelni i szkół, które trwa (albo null)
  Z.pakiet = (stan, n) => { const p = stan.narody[n].pakiet; return p && p.do >= stan.runda ? p : null; };
  // stan działu razem z „ułamkiem kroku” (np. Mosad: 520 agentów między 500 a 600)
  Z.fmtStan = (stan, n, k, krotko) => Z.fmtDzial(k, stan.narody[n].d[k] + ((stan.narody[n].ul || {})[k] || 0), krotko);
  Z.limitOperacji = (stan, n) => 1 + Z.zRozmiaru(stan, n, 'operacje') + Math.floor(Math.max(0, stan.narody[n].d.wywiadZ) / 3);

  // Każdy atak na państwo przechodzi tędy: zapamiętujemy, że było celem, i – jeśli ma ochronę prewencyjną –
  // jest szansa (Z.szansaOchrony – zależy od kontrwywiadu), że atak zostanie odparty; dopiero wtedy tarcza się zużywa. Zwraca true, gdy odparty.
  // ---- Zwiady i raporty wywiadu (wersja 18) ----
  // Człowiek bez zwiadu widzi tylko dane jawne; raport z zwiadu to obraz z danej tury z błędem ±10–20%.
  // N.raporty[cel][rodzaj] = { r: tura, d: dane }; budynki: N.raporty[cel].budynki = [{ r, obszar, d: { lista } }] (ostatnie 6 obszarów).
  Z.ZWIADY = {
    wojsko:      { nazwa: 'Wojsko', ikona: '🪖', opis: 'siła, żołnierze, sprzęt, technologia wojska, głowice' },
    gospodarka:  { nazwa: 'Gospodarka', ikona: '💰', opis: 'PKB, dochód, skarbiec, zapasy i wydobycie surowców' },
    technologia: { nazwa: 'Technologia', ikona: '🔬', opis: 'naukowcy, technologia wojska, laboratoria, poziom atomu' },
    dyplomacja:  { nazwa: 'Dyplomacja i wywiad', ikona: '🤝', opis: 'placówki, agenci, kontrwywiad i zadania' },
    stabilnosc:  { nazwa: 'Stabilność', ikona: '⚖️', opis: 'poparcie, korupcja i obce siatki' },
    budynki:     { nazwa: 'Budynki', ikona: '🏭', opis: 'budynki w wybranym mieście albo w kole wokół wskazanego punktu' }
  };
  Z.limitZwiadow = (stan, n) => Z.ZASADY.zwiady.limit + Math.floor(Z.wartoscDzialu('wywiadZ', poziomy(stan.narody[n]).wywiadZ) / Z.ZASADY.zwiady.agentow);
  Z.zwiadyTeraz = (stan, n) => { const z = stan.narody[n].zw; return z && z.r === stan.runda ? z.ile : 0; };
  Z.szansaZwiadu = (stan, n, cel) => { const R = Z.ZASADY.zwiady, p = Z.placowka(stan, n, cel); return ogr(R.szansa + (p ? Z.ZASADY.placowki.gospodarz[p.rodzaj].zwiad : 0) + R.zaPoziom * (poziomy(stan.narody[n]).wywiadZ - poziomy(stan.narody[cel]).wywiadW) + perk(stan.narody[n], 'zwiad'), R.min, R.max); };
  Z.kosztZwiadu = (stan, n, rodzaj, cel) => zaokr(Z.ZASADY.zwiady.ceny[rodzaj] * doplata(stan.narody[n]) * znizkaWywiadu(stan, n, cel));
  // budynki celu w mieście (przypisane do niego) albo w kole o promieniu ZASADY.zwiady.promien wokół punktu
  Z.budynkiWObszarze = function (stan, cel, obszar) {
    const C = stan.narody[cel];
    if (obszar.miasto) return C.obiekty.filter(o => o.m === obszar.miasto);
    return C.obiekty.filter(o => o.p && odleglosc(o.p, obszar.p) <= (obszar.r || Z.ZASADY.zwiady.promien));
  };
  // dane z państwa (prawdziwe) – to samo, co pokazuje raport, ale bez błędu
  Z.daneWywiadu = function (stan, cel, rodzaj, obszar) {
    const C = stan.narody[cel], P = poziomy(C), w = k => Z.wartoscDzialu(k, P[k]);
    const d = { potega: Z.potega(stan, cel) };
    if (rodzaj === 'wojsko') Object.assign(d, { sila: Z.silaWojska(stan, cel), zolnierze: Math.round(Z.zolnierze(C)), sprzet: Object.assign({}, C.sprzet || {}), tw: Z.techWojska(C), glowice: C.glowice || 0 }, C.ars ? { ars: { chem: C.ars.chem, bio: C.ars.bio, atom: C.glowice || 0, rak: C.ars.rak, tarcza: C.ars.ob.tarcza || 0 } } : { ars: { chem: 0, bio: 0, atom: C.glowice || 0, rak: 0, tarcza: 0 } });
    else if (rodzaj === 'gospodarka') { const p = Z.podatki(stan, cel); Object.assign(d, { pkb: p.podstawa, dochod: p.netto, skarb: zaokr(C.skarb), gospodarka: w('gospodarka'), sur: Object.assign({}, C.sur), wydobycie: Object.assign({}, Z.wydobycie(stan, cel)) }); }
    else if (rodzaj === 'technologia') Object.assign(d, { naukowcy: w('technologia'), tw: Z.techWojska(C), lab: (C.bud.laboratorium || 0), atom: Z.poziomAtomu(stan, cel) });
    else if (rodzaj === 'dyplomacja') Object.assign(d, { placowki: w('dyplomacja'), agenci: w('wywiadZ'), kontrwywiad: w('wywiadW'), zadania: C.zad ? Z.zadaniaNarodu(C).map(z => ({ t: z.t, nazwa: z.nazwa || z.t, pkt: z.pkt })) : [] });
    else if (rodzaj === 'stabilnosc') Object.assign(d, { poparcie: w('stabilnosc'), korupcja: w('korupcja'), wplywy: w('wplywy') });
    else if (rodzaj === 'budynki') d.lista = Z.budynkiWObszarze(stan, cel, obszar).map(o => ({ typ: o.typ, p: o.p, poz: o.poz || 1, s: o.s, m: o.m, sab: o.sab ? 1 : 0 }));
    return d;
  };
  // błąd raportu: każda liczba ±10–20% (losowy znak); położenia, poziomy budynków, technologia i zadania bez błędu
  const BEZ_BLEDU = new Set(['p', 'poz', 'tw', 'atom', 'lab', 'm', 's', 't', 'typ', 'nazwa', 'sab', 'glowice', 'ars', 'chem', 'bio', 'rak', 'tarcza']);
  function zaszum(stan, x, klucz) {
    if (typeof x === 'number') {
      if (BEZ_BLEDU.has(klucz) || !x) return x;
      const B = Z.ZASADY.zwiady.blad, f = 1 + (los(stan) < 0.5 ? -1 : 1) * (B[0] + los(stan) * (B[1] - B[0]));
      return Number.isInteger(x) ? Math.max(0, Math.round(x * f)) : zaokr(x * f, 100);
    }
    if (Array.isArray(x)) return klucz === 'p' ? x : x.map(y => zaszum(stan, y, klucz === 'lista' ? '' : klucz));
    if (x && typeof x === 'object') { const o = {}; for (const [k, v] of Object.entries(x)) o[k] = klucz === 'lista' && k !== 'poz' ? v : zaszum(stan, v, k); return o; }
    return x;
  }
  Z.partnerzyWywiadu = function (stan, n) {   // z kim n wymienia się raportami (sojusznicy, patroni, satelici), o ile nikt nie wyłączył wymiany
    const N = stan.narody[n];
    return Z.sojusznicy(stan, n).filter(x => !(N.bezWymiany || {})[x] && !(stan.narody[x].bezWymiany || {})[n]);
  };
  // co n wie o celu w danym rodzaju: na żywo (własne państwo, zwiad lotniczy), własny raport albo raport partnera (najświeższy)
  Z.raport = function (stan, n, cel, rodzaj) {
    if (n === cel || Z.wglad(stan, n, cel)) return { r: stan.runda, d: Z.daneWywiadu(stan, cel, rodzaj, {}), zywo: true };
    let naj = null;
    for (const x of [n].concat(Z.partnerzyWywiadu(stan, n))) {
      const R = ((stan.narody[x].raporty || {})[cel] || {})[rodzaj];
      if (R && !Array.isArray(R) && (!naj || R.r > naj.r)) naj = Object.assign({}, R, x === n ? {} : { od: x });
    }
    return naj;
  };
  // Ukryte dane (wersja 18): kto widzi wszystko o państwie kto – on sam, obserwator bez państwa i zwiad lotniczy (N.wglad)
  // pełne dane widać o sobie, przy wglądzie, u sojuszników oraz u swoich satelitów i patronów (decyzja 20.12.2026)
  Z.widziWszystko = (stan, ja, kto) => !ja || ja === kto || Z.wglad(stan, ja, kto) || (!!stan.narody[ja] && !!stan.narody[kto] && Z.wSojuszu(stan, ja, kto));
  // ludność cudzego miasta z błędem ±20% (stałym dla miasta, żeby nie skakał między turami)
  Z.ludnoscDla = function (stan, ja, m) {
    if (Z.widziWszystko(stan, ja, m.kto)) return m.lud;
    let h = 0; for (const c of String(m.id)) h = (h * 31 + c.charCodeAt(0)) % 9973;
    return Math.round(m.lud * (1 + ((h % 41) - 20) / 100));
  };
  // najświeższy raport dowolnego rodzaju (do potęgi w rankingu); null = nic nie wiadomo
  Z.raportPotegi = function (stan, ja, kto) {
    if (Z.widziWszystko(stan, ja, kto)) return { r: stan.runda, d: { potega: Z.potega(stan, kto) }, zywo: true };
    return Object.keys(Z.ZWIADY).filter(r => r !== 'budynki').map(r => Z.raport(stan, ja, kto, r)).filter(Boolean).sort((a, b) => b.r - a.r)[0] || null;
  };
  // czy ja zna siłę wojskową kto: pełny wgląd albo zwiad wojskowy (swój lub sojusznika) młodszy niż „tur” tur – inaczej okno wojny,
  // panel wojen i znacznik wojny pokazują tylko ocenę słowną
  Z.znaSileWojska = (stan, ja, kto, tur = 3) => { if (Z.widziWszystko(stan, ja, kto)) return true; const R = Z.raport(stan, ja, kto, 'wojsko'); return !!R && stan.runda - R.r <= tur; };
  // budynki cudzego państwa widoczne dla ja: wszystkie przy pełnym wglądzie, inaczej te ze zwiadów budynków (swoich i partnerów)
  Z.widoczneBudynki = function (stan, ja, kto) {
    const N = stan.narody[kto];
    if (Z.widziWszystko(stan, ja, kto)) return N.obiekty.map((o, i) => ({ o, i }));
    const znane = Z.znaneBudynki(stan, ja, kto), w = [];
    N.obiekty.forEach((o, i) => { if (o.p && znane.some(R => (R.d.lista || []).some(x => x.typ === o.typ && x.p && odleglosc(x.p, o.p) < 0.01))) w.push({ o, i }); });
    return w;
  };
  // znane budynki celu: z własnych zwiadów budynków i z raportów partnerów (każdy obszar osobno)
  Z.znaneBudynki = function (stan, n, cel) {
    const w = [];
    for (const x of [n].concat(Z.partnerzyWywiadu(stan, n))) for (const R of (((stan.narody[x].raporty || {})[cel] || {}).budynki || [])) w.push(Object.assign({}, R, x === n ? {} : { od: x }));
    return w.sort((a, b) => b.r - a.r);
  };
  Z.szansaOchrony = (stan, n) => { const R = Z.ZASADY.ochrona; return Math.round(ogr(R.szansa + R.zaWywiadW * poziomy(stan.narody[n]).wywiadW, R.min, R.maxSzansa) * 100) / 100; };
  function odparty(stan, cel) {
    const C = stan.narody[cel];
    C.napad = stan.runda;
    const t = Z.tarcze(stan, cel);
    if (!t.length || los(stan) >= Z.szansaOchrony(stan, cel)) return false;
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
  function dodajSurowiec(stan, n, s, ile, zaNadwyzke = 0.5) {   // zaNadwyzke = część ceny za to, co nie mieści się w magazynie
    const N = stan.narody[n], cap = Z.pojemnosc(stan, n);
    const nadw = Math.max(0, N.sur[s] + ile - cap);
    N.sur[s] = Math.min(cap, N.sur[s] + ile);
    if (nadw > 0) {
      const kw = zaokr(nadw * Z.SUROWCE[s].cena * zaNadwyzke);
      N.skarb = zaokr(N.skarb + kw);
      N.raport.push(`Magazyny pełne: ${Z.SUROWCE[s].nazwa} – nadwyżkę ${Z.ilosc(s, nadw)} sprzedano za ${Z.kasa(kw)}.`);
    }
  }

  // ---- Budynki na mapie ---------------------------------------------------------------
  // Promień wokół stolicy – dziś tylko zasięg schronów przeciwlotniczych (budynki stoją w miastach albo w zasięgu ich dojazdu)
  const odleglosc = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos((a[0] + b[0]) * Math.PI / 360));
  Z.promienStolicy = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY.stolica, K = ksztalt(stan, N.stolica);
    if (!K) return R.max;
    let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
    for (const q of K.h) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); }
    return Math.min(R.max, R.czesc * Math.hypot(b - a, (d - c) * Math.cos((a + b) * Math.PI / 360)));
  };
  // Miejsce dla budynku bez miasta (koszary, budynek, któremu zabrakło miasta): losowe miejsce wewnątrz granic terytorium
  // (z pliku kształtów), poza kołami miast
  Z.miejsceBudynku = (stan, n, typ, t) => Z.wolneMiejsce(stan, n, t, miejsceLosowe(stan, n, typ, t));
  const miejsceLosowe = function (stan, n, typ, t) {
    const s0 = Z.scen(stan).terytoria[t].s, K = ksztalt(stan, t), miasta = stan.miasta || [];
    const wolne = (K && K.m ? K.m : []).filter(p => !miasta.some(m => odleglosc(m.p, p) < Z.promienMiasta(m) * 1.5));
    if (!wolne.length) {
      const m = miasta.find(c => odleglosc(c.p, s0) < Z.promienMiasta(c) * 1.5);   // środek terytorium w mieście: tuż za jego skrajem
      if (!m) return [zaokr(s0[0] + (los(stan) - 0.5) * 0.4, 100), zaokr(s0[1] + (los(stan) - 0.5) * 0.6, 100)];
      const a = los(stan) * Math.PI * 2, r = Z.promienMiasta(m) * 1.7, c = Math.cos(m.p[0] * Math.PI / 180) || 1;
      return [zaokr(m.p[0] + r * Math.sin(a), 100), zaokr(m.p[1] + r * Math.cos(a) / c, 100)];
    }
    const p = wybierz(stan, wolne);
    return [zaokr(p[0] + (los(stan) - 0.5) * 0.1, 100), zaokr(p[1] + (los(stan) - 0.5) * 0.1, 100)];
  };
  // Komputer (i gracz, który nie wskazał miejsca) stawia budynek sam: na losowej własnej ziemi (najpierw rdzennej)
  function postawSam(stan, n, b) {
    const N = stan.narody[n], m = b.m ? Z.miasto(stan, b.m) : null;
    if (m && m.kto === n) { const x = Z.miejscePozaMiastem(stan, n, m, b.typ); N.obiekty.push(Object.assign({ typ: b.typ, s: b.s || null, t: x.t, p: x.p, m: m.id, poza: 1 }, b.rk ? { rk: b.rk } : null)); return; }
    const moje = Z.terytoriaNarodu(stan, n);
    if (!moje.length) return;
    const rdzen = moje.filter(t => stan.t[t].r === n);
    const t = stan.t[N.stolica].w === n && los(stan) < 0.4 ? N.stolica : wybierz(stan, rdzen.length ? rdzen : moje);
    N.obiekty.push(Object.assign({ typ: b.typ, s: b.s || null, t, p: Z.miejsceBudynku(stan, n, b.typ, t) }, b.rk ? { rk: b.rk } : null));
  }
  function zdejmijBudynek(N, typ, sur) {
    const K = kopalnie(N, typ);
    if (K) { K[sur] = (K[sur] || 0) - 1; if (K[sur] <= 0) delete K[sur]; }
    else N.bud[typ] = Math.max(0, N.bud[typ] - 1);
  }
  // czy budynek stoi w zasięgu schronu przeciwlotniczego swojego właściciela
  const podSchronem = (stan, n, o) => !!o && !!o.p && (stan.umocnienia || []).some(u => u.kto === n && u.t === o.t && !(u.za > 0) && Z.UMOCNIENIA[u.typ].przeciwlotniczy && odleglosc(u.p, o.p) < 1.5 * Z.promienStolicy(stan, n) + 0.3);
  // Niszczy losowy budynek albo budowę państwa. Zwraca nazwę zniszczonego obiektu albo null.
  // zPowietrza = nalot: budynek w zasięgu schronu przeciwlotniczego ma szansę przetrwać (ZASADY.umocnienia.schron);
  // sabotaz = operacja tajna: trafiona elektrownia atomowa może mieć awarię reaktora (ZASADY.atom.awaria.sabotaz)
  function zniszczBudynek(stan, n, zPowietrza, sabotaz) {
    const C = stan.narody[n], cele = [];
    for (const typ in C.bud) for (let i = 0; i < C.bud[typ]; i++) cele.push({ typ });
    for (const typ of ['kopalnia', 'szyb']) for (const s in kopalnie(C, typ)) for (let i = 0; i < kopalnie(C, typ)[s]; i++) cele.push({ typ, s });
    C.budowy.forEach((b, i) => cele.push({ budowa: i, typ: b.typ }));
    if (!cele.length) return null;
    const x = wybierz(stan, cele);
    if (zPowietrza && x.budowa === undefined) {
      const cel = C.obiekty.find(o => o.typ === x.typ && (!kopalnie(C, x.typ) || o.s === x.s));
      if (podSchronem(stan, n, cel) && los(stan) < Z.ZASADY.umocnienia.schron) return `nic – ${Z.BUDYNKI[x.typ].nazwa} przetrwał w osłonie schronów`;
    }
    if (x.budowa !== undefined) C.budowy.splice(x.budowa, 1);
    else {
      const pasuje = o => o.typ === x.typ && (!kopalnie(C, x.typ) || o.s === x.s);
      // spośród budynków tego typu obrywa najbardziej rozbudowany: traci jeden poziom zamiast zniknąć
      const kand = C.obiekty.filter(pasuje).sort((a, b) => (b.poz || 1) - (a.poz || 1))[0];
      if (sabotaz && kand && x.typ === 'atomowa' && los(stan) < Z.awariaPoSabotazu(kand)) { awariaReaktora(stan, n, kand, 'sabotaż'); return 'Elektrownia atomowa – awaria reaktora!'; }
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
    stan.umocnienia = (stan.umocnienia || []).filter(u => !(u.t === t && u.kto === n));   // fortyfikacje pokonanego na tej ziemi przepadają
    if (!stracone.length) return;
    for (const o of stracone) zdejmijBudynek(N, o.typ, o.s);
    N.obiekty = N.obiekty.filter(o => o.t !== t);
    const przejete = [];
    if (zdobywca && stan.narody[zdobywca].zyje) {
      const ZW = stan.narody[zdobywca], ile = Math.ceil(stracone.length * Z.ZASADY.lupy.budynki);
      // najpierw najcenniejsze
      for (const o of stracone.slice().sort((x, y) => Z.BUDYNKI[y.typ].koszt - Z.BUDYNKI[x.typ].koszt).slice(0, ile)) {
        const B = Z.BUDYNKI[o.typ], K = kopalnie(ZW, o.typ);
        if (B.max && Z.liczbaBudynkow(stan, zdobywca, o.typ, true) >= Z.limitBudynku(stan, zdobywca, o.typ)) { ZW.skarb = zaokr(ZW.skarb + B.koszt / 2); continue; }   // ma już komplet – sprzedaje wyposażenie
        if (K) K[o.s] = (K[o.s] || 0) + 1; else ZW.bud[o.typ]++;
        const x = { typ: o.typ, s: o.s || null, t, p: o.p, poz: o.poz || 1 };   // zdobyty budynek zachowuje poziom i miasto
        if (o.m) x.m = o.m; if (o.poza) x.poza = 1; if (o.fuz) x.fuz = { t: o.fuz.t, p: o.fuz.p };
        ZW.obiekty.push(x);
        przejete.push(B.nazwa);
      }
    }
    wpis(stan, `${N.nazwa} traci budynki (${stracone.length}) na utraconym terytorium: ${Z.nazwaT(stan, t)}${przejete.length ? ` – ${stan.narody[zdobywca].nazwa} przejmuje: ${przejete.join(', ')}` : ''}.`, 'wojna', zdobywca ? [n, zdobywca] : [n]);
  }

  // ---- Miasta, ludność, kolej (wersja 18) -------------------------------------------------
  // Miasto: { id, n (nazwa), kto (kto je trzyma), r (kto je założył), wl (zdobyte – czyje było), t (terytorium), p [szer., dł.],
  //   poz 1–7, lud (tys. mieszkańców), um (umocnienia 0–5), morze (1 = może mieć port), stol (stolica),
  //   za (tury do końca budowy nowego miasta), okr (okrążenie: { od, zw, sur, lud0, glod }) }.
  // Budynek przypisany do miasta ma o.m = id miasta (stamtąd ma pracowników); o.poza = 1 – stoi poza miastem, w zasięgu dojazdu.
  // Gdzie stoi budynek: miasto = tylko w mieście, poza = tylko poza miastem, oba = do wyboru, oboz = koszary (obozy bez pracowników)
  Z.GDZIE = { farma: 'poza', wiatrak: 'poza', panele: 'poza', osiedle: 'miasto', recykling: 'miasto', automat: 'miasto', firma: 'miasto', warsztat: 'miasto', szpital: 'miasto', liceum: 'miasto', uczelnia: 'miasto', centrum: 'miasto', laboratorium: 'miasto', akademia: 'miasto', szkolaKW: 'miasto',
              magazyn: 'miasto', port: 'miasto', kopalnia: 'poza', szyb: 'poza', atomowa: 'poza', koszary: 'oboz',
              // fabryki broni, huta, rafineria i skład: tylko poza miastem (na mapie wystarcza im symbol); do wyboru zostaje elektrownia
              zaklPancerne: 'poza', zaklArtylerii: 'poza', zaklRakietowe: 'poza', zaklSmiglowcow: 'poza', zaklPojazdow: 'poza', zaklLotnicze: 'poza', stoczniaWoj: 'poza', huta: 'poza', rafineria: 'poza', hutaAl: 'poza', fabElek: 'poza', chemia: 'poza', cementownia: 'poza' };
  Z.gdzie = typ => Z.GDZIE[typ] || 'oba';
  Z.pracownicy = typ => { const P = Z.ZASADY.pracownicy; return P[typ] !== undefined ? P[typ] : Z.BUDYNKI[typ] && Z.BUDYNKI[typ].fabryka && typ !== 'koszary' ? P.fabryka : 0; };
  Z.miasta = (stan, n) => (stan.miasta || []).filter(m => m.kto === n && !(m.za > 0));
  Z.miastaWBudowie = (stan, n) => (stan.miasta || []).filter(m => m.kto === n && m.za > 0);
  Z.miasto = (stan, id) => (stan.miasta || []).find(m => m.id === id) || null;
  Z.promienMiasta = m => Z.ZASADY.miasta.promien[m.poz] || Z.ZASADY.miasta.promien[1];
  // najwyższa ludność (tys.): poziom miasta + osiedla (m.os liczy się razem z pracą budynków)
  Z.maxLudnosc = m => (Z.ZASADY.miasta.lud[m.poz] || 0) + (m.os || 0) + (m.przed || 0) * Z.ZASADY.miasta.przedmiescia.lud;   // m.przed = przedmieścia
  Z.miejscaMiasta = (stan, m) => (Z.ZASADY.miasta.miejsca[m.poz] || 0) + (stan.narody[m.kto] ? zdN(stan.narody[m.kto]).miejscaMiasto || 0 : 0);
  // ile ludzi potrzebuje budynek w swoim mieście: firma po fuzji więcej, a centrum automatyzacji (m.auto) zmniejsza potrzeby
  const etat = (m, ile) => Math.ceil(ile * (1 - ((m && m.auto) || 0)) - 1e-9);
  // kopalnia: większe złoże = więcej ludzi (s = surowiec, n = właściciel złoża)
  Z.pracownicyBudowy = (stan, n, typ, s) => { const K = Z.ZASADY.pracownicyKopalni[typ]; return K && s ? K[Z.stopienZloza(stan, n, s)] : Z.pracownicy(typ); };
  Z.pracownicyObiektu = (stan, m, o) => etat(m, o.fuz ? Z.ZASADY.fuzja.pracownicy : m && m.kto && stan.narody[m.kto] ? Z.pracownicyBudowy(stan, m.kto, o.typ, o.s) : Z.pracownicy(o.typ));
  // suma premii z dzielnic (ZASADY.miasta.dzielnice) wszystkich własnych miast
  Z.premiaDzielnic = function (stan, n, co) {
    let w = 0;
    const Dz = Z.ZASADY.miasta.dzielnice;
    for (const m of stan.miasta || []) if (m.kto === n && !(m.za > 0) && !m.okr && !m.wl) for (const p in Dz) if (m.poz >= +p) w += Dz[p][co] || 0;
    return w;
  };
  // część mieszkańców bez pracy (0–1) i liczby dla całego państwa
  Z.rynekPracy = function (stan, n) {
    const w = { lud: 0, max: 0, pracuje: 0, rezerwa: 0, wolni: 0, stoi: 0 };
    for (const m of Z.miasta(stan, n)) if (!m.okr) { const z = Z.zatrudnienie(stan, m); w.lud += m.lud; w.max += Z.maxLudnosc(m); w.pracuje += z.pracuje; w.rezerwa += z.rezerwa; w.wolni += z.wolni; w.stoi += z.stoi; }
    return w;
  };
  // ile tys. osób można jeszcze przesiedlić w tej turze z miasta z do miasta d (pełne dziesiątki)
  Z.limitPrzesiedlenia = function (stan, n, z, d) {
    const A = Z.miasto(stan, z), B = Z.miasto(stan, d), N = stan.narody[n], juz = N.przes && N.przes.r === stan.runda ? N.przes.ile : 0;
    if (!A || !B || A === B) return 0;
    return Math.max(0, 10 * Math.floor(Math.min(Z.ZASADY.miasta.przesiedlenie.ile - juz, Z.zatrudnienie(stan, A).wolni, A.lud - Z.ZASADY.miasta.minLud, Z.maxLudnosc(B) - B.lud) / 10));
  };
  Z.kosztPrzesiedlenia = (stan, n, ile) => zaokr(ile / 10 * Z.ZASADY.miasta.przesiedlenie.koszt * doplata(stan.narody[n]));
  // przedmieścia: koszt następnego (null = komplet)
  Z.kosztPrzedmiesc = function (stan, n, m) {
    const R = Z.ZASADY.miasta.przedmiescia, k = m.przed || 0;
    return k >= R.max ? null : { pieniadze: zaokr(R.koszt * Math.pow(R.wzrost, k) * doplata(stan.narody[n]) * (1 - perk(stan.narody[n], 'budowa'))), sur: {} };
  };
  // przedmieścia wszędzie: miasta, w których można je teraz zbudować, od najtańszych; stac = na które wystarczy pieniędzy
  Z.planPrzedmiesc = function (stan, n) {
    const l = Z.miasta(stan, n).filter(m => !m.wl && !m.okr && m.przedR !== stan.runda).map(m => ({ m, k: Z.kosztPrzedmiesc(stan, n, m) })).filter(x => x.k).sort((a, b) => a.k.pieniadze - b.k.pieniadze);
    let koszt = 0; const stac = l.filter(x => zaokr(koszt + x.k.pieniadze) <= stan.narody[n].skarb && ((koszt = zaokr(koszt + x.k.pieniadze)), true));
    return { miasta: l.length, stac, koszt, razem: zaokr(l.reduce((a, x) => a + x.k.pieniadze, 0)) };
  };
  // pracownicy z zagranicy: ile tys. zmieści się jeszcze w mieście w tej turze i ile to kosztuje
  Z.limitSprowadzenia = function (stan, n, m) {
    const N = stan.narody[n], juz = N.sprow && N.sprow.r === stan.runda ? N.sprow.ile : 0;
    return Math.max(0, 10 * Math.floor(Math.min(Z.ZASADY.miasta.sprowadz.ile - juz, Z.maxLudnosc(m) - m.lud) / 10));
  };
  Z.kosztSprowadzenia = function (stan, n, ile) {
    const R = Z.ZASADY.miasta.sprowadz, N = stan.narody[n];
    return zaokr(ile / 10 * R.koszt * (1 + R.wzrost * ((N.sprow || {}).razem || 0) / 1000) * doplata(N));
  };
  Z.kosztRobotyzacji = function (stan, n) {
    const R = Z.ZASADY.miasta.robotyzacja, N = stan.narody[n], p = (N.robot || 0) + 1;
    return R.koszt[p] ? { poziom: p, pieniadze: zaokr(R.koszt[p] * doplata(N)), sur: { rzadkie: R.rzadkie[p] } } : null;
  };
  // złoto na czas kryzysu (akcja „zloto”): js/zloto.js
  // rezerwa złota: złoto w banku jako pokrycie waluty podnosi podatki; pełne pokrycie = wartość „tury” tur podstawy podatków
  Z.pokrycieZlota = function (stan, n, pkb) {
    const N = stan.narody[n], p = pkb === undefined ? Z.pkbBudynkow(stan, n) : pkb;
    return N.bank && N.bank.ile > 0 && p > 0 ? Math.min(1, N.bank.ile * Z.SUROWCE.zloto.cena * (1 + N.bank.premia) * (1 + perk(N, 'zloto')) / (Z.ZASADY.bank.rezerwa.tury * p)) : 0;
  };
  Z.maxRezerwy = (stan, n) => Z.ZASADY.bank.rezerwa.podatki * (Z.zd(stan, n).rezerwa || 1);
  Z.premiaRezerwy = (stan, n, pkb) => Z.maxRezerwy(stan, n) * Z.pokrycieZlota(stan, n, pkb);
  Z.bezrobocie = (stan, n) => { const w = Z.rynekPracy(stan, n); return w.lud > 0 ? w.wolni / w.lud : 0; };
  Z.wMiescie = (m, p) => !!p && odleglosc(m.p, p) <= Z.promienMiasta(m);
  Z.odleglosc = odleglosc;
  Z.premiaMobilizacji = N => (Z.poziomKolei(N) ? Z.ZASADY.kolej.mobilizacja[Z.poziomKolei(N)] + Z.premiaMobilizacjiStacji(N) : 1);
  // budynki przypisane do miasta (u tego, kto je trzyma): stojące, w budowie i gotowe, ale jeszcze bez miejsca
  function przypisane(stan, m) {
    const N = stan.narody[m.kto];
    if (!N) return { obiekty: [], budowy: [], czeka: [] };
    return { obiekty: N.obiekty.filter(o => o.m === m.id), budowy: N.budowy.filter(b => b.m === m.id), czeka: N.czeka.filter(b => b.m === m.id) };
  }
  Z.budynkiMiasta = (stan, m) => przypisane(stan, m).obiekty;
  // praca w mieście: ilu mieszkańców pracuje, ilu czeka na budowy (rezerwa), ilu jest wolnych; miejsca na budynki w mieście
  Z.zatrudnienie = function (stan, m) {
    const x = przypisane(stan, m), plany = x.budowy.concat(x.czeka);
    let pracuje = 0, rezerwa = 0;
    for (const o of x.obiekty) if (!o.stoi && !o.wyl) pracuje += Z.pracownicyObiektu(stan, m, o);
    for (const b of plany) rezerwa += Z.pracownicyObiektu(stan, m, b);
    const potrzeba = x.obiekty.reduce((a, o) => a + (o.wyl ? 0 : Z.pracownicyObiektu(stan, m, o)), 0);   // zatrzymany zakład nie trzyma ludzi (js/budynki.js)
    return { pracuje, potrzeba, rezerwa, wolni: Math.max(0, Math.floor(m.lud - potrzeba - rezerwa)),
      miejsca: Z.miejscaMiasta(stan, m), zajete: x.obiekty.filter(o => !o.poza).length + plany.filter(b => !b.poza).length,
      stoi: x.obiekty.filter(o => o.stoi).length };
  };
  // budynki bez ludzi do pracy stoją: gdy w mieście mieszka mniej ludzi, niż potrzeba, ostatnie budynki przestają działać
  function praca(stan, n) {
    const N = stan.narody[n];
    if (!stan.miasta || !N) return;
    const lud = {}, mi = {}, RM = Z.ZASADY.miasta, P = Z.ZASADY.rozbudowa.zyski;
    // osiedla i centra automatyzacji: o ile większe miasto i o ile mniej ludzi potrzeba (automaty po sabotażu nie działają; z osiedla nikt się nie wyprowadza)
    for (const m of stan.miasta) if (m.kto === n) {
      let os = 0, auto = (N.robot || 0) * RM.robotyzacja.czesc;
      for (const o of N.obiekty) if (o.m === m.id) { if (o.typ === 'osiedle') os += RM.osiedle.lud * P[o.poz || 1]; else if (o.typ === 'automat' && !o.sab) auto += RM.automat * P[o.poz || 1]; }
      if (os) m.os = Math.round(os); else delete m.os;
      if (auto) m.auto = Math.min(RM.automatMax, Math.round(auto * 1000) / 1000); else delete m.auto;
      if (m.lud > Z.maxLudnosc(m)) m.lud = Z.maxLudnosc(m);
      lud[m.id] = m.lud; mi[m.id] = m;
    }
    for (const o of N.obiekty) {
      if (!o.m || lud[o.m] === undefined || o.wyl) { delete o.stoi; continue; }   // budynek bez miasta (albo w cudzym mieście) pracuje z miejscowymi
      const p = Z.pracownicyObiektu(stan, mi[o.m], o);
      if (lud[o.m] + 1e-9 >= p) { lud[o.m] -= p; delete o.stoi; } else o.stoi = 1;
    }
  }
  Z.praca = praca;
  // Czy n może zbudować budynek typ przypisany do miasta id (poza = poza miastem, w zasięgu dojazdu)? null = może, inaczej przeszkoda
  Z.bladMiasta = function (stan, n, typ, id, poza, s) {   // s = surowiec kopalni
    const m = Z.miasto(stan, id), B = Z.BUDYNKI[typ], g = Z.gdzie(typ);
    if (!B) return 'Nie ma takiego budynku.';
    if (!m || m.kto !== n || m.za > 0) return 'Wybierz jedno ze swoich miast.';
    if (m.wl) return `${m.n}: to zdobyte miasto – budujesz tylko we własnych.`;
    if (m.okr) return `${m.n}: miasto jest okrążone przez wroga.`;
    if (g === 'oboz') return null;
    if (g === 'miasto' && poza) return `${B.nazwa} stoi tylko w mieście.`;
    if (g === 'poza' && !poza) return `${B.nazwa} stoi tylko poza miastem (najwyżej ${Z.ZASADY.miasta.dojazd}° od niego).`;
    if ((typ === 'port' || B.brzeg) && !m.morze) return `${m.n} nie leży nad morzem – ${B.nazwa.toLowerCase()} potrzebuje wybrzeża.`;
    if (B.minMiasto && m.poz < B.minMiasto) return `${m.n}: ${B.nazwa.toLowerCase()} stoi w mieście od poziomu ${B.minMiasto} (to ma poziom ${m.poz}) – rozbuduj miasto.`;
    const zt = Z.zatrudnienie(stan, m);
    if (!poza && zt.zajete >= zt.miejsca) return `${m.n}: brak wolnych miejsc na budynki (${zt.zajete}/${zt.miejsca}) – rozbuduj miasto.`;
    const ludzi = etat(m, Z.pracownicyBudowy(stan, n, typ, s)); if (zt.wolni < ludzi) return `${m.n}: za mało wolnych rąk do pracy (potrzeba ${ludzi} tys., wolnych ${zt.wolni} tys.).`;
    if (B.maxMiasto) { const x = przypisane(stan, m); if (x.obiekty.concat(x.budowy, x.czeka).filter(o => o.typ === typ).length >= B.maxMiasto) return `${m.n}: ${B.nazwa.toLowerCase()} – najwyżej ${B.maxMiasto} w mieście.`; }
    if (B.wymaga) { const x = przypisane(stan, m); if (!x.obiekty.concat(x.budowy, x.czeka).some(o => o.typ === B.wymaga)) return `${m.n}: najpierw ${Z.BUDYNKI[B.wymaga].nazwa.toLowerCase()} w tym mieście.`; }
    return null;
  };
  // najlepsze miasto dla nowego budynku (komputer i budowa bez wskazania miasta): najwięcej wolnych miejsc, potem wolnych rąk
  Z.najlepszeMiasto = function (stan, n, typ, poza, s) {
    const lista = Z.miasta(stan, n).filter(m => !Z.bladMiasta(stan, n, typ, m.id, poza, s));
    if (!lista.length) return null;
    // port: najpierw miasto, które go jeszcze nie ma
    const zPortem = typ === 'port' ? new Set(stan.narody[n].obiekty.concat(stan.narody[n].budowy).filter(o => o.typ === 'port').map(o => o.m)) : null;
    const w = m => { const z = Z.zatrudnienie(stan, m); return (poza ? 0 : (z.miejsca - z.zajete) * 1000) + z.wolni - (zPortem && zPortem.has(m.id) ? 1e6 : 0); };
    lista.sort((a, b) => w(b) - w(a) || (a.id < b.id ? -1 : 1));
    return lista[0].id;
  };
  // punkty wszystkich budynków w promieniu r od p i odległość do najbliższego z nich
  const budynkiObok = (stan, p, r, bez) => { const l = []; for (const N of Object.values(stan.narody)) for (const o of N.obiekty || []) if (o !== bez && o.p && Math.abs(o.p[0] - p[0]) < r && odleglosc(o.p, p) < r) l.push(o.p); return l; };
  const najblizszy = (l, p) => l.reduce((a, q) => Math.min(a, odleglosc(p, q)), 99);
  // Najbliższe wolne miejsce wokół p (poza miastem): co najmniej ZASADY.miasta.odstepBudynkow od innych budynków, poza kołami miast, na własnej ziemi.
  // Bez losowania – punkty po spirali; w ciasnym kraju wybiera miejsce najdalsze od sąsiadów
  Z.wolneMiejsce = function (stan, n, t, p, bez) {
    const O = Z.ZASADY.miasta.odstepBudynkow, stoja = budynkiObok(stan, p, 1.6, bez), wolne = najblizszy(stoja, p); if (wolne >= O) return p;
    const K = ksztalt(stan, t), c = Math.cos(p[0] * Math.PI / 180) || 1, miasta = (stan.miasta || []).filter(m => odleglosc(m.p, p) < 2.5); let naj = { p, w: wolne };
    for (let k = 1; k < 90; k++) {
      const d = O * 0.62 * Math.sqrt(k), kat = k * 2.39996, q = [zaokr(p[0] + d * Math.sin(kat), 100), zaokr(p[1] + d * Math.cos(kat) / c, 100)];
      if (K && K.h && !wOtoczce(K.h, q)) continue; if (miasta.some(m => odleglosc(m.p, q) < Z.promienMiasta(m) * 1.15) || !Z.mozeUmocnic(stan, n, t, q) || (Z.naLadzie && !Z.naLadzie(stan, t, q))) continue;
      const w = najblizszy(stoja, q); if (w >= O) return q; if (w > naj.w) naj = { p: q, w };
    }
    return naj.p;
  };
  // punkt w wielokącie [szer., dł.]
  const wOtoczce = (h, q) => { let w = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) if ((h[i][1] > q[1]) !== (h[j][1] > q[1]) && q[0] < (h[j][0] - h[i][0]) * (q[1] - h[i][1]) / (h[j][1] - h[i][1]) + h[i][0]) w = !w; return w; };
  Z.wOtoczce = wOtoczce;
  // stare zapisy: budynki stojące jeden na drugim rozsuwają się raz
  Z.rozsunBudynki = function (stan) {
    for (const [n, N] of Object.entries(stan.narody)) for (const o of N.obiekty || []) {
      if (!o.p || o.wl || Z.BUDYNKI[o.typ].brzeg || najblizszy(budynkiObok(stan, o.p, 0.12, o), o.p) >= 0.02) continue;
      const m = o.m && !o.poza ? Z.miasto(stan, o.m) : null;
      if (m) { const q = o.p; o.p = null; o.p = Z.miejsceWMiescie(stan, m) || q; } else o.p = Z.wolneMiejsce(stan, n, o.t, o.p, o);
    }
  };
  // miejsce budynku w mieście: kolejne działki po spirali wokół środka (w promieniu miasta)
  Z.miejsceWMiescie = function (stan, m) {
    const r = Z.promienMiasta(m), c = Math.cos(m.p[0] * Math.PI / 180) || 1, stoja = budynkiObok(stan, m.p, r * 1.2); let naj = null;
    for (let k = 0; k < 40; k++) {   // pierwsza działka, na której nic nie stoi; gdy miasto pełne – najluźniejsza
      const kat = k * 2.39996, d = r * (0.18 + 0.78 * Math.sqrt(k / 39)), p = [zaokr(m.p[0] + d * Math.sin(kat), 1000), zaokr(m.p[1] + d * Math.cos(kat) / c, 1000)], w = najblizszy(stoja, p);
      if (w >= r * 0.22) return p; if (!naj || w > naj.w) naj = { p, w };
    }
    return naj.p;
  };
  // miejsce poza miastem (komputer): punkt we własnych granicach w zasięgu dojazdu, poza kołami miast i poza ziemią zajętą przez wroga
  // typ = budynek (stocznia wojenna staje na wybrzeżu)
  Z.miejscePozaMiastem = function (stan, n, m, typ) {
    const D = Z.ZASADY.miasta.dojazd, miasta = stan.miasta || [], kand = [];
    const brzeg = typ && Z.BUDYNKI[typ].brzeg ? Z.miejscaNadMorzem(stan, n, m) : [];
    if (brzeg.length) return wybierz(stan, brzeg);
    for (const t of Z.terytoriaNarodu(stan, n)) { const K = ksztalt(stan, t); for (const p of (K && K.m && K.m.length ? K.m : [Z.scen(stan).terytoria[t].s])) kand.push({ t, p }); }
    const dobre = kand.filter(x => odleglosc(x.p, m.p) <= D * 0.85 && !miasta.some(c => odleglosc(c.p, x.p) < Z.promienMiasta(c) * 1.5) && Z.mozeUmocnic(stan, n, x.t, x.p));
    if (dobre.length) { const x = wybierz(stan, dobre); return { t: x.t, p: Z.wolneMiejsce(stan, n, x.t, [zaokr(x.p[0] + (los(stan) - 0.5) * 0.1, 100), zaokr(x.p[1] + (los(stan) - 0.5) * 0.1, 100)]) }; }
    const s = skrajMiasta(stan, m); return { t: s.t, p: Z.wolneMiejsce(stan, n, s.t, s.p) };   // malutkie państwo
  };
  // miejsce tuż za skrajem miasta
  function skrajMiasta(stan, m) {
    const r = Z.promienMiasta(m) * 1.6, a = los(stan) * Math.PI * 2, c = Math.cos(m.p[0] * Math.PI / 180) || 1;
    return { t: m.t, p: [zaokr(m.p[0] + r * Math.sin(a), 100), zaokr(m.p[1] + r * Math.cos(a) / c, 100)] };
  }
  // miejsca nad morzem dla budynku z „brzeg” (stocznia wojenna): punkty wybrzeża na własnej ziemi w zasięgu dojazdu z miasta m, poza miastami,
  // przed linią frontu i nie na innej stoczni. Pusta lista (np. miasto portowe w głębi zatoki) = wystarczy zwykłe miejsce przy mieście.
  Z.miejscaNadMorzem = function (stan, n, m) {
    const K = (global.MIASTA_TERYTORIA || {})[Z.daneScen(stan)] || {}, D = Z.ZASADY.miasta.dojazd, l = [], stoi = stan.narody[n].obiekty.filter(o => o.p && Z.BUDYNKI[o.typ].brzeg);
    for (const t of Z.terytoriaNarodu(stan, n)) for (const p of (K[t] && K[t].w) || [])
      if (odleglosc(p, m.p) <= D && !(stan.miasta || []).some(c => Z.wMiescie(c, p)) && !stoi.some(o => odleglosc(o.p, p) < 0.1) && Z.mozeUmocnic(stan, n, t, p)) l.push({ t, p: p.slice() });
    return l;
  };
  // pojemność magazynów miasta (do oblężenia): równa część podstawowej pojemności kraju + magazyny i składy w mieście
  Z.pojemnoscMiasta = function (stan, m) {
    const R = Z.ZASADY, P = R.rozbudowa.zyski, N = stan.narody[m.kto];
    let c = R.pojemnosc / Math.max(1, Z.miasta(stan, m.kto).length);
    for (const o of N ? N.obiekty : []) if (o.m === m.id && !o.stoi) c += (o.typ === 'magazyn' ? R.pojemnoscMagazynu : Z.BUDYNKI[o.typ].pojemnosc || 0) * (P[o.poz || 1] || P[1]);
    return c;
  };
  // przyrost ludności miasta na turę (ułamek)
  Z.przyrostMiasta = function (stan, m) {
    const R = Z.ZASADY.miasta, N = stan.narody[m.kto];
    if (!N || m.okr || m.za > 0 || m.wl) return 0;
    let r = R.przyrost + R.stabilnosc * poziomy(N).stabilnosc;
    if (N.obiekty.some(o => o.m === m.id && o.typ === 'szpital' && !o.stoi)) r += R.szpital;
    for (const o of N.obiekty) if (o.m === m.id && !nieDziala(N, o)) { if (o.typ === 'osiedle') r += R.osiedle.przyrost * mocObiektu(N, o); else if (o.typ === 'elektrownia' && !o.poza) r += R.dym; }
    if (m.poz >= 6) r += R.dzielnice[6].przyrost;
    r += Z.przyrostStacji(stan, m);
    if (N.braki >= stan.runda - 1) r += R.braki;
    if (Z.wrogowie(stan, m.kto).length) r += R.wojna;
    const pol = Z.POLITYKI[N.pol && !N.pol.stop && N.pol.typ];
    if (pol) r += pol.przyrost || 0;
    if (m.lud > 0) { const bz = Z.zatrudnienie(stan, m).wolni / m.lud; if (bz > R.bezrobocie.prog) r += R.bezrobocie.przyrost * (bz - R.bezrobocie.prog); }
    if (r > 0) r *= (1 + perk(N, 'ludnosc')) * (zdN(N).przyrostLud || 1);
    return ogr(r, R.przyrostMin, R.przyrostMax);
  };
  Z.ludnosc = (stan, n) => Z.miasta(stan, n).reduce((a, m) => a + m.lud, 0);   // tys. mieszkańców we wszystkich miastach
  // ubytek (albo przybytek) ludności dzielony na miasta według liczby mieszkańców (okrążonych nie dotyczy); ile w tys.
  function zmienLudnosc(stan, n, ile) {
    const lista = Z.miasta(stan, n).filter(m => !m.okr), suma = lista.reduce((a, m) => a + m.lud, 0);
    if (!suma || !ile) return;
    for (const m of lista) m.lud = Math.max(Z.ZASADY.miasta.minLud, zaokr(m.lud + ile * m.lud / suma, 10));
  }
  Z.zmienLudnosc = zmienLudnosc;
  // polegli żołnierze: piechota maleje, a ich liczba ubywa z ludności miast (na początku następnej tury)
  function polegli(N, kroki) {
    if (!(kroki > 0)) return;
    if (N.woj && N.woj.gen.length && Z.premiaGenerala) kroki *= 1 - Math.min(0.5, N.woj.gen.reduce((a, g) => (g.s === 'medyk' && !g.ran ? Math.max(a, Z.premiaGenerala(g)) : a), 0));   // opiekun żołnierzy
    dodajUlamek(N, 'wojsko', -kroki);
    N.polegli = zaokr((N.polegli || 0) + kroki * Z.DZIALY.wojsko.jedn.krok, 10);
  }
  // początek tury: polegli ubywają z ludności, miasta rosną, nowe miasta kończą budowę
  function ludnosc(stan, n) {
    const N = stan.narody[n];
    if (N.polegli) { zmienLudnosc(stan, n, -N.polegli); N.polegli = 0; }
    for (const m of stan.miasta || []) {
      if (m.kto !== n) continue;
      if (m.za > 0) { if (--m.za <= 0) { delete m.za; N.raport.push(`🏙️ Gotowe: nowe miasto ${m.n} (${Z.nazwaT(stan, m.t)}).`); } continue; }
      const r = Z.przyrostMiasta(stan, m), max = Z.maxLudnosc(m);
      if (r < 0 || m.lud < max) m.lud = Math.max(Math.min(m.lud, Z.ZASADY.miasta.minLud), Math.min(max, zaokr(m.lud * (1 + r), 10)));
    }
    politykaLudnosciowa(stan, n);
  }
  // co turę: dopłaty dla rodzin (bez pieniędzy program czeka) i napływ ludzi z państw, w których żyje się gorzej
  Z.kosztPolityki = (stan, n, typ) => zaokr(((Z.POLITYKI[typ] || {}).koszt || 0) * Z.ludnosc(stan, n) / 100 * (stan.narody[n].trud || 1));
  function politykaLudnosciowa(stan, n) {
    const N = stan.narody[n], P = Z.POLITYKI[N.pol && N.pol.typ];
    if (!P) return;
    if (P.koszt) {
      const k = Z.kosztPolityki(stan, n, N.pol.typ);
      // brak pieniędzy: program czeka i sam rusza dalej, gdy będą (wybór gracza zostaje)
      if (N.skarb < k) { if (!N.pol.stop) N.raport.push(`${P.ikona} ${P.nazwa}: zabrakło ${Z.kasa(k)}. Program czeka i sam ruszy, gdy będą pieniądze.`); N.pol.stop = 1; return; }
      if (N.pol.stop) { delete N.pol.stop; N.raport.push(`${P.ikona} ${P.nazwa}: program znów działa.`); }
      N.skarb = zaokr(N.skarb - k);
    }
    if (P.naplyw) {
      const st = x => poziomy(stan.narody[x]).stabilnosc, moje = st(n), wolne = Z.miasta(stan, n).filter(m => !m.okr && !m.wl).reduce((a, m) => a + Math.max(0, Z.maxLudnosc(m) - m.lud), 0);
      const zrodla = Object.keys(stan.narody).filter(x => x !== n && stan.narody[x].zyje && st(x) < moje - 0.5 && !Z.wWojnie(stan, n, x) && Z.ludnosc(stan, x) > 200).sort((a, b) => st(a) - st(b) || (a < b ? -1 : 1)).slice(0, 5);
      const chce = Math.min(wolne, Z.ludnosc(stan, n) * P.naplyw), ile = zrodla.length ? zrodla.reduce((a, x) => { const q = Math.min(chce / zrodla.length, Z.ludnosc(stan, x) * 0.01); zmienLudnosc(stan, x, -q); return a + q; }, 0) : 0;
      if (ile > 0.05) { dolicz(stan, n, ile); N.raport.push(`${P.ikona} Przyjechało ${Z.liczba(ile, 0)} tys. osób (${zrodla.map(x => stan.narody[x].nazwa).join(', ')}).`); }
    }
  }
  // nowi mieszkańcy trafiają tam, gdzie jest miejsce (proporcjonalnie do wolnych miejsc)
  function dolicz(stan, n, ile) {
    const lista = Z.miasta(stan, n).filter(m => !m.okr && !m.wl && m.lud < Z.maxLudnosc(m)), suma = lista.reduce((a, m) => a + Z.maxLudnosc(m) - m.lud, 0);
    for (const m of lista) m.lud = Math.min(Z.maxLudnosc(m), zaokr(m.lud + ile * (Z.maxLudnosc(m) - m.lud) / suma, 10));
  }
  // stary zapis (sprzed 22.12.2026): mniejsze miasta i nowe zdolności; ludzi zostaje co najmniej tylu, ilu trzeba do pracy (do granicy miasta)
  // zapisy sprzed zmiany zasad (23.12.2026): fabryki broni, huty, rafinerie i składy stojące w mieście przenoszą się obok niego – ten sam poziom i pracownicy
  function wyniesZMiast(stan) {
    for (const [n, N] of Object.entries(stan.narody)) {
      const tak = b => b.m && !b.poza && Z.gdzie(b.typ) === 'poza';
      for (const b of (N.budowy || []).concat(N.czeka || [])) if (tak(b)) b.poza = 1;
      const l = (N.obiekty || []).filter(tak);
      for (const o of l) {
        const m = Z.miasto(stan, o.m);
        if (!m) { delete o.m; continue; }
        const x = m.kto === n && !m.wl && !o.wl ? Z.miejscePozaMiastem(stan, n, m, o.typ) : skrajMiasta(stan, m);   // zajęte przez wroga: tuż za miastem
        o.t = x.t; o.p = x.p; o.poza = 1;
      }
      if (!l.length) continue;
      if (N.gracz === 'czlowiek') wpis(stan, `🏭 Fabryki broni, huty i rafinerie stoją teraz tylko poza miastami. Przeniesione budynki: ${l.length} (poziom i pracownicy bez zmian).`, 'wazne', [n], n);
      if (stan.lud2) synchronizuj(stan, n);
    }
  }
  // budynki usunięte 26.12.2026 (koszt pełnej wartości, ×10 mln $): po wczytaniu zapisu znikają, a pieniądze za budowę wracają
  const USUNIETE = { szkola: ['szkoły', 8], osrodek: ['ośrodki wywiadu', 13], sklad: ['składy surowców', 6] };
  function usunDawneBudynki(stan) {
    const P = Z.ZASADY.rozbudowa.poziomy;
    for (const [n, N] of Object.entries(stan.narody)) {
      const jest = o => !!USUNIETE[o.typ]; let zwrot = 0; const co = new Set();
      for (const o of (N.obiekty || []).filter(jest).concat((N.budowy || []).filter(jest), (N.czeka || []).filter(jest))) { zwrot += USUNIETE[o.typ][1] * (P[o.poz || 1] || P[1]) * doplata(N); co.add(USUNIETE[o.typ][0]); }
      for (const k of ['obiekty', 'budowy', 'czeka']) if (N[k]) N[k] = N[k].filter(o => !jest(o));
      if (N.bud) for (const t of Object.keys(USUNIETE)) delete N.bud[t];
      if (N.kr && N.kr.zad && N.kr.zad.w.some(x => x.t === 'bud' && USUNIETE[x.b])) N.kr.zad = null;
      if (!(zwrot > 0)) continue;
      N.skarb = zaokr(N.skarb + zwrot);
      if (N.gracz === 'czlowiek') wpis(stan, `🏗️ Nie ma już budynków: ${[...co].join(' i ')}. Za ich budowę wraca ${Z.kasa(zaokr(zwrot))}.`, 'wazne', [n], n);
    }
  }
  Z.dostosujZapis = function (stan) {
    if (!stan || !stan.miasta) return stan;
    usunDawneBudynki(stan);
    for (const d of stan.dziennik || []) if (!d.kto) d.kto = [];   // zapisy sprzed poprawki: wpis bez listy państw psuł raport tury
    // nowe typy budynków dostają licznik (bez niego potęga wychodziłaby „NaN”); zaczęte żetony według dawnych zasad – od nowa
    for (const N of Object.values(stan.narody)) {
      for (const typ of Object.keys(Z.BUDYNKI)) if (N.bud && N.bud[typ] === undefined && !kopalnie(N, typ)) N.bud[typ] = 0;
      if (N.zetony && N.zestawy) delete N.zetony;
      for (const s of Object.keys(Z.SUROWCE)) if (N.sur && N.sur[s] === undefined) N.sur[s] = Z.ZASADY.zapasStart[s] || 0;   // surowce dodane po zapisaniu gry
    }
    wyniesZMiast(stan);
    // zdolności, których już nie ma, zamieniają się na nowe
    for (const N of Object.values(stan.narody)) if (DAWNE_ZDOLNOSCI[N.zdolnosc]) N.zdolnosc = DAWNE_ZDOLNOSCI[N.zdolnosc];
    if (stan.lud2) return stan;
    const dawniej = [0, 200, 500, 1000, 2000, 3500, 5500, 8000, 11000, 15000], R = Z.ZASADY.miasta;
    for (const m of stan.miasta) {
      const k = R.lud[m.poz] / dawniej[m.poz], z = Z.zatrudnienie(stan, m);
      m.lud = Math.max(R.minLud, Math.min(R.lud[m.poz], zaokr(Math.max(m.lud * k, m.za > 0 ? 0 : z.potrzeba + z.rezerwa), 10)));
      if (m.okr) m.okr.lud0 = zaokr(m.okr.lud0 * k, 10);
    }
    stan.lud2 = 1;
    for (const n of Object.keys(stan.narody)) if (stan.narody[n].zyje) synchronizuj(stan, n);
    return stan;
  };
  // ---- oblężenia i szturm ----
  const PALIWA = ['wegiel', 'gaz', 'ropa'];
  function okrazenie(stan, m, zw) {
    const N = stan.narody[m.kto], cap = Z.pojemnosc(stan, m.kto), ud = cap > 0 ? Math.min(1, Z.pojemnoscMiasta(stan, m) / cap) : 0, sur = {};
    for (const s of PALIWA) { const q = Math.floor((N.sur[s] || 0) * ud * 10) / 10; N.sur[s] = zaokr(N.sur[s] - q, 1000); sur[s] = q; }
    m.okr = { od: stan.runda, zw, sur, lud0: m.lud, glod: 0 };
    wpis(stan, `🏙️ ${m.n} (${N.nazwa}) w okrążeniu – wojska: ${stan.narody[zw].nazwa}. Miasto broni się z własnych zapasów.`, 'wojna', [m.kto, zw]);
  }
  function koniecOkrazenia(stan, m) {
    const N = stan.narody[m.kto];
    if (N && N.zyje) for (const [s, q] of Object.entries(m.okr.sur || {})) if (q > 0) N.sur[s] = Math.min(Math.max(N.sur[s], Z.pojemnosc(stan, m.kto)), zaokr(N.sur[s] + q, 1000));
    delete m.okr;
    wpis(stan, `🏙️ ${m.n}: koniec okrążenia.`, 'wojna', [m.kto]);
  }
  // miasto kapituluje (głód albo szturm): przechodzi do zdobywcy razem z budynkami w mieście
  function kapitulacja(stan, m, zw, powod) {
    const P = stan.narody[m.kto], ZW = stan.narody[zw];
    if (!ZW || !ZW.zyje) return;
    wpis(stan, `🏳 ${m.n} (${P.nazwa}) kapituluje${powod ? ' – ' + powod : ''}. Miasto zajmuje: ${ZW.nazwa}.`, 'wojna', [m.kto, zw]);
    m.wl = m.kto; m.kto = zw; delete m.okr;   // resztki zapasów przepadają
    ZW.licz.miasta = (ZW.licz.miasta || 0) + 1;
    przeliczFronty(stan);
  }
  // co turę (na początku tury obrońcy) okrążone miasto zużywa zapasy; bez nich głoduje i słabnie
  function oblezenia(stan, n) {
    const R = Z.ZASADY.miasta.oblezenie, N = stan.narody[n];
    for (const m of (stan.miasta || []).slice()) {
      if (m.kto !== n || !m.okr) continue;
      let potrzeba = m.lud / 1000 * R.paliwo;
      for (const s of PALIWA) { const q = Math.min(potrzeba, m.okr.sur[s] || 0); m.okr.sur[s] = zaokr((m.okr.sur[s] || 0) - q, 1000); potrzeba -= q; }
      if (potrzeba <= 1e-6) continue;
      m.okr.glod = (m.okr.glod || 0) + 1;
      m.lud = zaokr(m.lud * (1 - R.glod), 10);
      N.raport.push(`🏚️ ${m.n} w okrążeniu: skończyły się zapasy – ludność ${Z.liczba(m.lud)} tys. (−${Math.round(R.glod * 100)}%), obrona −${Math.round(R.oslabienie * 100)}%.`);
      if (m.lud <= m.okr.lud0 * (1 - R.kapitulacja) + 1e-6) kapitulacja(stan, m, m.okr.zw, 'głód w okrążeniu');
    }
  }
  // obrona miasta przy szturmie: umocnienia (+20% za poziom), osłabienie głodem
  Z.obronaMiasta = (stan, m) => (1 + Z.ZASADY.miasta.umocnienia.obrona * (m.um || 0)) * Math.pow(1 - Z.ZASADY.miasta.oblezenie.oslabienie, (m.okr && m.okr.glod) || 0);
  Z.szansaSzturmu = function (stan, n, m) {
    const R = Z.ZASADY.miasta.szturm, A = Z.silaNatarcia(stan, n, m.kto) * (1 + (Z.premiaOblezenia ? Z.premiaOblezenia(stan, n, m.kto) : 0)), D = Z.silaObrony(stan, m.kto, n) * Z.obronaMiasta(stan, m);
    return A + D > 0 ? ogr(A / (A + D), R.min, R.max) : R.min;
  };
  Z.kosztSzturmu = (stan, n, m) => ({ pieniadze: zaokr(Z.ZASADY.miasta.szturm.koszt * doplata(stan.narody[n]) * (m ? 1 + Z.ZASADY.wojna.powtorzenie * Z.ileAtakow(stan, n, 'szturm:' + (m.id || m)) : 1)), sur: Z.ZASADY.miasta.szturm.sur });
  // partner wspólnego ataku: z kim n walczy razem przeciw celowi (obaj wciąż w wojnie z nim)
  Z.partnerAtaku = function (stan, n, cel) {
    const w = (stan.wspolne || []).find(x => x.cel === cel && (x.a === n || x.b === n));
    if (!w) return null;
    const p = w.a === n ? w.b : w.a;
    return stan.narody[p] && stan.narody[p].zyje && Z.wWojnie(stan, p, cel) ? p : null;
  };
  // terytorium zmienia właściciela (wojna, powstanie): miasta na nim idą razem z nim;
  // przy wspólnym ataku miasta dzielą się na przemian między zdobywcę i jego partnera
  function przypiszMiasta(stan, t) {
    const zw = stan.t[t].w, lista = (stan.miasta || []).filter(m => m.t === t).sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const stary = lista.map(m => m.wl || m.kto).find(x => x && x !== zw), partner = stary ? Z.partnerAtaku(stan, zw, stary) : null;
    lista.forEach((m, i) => { const p = partner && i % 2 === 1; m.kto = p ? partner : zw; if (p) m.wsp = 1; else delete m.wsp; delete m.wl; delete m.okr; });   // wsp = miasto z podziału: stoi na ziemi sojusznika
  }
  // po zmianie właściciela ziemi budynki w miastach należą do tego, kto trzyma miasto (np. partner wspólnego ataku)
  function budynkiDoMiast(stan, t) {
    for (const [k, N] of Object.entries(stan.narody)) for (const o of N.obiekty.slice()) {
      if (o.t !== t || !o.m || o.wl || (o.poza && (o.przejety || k === stan.t[t].w))) continue;   // poza miastem: tylko budynki zostawione na cudzej ziemi
      const m = Z.miasto(stan, o.m), B = m && stan.narody[m.kto];
      if (!B || m.kto === k || m.wl) continue;
      N.obiekty.splice(N.obiekty.indexOf(o), 1); zdejmijBudynek(N, o.typ, o.s);
      const K = kopalnie(B, o.typ);
      if (K) K[o.s] = (K[o.s] || 0) + 1; else B.bud[o.typ] = (B.bud[o.typ] || 0) + 1;
      B.obiekty.push(o);
      synchronizuj(stan, k); synchronizuj(stan, m.kto);
    }
  }
  // koszty rozbudowy miasta, umocnień, nowego miasta i kolei
  Z.kosztMiasta = function (stan, n, id) {
    const m = Z.miasto(stan, id), R = Z.ZASADY.miasta;
    if (!m || m.poz >= R.lud.length - 1) return null;
    return { pieniadze: zaokr(R.rozbudowa[m.poz + 1] * doplata(stan.narody[n]) * Z.doplataTury(stan, n, m)), sur: R.stal[m.poz + 1] ? { cement: R.cement[m.poz + 1], stal: R.stal[m.poz + 1] } : { cement: R.cement[m.poz + 1] }, poziom: m.poz + 1 };
  };
  Z.kosztUmocnienMiasta = function (stan, n, id) {
    const m = Z.miasto(stan, id), R = Z.ZASADY.miasta.umocnienia;
    if (!m || (m.um || 0) >= R.koszt.length - 1) return null;
    return { pieniadze: zaokr(R.koszt[(m.um || 0) + 1] * doplata(stan.narody[n])), sur: {}, poziom: (m.um || 0) + 1 };
  };
  Z.kosztNowegoMiasta = (stan, n) => ({ pieniadze: zaokr(Z.ZASADY.miasta.nowe.koszt * doplata(stan.narody[n])), sur: Z.ZASADY.miasta.nowe.sur, tury: Z.ZASADY.miasta.nowe.tury });
  Z.kolejWTurze = (stan, N) => (N.kolejR === stan.runda ? N.kolejN || 1 : 0);
  Z.kosztKolei = function (stan, n) {
    const N = stan.narody[n], R = Z.ZASADY.kolej, P = Z.ZASADY.rozbudowa, poz = N.kolej || 0;
    if (poz >= R.max) return null;
    const cz = poz ? (P.poziomy[poz + 1] - P.poziomy[poz]) * P.cena : P.poziomy[1];   // poziom 0 (zniszczona) → 1: jak nowy budynek
    return { pieniadze: zaokr(R.koszt * cz * doplata(N) * (1 + P.wTurze * Z.kolejWTurze(stan, N))), sur: czescSurowcow(R.sur, cz), poziom: poz + 1 };
  };
  // Czy w punkcie p (terytorium t) n może założyć nowe miasto? null = może
  Z.bladNowegoMiasta = function (stan, n, t, p) {
    const R = Z.ZASADY.miasta.nowe;
    if (!stan.t[t] || stan.t[t].w !== n || !Array.isArray(p) || !p.every(Number.isFinite)) return 'Wskaż miejsce na terenie swojego państwa.';
    if (!Z.mozeUmocnic(stan, n, t, p)) return 'Tę część terytorium zajmuje wróg.';
    if ((stan.miasta || []).filter(m => m.kto === n).length >= R.max) return `Najwyżej ${R.max} miast.`;
    const blisko = (stan.miasta || []).find(m => odleglosc(m.p, p) < R.odstep);
    if (blisko) return `Za blisko miasta ${blisko.n} – nowe miasto musi stać co najmniej ${R.odstep}° od innych.`;
    return null;
  };
  // nazwa nowego miasta: najbliższa prawdziwa miejscowość (scenariusze/miasta.js) w promieniu 1,5°, inaczej „Nowe Miasto”
  Z.nazwaNowegoMiasta = function (stan, t, p) {
    const uzyte = new Set((stan.miasta || []).map(m => m.n)), K = ((global.MIASTA_TERYTORIA || {})[Z.daneScen(stan)] || {})[t];
    const kand = ((K && K.k) || []).filter(x => !uzyte.has(x[0])).map(x => ({ n: x[0], d: odleglosc([x[1], x[2]], p) })).filter(x => x.d <= 1.5).sort((a, b) => a.d - b.d);
    if (kand.length) return kand[0].n;
    let i = 1; while (uzyte.has(i === 1 ? 'Nowe Miasto' : `Nowe Miasto ${i}`)) i++;
    return i === 1 ? 'Nowe Miasto' : `Nowe Miasto ${i}`;
  };
  // nad morzem: w promieniu 0,8° od wybrzeża terytorium (punkty z narzedzia/miasta.js)
  Z.nadMorzem = function (stan, t, p) {
    const K = ((global.MIASTA_TERYTORIA || {})[Z.daneScen(stan)] || {})[t];
    return !!K && K.w.some(q => odleglosc(q, p) <= 0.8);
  };
  // linie kolejowe mniejszych krajów (mocarstwa budują same: js/kolej.js): w każdej lądowej części państwa (terytoria połączone granicą lądową) każde miasto łączy się
  // z najbliższym już połączonym (drzewo rozpinające); miasta za morzem nie mają torów – do rysowania na mapie
  Z.drzewoLinii = function (stan, n) {
    const lista = Z.miasta(stan, n).filter(m => !m.wl), linie = [];
    if (lista.length < 2) return linie;
    const czesc = {};   // terytorium → numer lądowej części państwa
    let nr = 0;
    for (const t0 of new Set(lista.map(m => m.t))) {
      if (czesc[t0] !== undefined) continue;
      const kolejka = [t0]; czesc[t0] = nr;
      while (kolejka.length) for (const [x, typ] of Object.entries(Z.sasiedzi(stan, kolejka.pop()) || {})) if (typ === 'l' && stan.t[x] && stan.t[x].w === n && czesc[x] === undefined) { czesc[x] = nr; kolejka.push(x); }
      nr++;
    }
    for (let c = 0; c < nr; c++) {
      const grupa = lista.filter(m => czesc[m.t] === c);
      const w = grupa.slice(0, 1), reszta = grupa.slice(1);
      while (reszta.length) {
        let naj = null;
        for (const a of w) for (const b of reszta) { const d = odleglosc(a.p, b.p); if (!naj || d < naj.d) naj = { a, b, d }; }
        linie.push([naj.a, naj.b]); reszta.splice(reszta.indexOf(naj.b), 1); w.push(naj.b);
      }
    }
    return linie;
  };
  // gotowy budynek z budowy: w mieście staje sam; poza miastem – człowiek wskazuje miejsce, komputer stawia sam
  function gotowyBudynek(stan, n, b) {
    const N = stan.narody[n], g = Z.gdzie(b.typ);
    let m = b.m ? Z.miasto(stan, b.m) : null;
    if (m && (m.kto !== n || m.okr || m.wl)) m = null;
    if (!m && g !== 'oboz') { const id = Z.najlepszeMiasto(stan, n, b.typ, !!b.poza, b.s); m = id ? Z.miasto(stan, id) : null; }
    if (m && !b.poza && g !== 'oboz') { N.obiekty.push({ typ: b.typ, s: b.s || null, t: m.t, p: Z.miejsceWMiescie(stan, m), m: m.id }); return `stoi w mieście ${m.n}`; }
    const x = { typ: b.typ, s: b.s || null };
    if (b.rk) x.rk = b.rk;
    if (m && g !== 'oboz') { x.m = m.id; x.poza = 1; }
    if (N.gracz === 'czlowiek' && !(m && (Z.BUDYNKI[b.typ].wybor || Z.BUDYNKI[b.typ].brzeg))) { N.czeka.push(x); return 'wskaż miejsce na mapie'; }   // kopalnia staje sama przy wybranym mieście, stocznia wojenna – na wybrzeżu
    postawSam(stan, n, x);
    return '';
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
      const kw = zaokr(N.skarb * 0.06); N.skarb = zaokr(N.skarb - kw); if (N.go) N.go.susza = stan.runda + Z.ZASADY.finanse.rola.suszaTury - 1;
      tekst = `Susza – straty w rolnictwie ${Z.kasa(kw)}${N.go ? `, plony o połowę mniejsze przez ${Z.ZASADY.finanse.rola.suszaTury} tury` : ''}`;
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
      const sur = wybierz(stan, Z.KOPALINY.filter(x => Z.SUROWCE[x].tony)), ile = 6;
      dodajSurowiec(stan, n, sur, ile); tekst = `Odkryto nowe złoże – ${Z.SUROWCE[sur].nazwa}: +${Z.ilosc(sur, ile)}`;
    } else if (typ === 'boom') {
      const kw = zaokr(Z.podatki(stan, n).netto * 0.6); N.skarb = zaokr(N.skarb + kw); tekst = `Boom eksportowy – dodatkowe wpływy ${Z.kasa(kw)}`;
    } else if (typ === 'przelom') {
      dodajUlamek(N, 'technologia', 0.4); tekst = 'Przełom naukowy – technologia w górę (+4 tys. naukowców)';
    } else if (typ === 'entuzjazm') {
      dodajUlamek(N, 'stabilnosc', 0.6); tekst = 'Fala entuzjazmu – poparcie +3%';
    } else {
      dodajUlamek(N, 'wojsko', 0.4); tekst = 'Napływ ochotników – piechota +20 tys. żołnierzy';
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
    if (stan.kryzys || stan.runda < 3 || los(stan) >= R.katastrofy.globalna * Z.poziomGry(stan).kryzysy) return;
    let typ = wybierz(stan, Object.keys(Z.KATASTROFY.globalne)); if (typ === 'zator' && !Object.keys(Z.scen(stan).ciesniny).length) typ = 'pandemia';   // kontynent bez cieśnin
    const K = Z.KATASTROFY.globalne[typ];
    stan.kryzys = { typ, do: stan.runda + K.tury };
    let opis = K.opis;
    if (typ === 'zator') { stan.kryzys.c = wybierz(stan, Object.keys(Z.scen(stan).ciesniny)); opis = `${Z.CIESNINY[stan.kryzys.c].nazwa} zablokowana przez wypadek – ${Z.CIESNINY[stan.kryzys.c].sur.map(x => Z.SUROWCE[x].nazwa.toLowerCase()).join(' i ')}: +50% ceny i tura dłużej dla wszystkich`; }
    if (typ === 'pandemia') for (const N of Object.values(stan.narody)) if (N.zyje && !zdN(N).bezKryzysow) N.d.stabilnosc = Math.max(R.minStabilnosc, N.d.stabilnosc - 1);
    wpis(stan, `🌍 Katastrofa globalna: ${K.nazwa} – ${opis} (${K.tury} tury).`, 'wazne', ludzie);
  }

  // ---- Początek tury państwa: podatki, budowy, dostawy, kontrakty, zużycie --------
  Z.rozpocznijTure = function (stan) {
    const n = Z.naTurze(stan), N = stan.narody[n], R = Z.ZASADY;
    if (!N || !N.zyje || N.tura === stan.runda) return;
    porzadkujKontyngenty(stan); porzadkujKontrakty(stan, Z.kontraktyNarodu(stan, n).length > 0);   // pełne sprawdzenie podaży, zanim kupiec dostanie dostawy
    przeliczFronty(stan);   // np. pokój zawarty w turze innego państwa: zajęte budynki wracają
    for (const o of N.obiekty) if (o.naprawa && stan.runda >= o.naprawa) { delete o.sab; delete o.naprawa; }   // odbudowa po sabotażu zakończona
    N.tura = stan.runda; N.raport = []; N.rozw = {}; N.ops = []; N.prog = {}; N.ataki = []; N.dary = []; N.spec = []; N.ul = N.ul || {}; N.sled = 0;
    if (N.eksRap) {   // co mniejsze kraje kupiły od ostatniej tury
      const x = Object.entries(N.eksRap); delete N.eksRap;
      N.raport.push(`🚢 Mniejsze kraje kupiły twój eksport: ${x.map(([s, q]) => `${Z.SUROWCE[s].nazwa.toLowerCase()} ${Z.ilosc(s, q[0])}`).join(', ')} – +${Z.kasa(x.reduce((a, q) => a + q[1][1], 0))}.`);
    }
    synchronizuj(stan, n);
    if (Z.mocarstwo(stan, n)) { const pkb = Z.pkbBudynkow(stan, n); N.roz = R.rozmiar.progi.filter(x => pkb >= x).length; }
    N.tarcze = N.tarcze.filter(d => d >= stan.runda);   // wygasła ochrona prewencyjna
    while (N.czeka.length) postawSam(stan, n, N.czeka.shift());   // budynki, którym gracz nie wskazał miejsca
    ludnosc(stan, n);     // polegli, przyrost ludności, nowe miasta
    skazenie(stan, n);    // po awarii reaktora (u siebie albo u sąsiada)
    oblezenia(stan, n);   // okrążone miasta zużywają zapasy
    const zd = zdN(N);
    // 1. podatki (i przywileje dla innych państw)
    const p = Z.podatki(stan, n);
    N.skarb = zaokr(N.skarb + p.netto + p.inne);
    if (p.inne) N.raport.push(`${zd.nazwa && (zd.dochod || zd.zaUmowe || zd.odKontraktow) ? zd.nazwa + ' i inne dochody' : 'Dochody z zagranicy'}: +${Z.kasa(p.inne)}.`);
    const daniny = Z.daniny(stan, n, p.brutto), nazwyDanin = { przywilej: 'przywileje', koncesja: 'koncesje', trybut: 'trybut dla patrona', siatka: 'obca siatka agentów' };
    if (N.cla > 0) N.raport.push(`🛃 Cła za towary przewożone przez twój kraj (od poprzedniej tury): +${Z.kasa(N.cla)}.`);
    N.cla = 0;
    N.raport.push(`Podatki: +${Z.kasa(p.netto)}${p.panstwo >= 1 ? `, po odjęciu ${Z.kasa(p.panstwo)} kosztów państwa` : ''}${p.oddaje ? ` (kolejne ${Z.kasa(p.oddaje)} oddano innym państwom: ${[...new Set(daniny.map(x => nazwyDanin[x.co]))].join(', ')})` : ''}.`);
    for (const x of daniny) stan.narody[x.dla].skarb = zaokr(stan.narody[x.dla].skarb + x.ile);
    finansujOpozycje(stan, n);
    hak('tura', stan, n, N);
    // korupcja: nowa afera w jednym z budynków (miejsce nieznane – trzeba je znaleźć śledztwem)
    if (stan.runda > 1 && los(stan) < Z.szansaKorupcji(stan, n)) {
      const o = zasiej(stan, n, 'kor', null);
      if (o) N.raport.push('💸 Nowa afera korupcyjna w jednym z twoich budynków – miejsce nieznane. Znajdziesz je śledztwem (Wywiad → Śledztwa).');
    }
    // bank złota: złoto leżące w banku drożeje
    if (N.bank && N.bank.ile > 0) N.bank.premia = Math.min(R.bank.max, Math.round((N.bank.premia + (zdN(N).bankProcent || R.bank.procent) * (1 + perk(N, 'zloto'))) * 1000) / 1000);
    // budynki, które co turę rozwijają dział (centra szkoleń, uczelnia, liceum); dofinansowanie zwiększa przyrost
    const pb = zdN(N).przyrostBudynkow || {}, pk = Z.pakiet(stan, n), dof = pk ? 1 + R.nauka.pakiety[pk.r].premia : 1;
    for (const [typ, B] of Object.entries(Z.BUDYNKI)) if (B.coTure && N.bud[typ]) for (const [k, v] of Object.entries(B.coTure)) dodajUlamek(N, k, v * mocTypu(N, typ) * (pb[k] || 1) * dof * (k === 'technologia' ? 1 + perk(N, 'nauka') : 1));
    const uni = Z.premiaDzielnic(stan, n, 'nauka');
    if (uni) dodajUlamek(N, 'technologia', uni);   // dzielnice uniwersyteckie miast od poziomu 5
    for (const o of N.obiekty) if (o.fuz && !o.wl && !nieDziala(N, o)) o.fuz.t++;   // firmy po fuzji rosną z każdą przepracowaną turą
    if (pk && pk.do === stan.runda) N.raport.push(`🎓 Ostatnia tura dofinansowania (${R.nauka.pakiety[pk.r].nazwa.toLowerCase()}).`);
    for (const k of stan.kopZag || []) if (k.od === n && k.za > 0 && --k.za <= 0) N.raport.push(`Gotowe: kopalnia za granicą – ${stan.narody[k.w].nazwa} (${Z.SUROWCE[k.s].nazwa.toLowerCase()}, ${Z.ilosc(k.s, Z.wydobycieZag(k))} na turę).`);
    for (const k of stan.kopZag || []) if (k.od === n && k.roz && --k.roz <= 0) { delete k.roz; k.poz = Z.poziomKopalniZag(k) + 1; N.raport.push(`Gotowe: większa kopalnia za granicą – ${stan.narody[k.w].nazwa} (${Z.SUROWCE[k.s].nazwa.toLowerCase()}, poziom ${k.poz}, ${Z.ilosc(k.s, Z.wydobycieZag(k))} na turę).`); }
    for (const i of stan.inwestycje) if (i.od === n && i.za > 0 && --i.za <= 0) N.raport.push(`Gotowe: firma zagraniczna – ${stan.narody[i.w].nazwa} (+${R.inwestycje.pkb} mld $ do twojego PKB).`);
    // 2. budowy
    for (const b of N.budowy) b.za--;
    for (const b of N.budowy.filter(b => b.za <= 0)) {
      const K = kopalnie(N, b.typ);
      if (K) K[b.s] = (K[b.s] || 0) + 1; else N.bud[b.typ]++;
      if (b.typ === 'atomowa') zdarzenie(stan, 'atom', n);
      if (b.typ === 'firma') N.licz.firmy = (N.licz.firmy || 0) + 1;
      if (Z.BUDYNKI[b.typ].fabryka) N.licz.fabryki = (N.licz.fabryki || 0) + 1;
      // w mieście budynek staje sam; poza miastem człowiek wskazuje miejsce na mapie w tej turze, komputer stawia sam
      const gdzie = gotowyBudynek(stan, n, b);
      N.raport.push(`Gotowe: ${Z.BUDYNKI[b.typ].nazwa}${b.s ? ' (' + Z.SUROWCE[b.s].nazwa + ')' : ''}${gdzie ? ' – ' + gdzie : ''}.`);
    }
    N.budowy = N.budowy.filter(b => b.za > 0);
    //    głowice jądrowe w produkcji
    if ((N.glowiceW || []).length) {
      N.glowiceW = N.glowiceW.map(x => x - 1);
      const gotowe = N.glowiceW.filter(x => x <= 0).length;
      N.glowiceW = N.glowiceW.filter(x => x > 0);
      if (gotowe) { zdarzenie(stan, 'glowica', n); N.glowice = (N.glowice || 0) + gotowe; wpis(stan, `☢️ ${N.nazwa} ma nową głowicę jądrową (razem ${N.glowice}).`, 'wazne', [n]); }
    }
    //    fortyfikacje w budowie
    for (const u of stan.umocnienia || []) if (u.kto === n && u.za > 0 && --u.za <= 0) { delete u.za; N.raport.push(`Gotowe: ${Z.UMOCNIENIA[u.typ].nazwa} (${Z.nazwaT(stan, u.t)}).`); }
    //    fabryki zbrojeniowe: produkcja zamówionego sprzętu (także dla innych państw)
    N.produkcja = N.produkcja || []; N.sprzet = N.sprzet || {};
    produkuj(stan, n);
    // 3. dostawy i wydobycie
    for (const d of N.dostawy) d.za--;
    for (const d of N.dostawy.filter(d => d.za <= 0)) {
      N.raport.push(`Dostawa: ${Z.SUROWCE[d.s].nazwa} – ${Z.ilosc(d.s, d.ile)}.`);
      dodajSurowiec(stan, n, d.s, d.ile);
    }
    N.dostawy = N.dostawy.filter(d => d.za > 0);
    //    kontrakty: kolejna dostawa wyrusza (płatność teraz, surowiec dotrze na początku następnej tury)
    for (const k of Z.kontraktyNarodu(stan, n)) {
      if (k.czarny && kontrolaPrzemytu(stan, k)) continue;
      for (let i = 0; i < (k.czarny ? R.kontrakty.czarny.naTure : 1) && k.zostalo > 0; i++) N.raport.push(dostawaKontraktu(stan, k));
      if (k.zostalo <= 0 && stan.kontrakty.includes(k)) { stan.kontrakty = stan.kontrakty.filter(x => x !== k); N.raport.push(`Kontrakt wygasł: ${opisKontraktu(k)} (${stan.narody[k.od].nazwa}). Możesz podpisać nowy.`); hak('wygaslKontrakt', stan, n, k); }
    }
    //    złoża się wyczerpują: po wydobyciu określonej ilości stopień złoża spada (ubogie nie spada)
    for (const [s, ile] of Object.entries(Z.wydobycieKopaln(stan, n))) {
      if (Z.stopienZloza(stan, n, s) <= 0) continue;
      N.wydobyte = N.wydobyte || {}; N.wyczerp = N.wyczerp || {};
      N.wydobyte[s] = Math.round(((N.wydobyte[s] || 0) + ile) * 1000) / 1000;
      const prog = R.zloza.wyczerpanie * Z.SUROWCE[s].wydobycie * R.zloza.mnoznik[Z.stopienZloza(stan, n, s) - 1];
      if (N.wydobyte[s] >= prog - 1e-9) {
        const byl = Z.nazwaZloza(stan, n, s);
        N.wyczerp[s] = (N.wyczerp[s] || 0) + 1; N.wydobyte[s] = Math.round((N.wydobyte[s] - prog) * 1000) / 1000;
        N.raport.push(`⛏️ Złoże się wyczerpuje: ${Z.SUROWCE[s].nazwa} – ${byl} → ${Z.nazwaZloza(stan, n, s)} (kopalnie wydobywają mniej).`);
      }
    }
    //    wydobycie może być ułamkowe (mała kopalnia surowca cennego: 5 kg na turę) – do magazynu trafiają pełne jednostki
    for (const [s, ile] of Object.entries(Z.wydobycie(stan, n, true))) {
      const razem = Math.round(((N.urobek[s] || 0) + ile) * 10000) / 10000, pelne = Math.floor(razem + 1e-9);   // zaokrąglenie: mnożniki poziomów i złóż dają długie ułamki
      N.urobek[s] = Math.max(0, Math.round((razem - pelne) * 10000) / 10000);
      if (pelne > 0) dodajSurowiec(stan, n, s, pelne);
    }
    if (Z.odlozDanine) Z.odlozDanine(stan, n);        // podbite mocarstwo: danina dla patrona schodzi z wydobycia przed zużyciem (js/satelity.js)
    Z.przerobTure(stan, n);   // huta i rafineria
    if (Z.odlozDanine) Z.odlozDanine(stan, n, true);
    //    koncesje gospodarcze: co turę część wydobycia (albo zapasu) wskazanego surowca dla żądającego
    for (const kon of (stan.koncesje || []).filter(x => x.od === n && x.typ === 'gospodarcza' && x.s && x.do > stan.runda && stan.narody[x.dla].zyje)) {
      const Rk = R.koncesje, w = Z.wydobycie(stan, n)[kon.s] || 0;
      const q = w > 0 ? Rk.wydobycie * w + (kon.resz || 0) : Math.min(Rk.zapasMax, Rk.zapas * N.sur[kon.s]);
      const ile = Math.max(0, Math.min(Math.floor(q + 1e-9), Math.floor(N.sur[kon.s])));
      kon.resz = w > 0 ? Math.max(0, Math.round((q - Math.floor(q + 1e-9)) * 1000) / 1000) : 0;
      if (ile > 0) { N.sur[kon.s] -= ile; dodajSurowiec(stan, kon.dla, kon.s, ile); N.raport.push(`💰 Koncesja gospodarcza: ${Z.SUROWCE[kon.s].nazwa} ${Z.ilosc(kon.s, ile)} dla: ${stan.narody[kon.dla].nazwa}.`); }
    }
    // 4. zużycie: najpierw obywatele, potem wojsko (ułamki czekają, aż uzbiera się pełna jednostka); uran elektrowni atomowych
    //    nie jest brakiem dla obywateli – bez niego elektrownia po prostu stoi
    const z = Z.zuzycie(stan, n);
    const zuzyj = potrzeby => {
      let brak = [];
      for (const [s, q] of Object.entries(potrzeby)) if (pobierz(N, s, q) < 1 - 1e-9 && s !== 'uran') brak.push(Z.SUROWCE[s].nazwa);
      return brak;
    };
    const brakC = zuzyj(z.cyw);
    if (brakC.length) {
      N.d.stabilnosc = Math.max(R.minStabilnosc, N.d.stabilnosc - 1);
      N.braki = stan.runda;
      N.raport.push(`⚠ Obywatelom zabrakło: ${brakC.join(', ')} – poparcie społeczne −5%.`);
    }
    Z.ropaZaPaliwo(stan, n, z.woj);   // na wojnie bez paliwa wojsko pali ropę
    const brakW = zuzyj(z.woj);
    N.zaop = !brakW.length;
    if (brakW.length) N.raport.push(`⚠ Wojsko bez zaopatrzenia (${brakW.join(', ')}) – walczy z połową siły (ciężarówki i samoloty transportowe łagodzą ten spadek).`);
    //    laboratoria: technologia wojska rośnie za kobalt (bez kobaltu – tyle, na ile go starczy)
    const lab = mocTypu(N, 'laboratorium');
    if (lab > 0 && Z.techWojska(N) < R.maxPoziom) {
      const cz = pobierz(N, 'kobalt', lab * R.nauka.kobalt), przed = Z.techWojska(N);
      N.tw = Math.min(R.maxPoziom, Math.round((przed + R.nauka.tw * lab * cz) * 1000) / 1000);
      if (cz < 1 - 1e-9) N.raport.push(`🔬 Laboratoriom zabrakło kobaltu – technologia wojska rośnie wolniej (${Z.fmtTw(N.tw)}).`);
      if (Math.floor(N.tw + 1e-9) > Math.floor(przed + 1e-9)) N.raport.push(`🔬 Technologia wojska: ${Z.fmtTw(N.tw)}.`);
    }
    //    elektrownie atomowe: awaria reaktora (rzadka; lepsza technologia wojska – rzadziej)
    if (stan.runda > 1) for (const o of N.obiekty.filter(x => x.typ === 'atomowa' && !x.stoi)) if (los(stan) < Z.ryzykoReaktora(stan, n, o)) awariaReaktora(stan, n, o, '');
    // 5. stabilność zbliża się do poziomu docelowego (sytuacja kraju), a PKB trafia do historii (wzrost gospodarczy)
    synchronizuj(stan, n);
    const cs = Z.celStabilnosci(stan, n), teraz = poziomy(N).stabilnosc, roznica = cs.cel - teraz;
    if (Math.abs(roznica) > 0.001) dodajUlamek(N, 'stabilnosc', Math.sign(roznica) * Math.min(Math.abs(roznica), R.stabilnosc.dryf));
    N.pkbHist = (N.pkbHist || []).concat(Math.round(Z.pkbBudynkow(stan, n) * 10) / 10).slice(-5);
    // kryzys państwa przy bardzo niskiej stabilności
    // stały przyrost ze zdolności (np. Mosad: +20 agentów co turę; pełny krok po zebraniu 100)
    for (const [k, v] of Object.entries(zd.przyrost || {})) dodajUlamek(N, k, v);
    // wymiana technologii: sojusznik z wyższą technologią pomaga nadrabiać
    if (stan.sojusze.length && Z.sojusznicyTraktatowi(stan, n).some(x => stan.narody[x].d.technologia > N.d.technologia)) dodajUlamek(N, 'technologia', R.sojusz.technologia);
    // katastrofa lokalna
    if (stan.runda > 1 && los(stan) < R.katastrofy.lokalna * (N.kat || 1) * (Z.wplywKlimatu ? Z.wplywKlimatu(stan).katastrofy : 1) * (1 - perk(N, 'szczescie'))) katastrofaLokalna(stan, n);
    if (stan.runda > 1 && los(stan) < R.szczescie * (1 + perk(N, 'szczescie'))) dobreWydarzenie(stan, n);
    if (!zd.bezChaosu && N.d.stabilnosc <= -4 && los(stan) < 0.3) {
      const mozliwe = Object.keys(Z.DZIALY).filter(k => !Z.DZIALY[k].minus && !Z.DZIALY[k].pochodny && k !== 'stabilnosc' && N.d[k] > 0);
      if (mozliwe.length) {
        const k = wybierz(stan, mozliwe);
        N.d[k]--;
        N.raport.push(`⚠ Chaos w państwie: ${Z.DZIALY[k].nazwa} ${Z.zmiana(k, N.d[k] + 1, N.d[k])}.`);
      }
    }
    // 7. zadania: nowe w miejsce wykonanych, sprawdzenie postępu
    synchronizuj(stan, n);
    hak('poczatek', stan, n, N);
    uzupelnijZadania(stan, n);
    sprawdzZadania(stan, n);
  };

  // ---- Akcje graczy (jedyna droga zmiany stanu w trakcie tury) ------------------
  // Zwraca { ok: true, tekst } albo { ok: false, blad }
  const GROZNE = new Set(['wojna', 'atak', 'specjalna', 'odpowiedz', 'ultimatum', 'prosba', 'operacja', 'koniecTury', 'eksport', 'opozycja', 'szturm']);
  const FRONTOWE = new Set(['wojna', 'atak', 'specjalna', 'odpowiedz', 'prosba', 'pokoj', 'szturm']);
  Z.akcja = function (stan, n, a) {
    if (stan.koniec && stan.koniec.zamknieta) return { ok: false, blad: 'Gra zakończona.' };
    const N = stan.narody[n];
    if (!N || !N.zyje) return { ok: false, blad: 'To państwo nie istnieje.' };
    const zawsze = a.typ === 'odpowiedz' || a.typ === 'wybierzZestaw' || a.typ === 'wybierzPakiet' || a.typ === 'przelosuj';
    if (!zawsze && Z.naTurze(stan) !== n) return { ok: false, blad: 'To nie jest tura tego państwa.' };
    if (!zawsze && N.zestawy) return { ok: false, blad: 'Najpierw wybierz zestaw bonusów.' };
    const f = AKCJE[a.typ];
    if (!f) return { ok: false, blad: 'Nieznana akcja.' };
    const zrobione = N.zad ? N.zad.zrobione.length : 0;
    const w = f(stan, n, a, N);
    if (w.ok) { synchronizuj(stan, n); if (a.cel && stan.narody[a.cel]) synchronizuj(stan, a.cel); }   // PKB, korupcja, wpływy
    if (w.ok && FRONTOWE.has(a.typ)) przeliczFronty(stan);   // front mógł się przesunąć: budynki za linią frontu, fortyfikacje
    if (w.ok && (stan.kontyngenty || []).length) porzadkujKontyngenty(stan);
    if (w.ok && (stan.kontrakty || []).length && GROZNE.has(a.typ)) porzadkujKontrakty(stan);   // po akcjach, które mogą wywołać wojnę albo upadek państwa
    if (w.ok && N.zad) {
      sprawdzZadania(stan, n);
      if (N.zad.zrobione.length > zrobione) w.zadania = N.zad.zrobione.slice(zrobione).map(z => `Zadanie wykonane: ${z.nazwa}. Wybierz nagrodę.`);
    }
    if (w.ok) hak('akcja', stan, n, a, w, N);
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
    // przejmowanie statków: liczy się flota państwa, do którego płynie transport (jego eskorta);
    // blokada szlaku: najsilniejsza flota, która z niego korzysta
    const lup = rodzaj === 'kaperstwo' ? Z.lupNaSzlaku(stan, n, szlak) : null;
    const cele = lup ? [lup.kto] : Z.celeNaSzlaku(stan, n, szlak);
    const ja = Z.silaRodzaju(stan, n, 'flota'), flota = cele.length ? Math.max(...cele.map(x => Z.silaRodzaju(stan, x, 'flota', n))) : 0;
    return ogr(0.6 + 0.12 * Math.log2((ja + 0.1) / (flota + 0.1)), 0.15, 0.9);
  };
  function operacjaNaSzlaku(stan, n, a, N, S) {
    const R = Z.ZASADY, Sz = Z.SZLAKI[a.szlak], D = Z.RODZAJE_WOJSK[S.rodzaj];
    if (!Sz) return { ok: false, blad: 'Wybierz szlak morski.' };
    const brak = Z.brakSprzetu(stan, n, S.wym);
    if (brak) return { ok: false, blad: brak };
    if (N.spec.includes(S.rodzaj)) return { ok: false, blad: `${D.nazwa}: operacja specjalna była już w tej turze.` };
    const lup = a.rodzaj === 'kaperstwo' ? Z.lupNaSzlaku(stan, n, a.szlak) : null;
    if (a.rodzaj === 'kaperstwo' && !lup) return { ok: false, blad: 'Tym szlakiem nie płynie teraz żaden obcy transport.' };
    if (a.rodzaj === 'blokadaSzlaku' && Z.blokadaSzlaku(stan, a.szlak)) return { ok: false, blad: 'Ten szlak jest już zablokowany.' };
    const k = Z.kosztSpecjalnej(stan, n, a.rodzaj), b = niestac(N, k);
    if (b) return { ok: false, blad: b };
    zaplac(N, k); N.spec.push(S.rodzaj);
    const tarcza = lup ? odparty(stan, lup.kto) : false;   // ochrona prewencyjna właściciela transportu
    const udana = los(stan) < Z.szansaNaSzlaku(stan, n, a.szlak, a.rodzaj) * (lup && Z.eskorta(stan, lup.kto) ? Z.ZASADY.specjalne18.eskorta : 1) && !tarcza;
    let skutek, kto = [n];
    if (!udana) {
      const straty = stratyOperacji(stan, n, S.wym);
      skutek = `${tarcza ? '🛡️ atak odparty – transport był chroniony' : 'operacja nieudana'}${straty ? ` – straty własne: ${straty}` : ' – bez strat'}`;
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
    if (udana) { N.licz.spec++; N.licz['s_' + a.rodzaj] = (N.licz['s_' + a.rodzaj] || 0) + 1; N.licz.bojowe++; }
    wpis(stan, `${S.ikona} ${N.nazwa}: ${S.nazwa.toLowerCase()} (${Sz.nazwa}) – ${skutek}.`, 'wojna', kto);
    return { ok: true, udana, tekst: `${S.nazwa}: ${skutek}.` };
  }

  const AKCJE = {
    wybierzZestaw(stan, n, a, N) {
      if (!N.zestawy || !N.zestawy[a.i]) return { ok: false, blad: 'Brak karty do wyboru.' };
      wybierzZestaw(stan, n, a.i);
      return { ok: true, tekst: 'Karta wybrana.' };
    },
    // pakiet zamiast karty { id }: pięć stałych bonusów (Z.PAKIETY), losuje się wysokość każdego
    wybierzPakiet(stan, n, a, N) {
      if (!N.zestawy) return { ok: false, blad: 'Bonusy startowe zostały już wybrane.' };
      if (!Object.prototype.hasOwnProperty.call(Z.PAKIETY, a.id)) return { ok: false, blad: 'Nie ma takiego pakietu.' };
      wezPakiet(stan, n, a.id, stan);
      return { ok: true, wyniki: N.odkryte.zetony, dod: N.odkryte.dod };
    },
    // jeszcze jedno losowanie bonusu nr i z pakietu (lepszy wynik zostaje)
    przelosuj(stan, n, a) {
      const i = Math.floor(+a.i), b = Z.bladPrzelosowania(stan, n, i); if (b) return { ok: false, blad: b };
      const lepiej = przelosuj(stan, n, i); return { ok: true, lepiej, udana: lepiej };
    },
    // --- surowce ---
    // kontrakt z dostawcą: { od, s, ile (na turę), tury (4/8/12) } – pierwsza dostawa wyrusza od razu;
    // czarny = przemyt: „tury” to liczba dostaw, idą po dwie na turę (ZASADY.kontrakty.czarny)
    kontrakt(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty, S = Z.SUROWCE[a.s], D = stan.narody[a.od], ile = calk(a.ile), tury = calk(a.tury);
      if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Kontrakty podpisują tylko mocarstwa.' };
      if (!S || !D || !zywy(stan, n, a.od)) return { ok: false, blad: 'Nie ma takiej oferty.' };
      if (!K.czas[tury]) return { ok: false, blad: `Kontrakt można podpisać na ${Object.keys(K.czas).join(', ')} tur.` };
      if (ile < 1) return { ok: false, blad: 'Podaj ilość na turę (co najmniej 1).' };
      const cz = !!a.czarny, C = K.czarny;
      if (cz && D.gracz === 'czlowiek') return { ok: false, blad: `${D.nazwa}: przemytu od innego gracza nie da się kupić bez jego wiedzy – umówcie zwykły kontrakt w negocjacjach.` };
      if (cz && Z.przemyt(stan, n).length >= C.max) return { ok: false, blad: `Możesz mieć naraz najwyżej ${C.max} kontrakty przemytnicze.` };
      if (!cz && Z.wolneKontrakty(stan, n) <= 0) return { ok: false, blad: `Masz już ${Z.kontraktyNarodu(stan, n).filter(k => !k.czarny).length} kontraktów – to twój limit. Więcej dają placówki dyplomatyczne, port i umowy handlowe.` };
      const c = Z.cenaKontraktu(stan, n, a.od, a.s, tury, cz);
      if (c.odmowa) return { ok: false, blad: `${D.nazwa} odmawia: ${c.odmowa}.` };
      const wolne = Z.wolneDla(stan, n, a.od, a.s);
      if (wolne <= 0) return { ok: false, blad: `${D.nazwa}: cały eksport (${S.nazwa}) jest już sprzedany innym.` };
      if (ile * (cz ? C.naTure : 1) > wolne) return { ok: false, blad: `${D.nazwa} ma jeszcze wolne tylko ${Z.ilosc(a.s, wolne)} na turę${cz ? ` – przemyt to ${C.naTure} dostawy na turę, więc jedna może mieć najwyżej ${Z.ilosc(a.s, Math.floor(wolne / C.naTure))}` : ''}.` };
      const pierwsza = Z.kosztPierwszejDostawy(stan, n, a.od, a.s, ile, c.cena, cz);
      if (N.skarb < pierwsza) return { ok: false, blad: `Za mało pieniędzy na pierwszą dostawę (potrzeba ${Z.kasa(pierwsza)}).` };
      const k = { id: stan.nastepneId++, od: a.od, dla: n, s: a.s, ile, cena: c.cena, zostalo: tury, tury, start: stan.runda, brak: 0 };
      if (cz) k.czarny = true;
      stan.kontrakty.push(k);
      Z.zmienRelacje(stan, n, a.od, K.relacje);
      N.licz.kontrakty = (N.licz.kontrakty || 0) + 1;
      if (cz) {
        const opis = [];
        for (let i = 0; i < C.naTure && k.zostalo > 0; i++) opis.push(dostawaKontraktu(stan, k));
        return { ok: true, tekst: `Przemyt umówiony: ${D.nazwa}, ${tury} dostaw po ${Z.ilosc(a.s, ile)}, dwie na turę, po ${Z.kasa(c.cena)} za ${Z.jednostkaSurowca(a.s) === 't' ? '1000 t' : '10 kg'}. ${ile <= C.odReki ? 'Małe partie – towar jest od razu w magazynie.' : 'Pierwsze dostawy dotrą w następnej turze.'} Szansa wykrycia: ${Math.round(Z.wykryciePrzemytu(stan, n) * 100)}% na turę.` };
      }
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
    // rynek krajowy zwykłych państw (nie mocarstw): same się zaopatrują, nie zabierają podaży z kontraktów
    zaopatrzenie(stan, n, a, N) {
      const K = Z.ZASADY.kontrakty.krajowy, S = Z.SUROWCE[a.s], ile = calk(a.ile);
      if (Z.mocarstwo(stan, n)) return { ok: false, blad: 'Mocarstwa kupują surowce w kontraktach.' };
      if (!S || ile < 1 || ile > K.ile) return { ok: false, blad: 'Zła ilość.' };
      N.krajowy = N.krajowy && N.krajowy.r === stan.runda ? N.krajowy : { r: stan.runda, ile: 0 };
      if (N.krajowy.ile >= K.naTure) return { ok: false, blad: 'Limit zakupów w tej turze.' };
      // najpierw towar mocarstw: kraj kupuje wolny eksport tego, z kim ma najlepsze relacje
      const od = Z.sprzedawcaDlaKraju(stan, n, a.s, ile);
      if (od) {
        const X = stan.narody[od], c = zaokr(ile * S.cena * K.odMocarstw * Z.cenaSwiata(stan, a.s));
        if (N.skarb < c) return { ok: false, blad: 'Za mało pieniędzy.' };
        N.skarb = zaokr(N.skarb - c); N.krajowy.ile++; X.sur[a.s] -= ile; X.skarb = zaokr(X.skarb + c);
        if (!X.eksDr || X.eksDr.r !== stan.runda) X.eksDr = { r: stan.runda, s: {} };
        X.eksDr.s[a.s] = (X.eksDr.s[a.s] || 0) + ile;
        if (X.gracz === 'czlowiek') { X.eksRap = X.eksRap || {}; const q = X.eksRap[a.s] = X.eksRap[a.s] || [0, 0]; q[0] += ile; q[1] = zaokr(q[1] + c); }
        N.dostawy.push({ s: a.s, ile, za: 1 });
        return { ok: true, tekst: `Zakup: ${S.nazwa} – ${Z.ilosc(a.s, ile)} (${X.nazwa}).` };
      }
      const koszt = zaokr(ile * Z.cenaKrajowa(stan, n, a.s));
      if (N.skarb < koszt) return { ok: false, blad: 'Za mało pieniędzy.' };
      N.skarb = zaokr(N.skarb - koszt); N.krajowy.ile++;
      N.dostawy.push({ s: a.s, ile, za: 1 + (Z.blokadySurowcow(stan, n).has(a.s) ? 1 : 0) });
      return { ok: true, tekst: `Zakup: ${S.nazwa} – ${Z.ilosc(a.s, ile)}.` };
    },
    // sprzedaż porcjami { s, porcje } (albo { s, ile } – ile jednostek, liczone w pełnych porcjach): każda porcja obniża cenę świata
    sprzedaj(stan, n, a, N) {
      const S = Z.SUROWCE[a.s], R = Z.ZASADY.rynek;
      if (!S) return { ok: false, blad: 'Nie ma takiego surowca.' };
      const chce = a.porcje !== undefined ? calk(a.porcje) : Math.floor(calk(a.ile) / R.porcja);
      const wolne = Z.porcjeDoSprzedazy(stan, n, a.s), mam = Math.floor((N.sur[a.s] || 0) / R.porcja);
      if (chce < 1) return { ok: false, blad: `Sprzedaje się porcjami po ${Z.ilosc(a.s, R.porcja)}.` };
      if (wolne <= 0) return { ok: false, blad: `${S.nazwa}: w tej turze sprzedano już ${Z.limitPorcji(stan, n)} porcji – więcej rynek nie przyjmie.` };
      if (mam < 1) return { ok: false, blad: `Za mało surowca – porcja to ${Z.ilosc(a.s, R.porcja)}.` };
      const porcje = Math.min(chce, wolne, mam), kw = sprzedazPorcji(stan, n, a.s, porcje, true);
      N.sur[a.s] -= porcje * R.porcja; N.skarb = zaokr(N.skarb + kw);
      N.sprzedaz = N.sprzedaz || {};
      const x = N.sprzedaz[a.s] && N.sprzedaz[a.s].r === stan.runda ? N.sprzedaz[a.s] : { r: stan.runda, ile: 0 };
      x.ile += porcje; N.sprzedaz[a.s] = x;
      return { ok: true, tekst: `Sprzedano: ${S.nazwa} – ${Z.ilosc(a.s, porcje * R.porcja)} za ${Z.kasa(kw)}. Cena na świecie: ${Math.round(Z.cenaRynkowa(stan, a.s) * 100)}% zwykłej.` };
    },
    mobilizacja(stan, n, a, N) {
      if (N.mob === stan.runda) return { ok: false, blad: 'Mobilizacja już trwa w tej turze.' };
      if (!(Z.poziomKolei(N) > 0)) return { ok: false, blad: 'Bez działającej kolei nie ma mobilizacji – odbuduj sieć kolejową (Sklep → Kolej).' };
      const k = Z.kosztMobilizacji(stan, n), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.mob = stan.runda;
      return { ok: true, tekst: `Mobilizacja: siła wojska +${Math.round((Z.premiaMobilizacji(N) - 1) * 100)}% do końca tej tury (kolej poziom ${N.kolej}).` };
    },
    // --- miasta i kolej ---
    // rozbudowa miasta o poziom { m } – od razu; kolejny poziom w tej samej turze drożej
    rozbudujMiasto(stan, n, a, N) {
      const m = Z.miasto(stan, a.m);
      if (!m || m.kto !== n || m.za > 0) return { ok: false, blad: 'Wybierz jedno ze swoich miast.' };
      if (m.wl) return { ok: false, blad: `${m.n}: zdobytego miasta nie rozbudujesz – wróg może je odbić.` };
      if (m.okr) return { ok: false, blad: `${m.n}: miasto jest okrążone.` };
      const k = Z.kosztMiasta(stan, n, m.id);
      if (!k) return { ok: false, blad: `${m.n}: to już najwyższy poziom.` };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); m.poz = k.poziom; liczRozb(stan, m);
      const R = Z.ZASADY.miasta;
      return { ok: true, tekst: `${m.n}: poziom ${m.poz} – do ${Z.liczba(Z.maxLudnosc(m), 0)} tys. mieszkańców, ${Z.miejscaMiasta(stan, m)} budynków, budynki w mieście +${Math.round(100 * R.pkb[m.poz])}% PKB${R.dzielnice[m.poz] ? `, nowość: ${R.dzielnice[m.poz].nazwa} (${R.dzielnice[m.poz].opis})` : ''}.` };
    },
    // umocnienia miasta o poziom { m } – od razu
    umocnijMiasto(stan, n, a, N) {
      const m = Z.miasto(stan, a.m);
      if (!m || m.kto !== n || m.za > 0) return { ok: false, blad: 'Wybierz jedno ze swoich miast.' };
      const k = Z.kosztUmocnienMiasta(stan, n, m.id);
      if (!k) return { ok: false, blad: `${m.n}: umocnienia mają już najwyższy poziom.` };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); m.um = k.poziom;
      return { ok: true, tekst: `${m.n}: umocnienia poziom ${m.um} – obrona przy szturmie +${Math.round(m.um * Z.ZASADY.miasta.umocnienia.obrona * 100)}%.` };
    },
    // nowe miasto { t, p, nazwa? } – gotowe za kilka tur
    miasto(stan, n, a, N) {
      const p = Array.isArray(a.p) ? [zaokr(+a.p[0], 100), zaokr(+a.p[1], 100)] : null, bl = Z.bladNowegoMiasta(stan, n, a.t, p);
      if (bl) return { ok: false, blad: bl };
      const k = Z.kosztNowegoMiasta(stan, n), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      const nazwa = typeof a.nazwa === 'string' && a.nazwa.trim() ? a.nazwa.trim().slice(0, 30) : Z.nazwaNowegoMiasta(stan, a.t, p);
      stan.miasta.push({ id: 'm' + stan.nastepneId++, n: nazwa, kto: n, r: n, t: a.t, p, poz: 1, lud: Z.ZASADY.miasta.nowe.lud, um: 0, morze: Z.nadMorzem(stan, a.t, p) ? 1 : 0, stol: 0, za: k.tury });
      N.licz.noweMiasta = (N.licz.noweMiasta || 0) + 1;
      return { ok: true, tekst: `Nowe miasto: ${nazwa} (${Z.nazwaT(stan, a.t)}) – gotowe za ${k.tury} tury${Z.nadMorzem(stan, a.t, p) ? '; leży nad morzem (można w nim zbudować port)' : ''}.` };
    },
    // rozbudowa kolei o poziom – od razu; kolejny poziom w tej samej turze drożej
    kolej(stan, n, a, N) {
      const k = Z.kosztKolei(stan, n);
      if (!k) return { ok: false, blad: 'Kolej ma już najwyższy poziom.' };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.kolej = k.poziom; N.kolejN = Z.kolejWTurze(stan, N) + 1; N.kolejR = stan.runda;
      const R = Z.ZASADY.kolej;
      return { ok: true, tekst: `Kolej: poziom ${N.kolej} – mobilizacja ×${Z.liczba(R.mobilizacja[N.kolej], 2)}, PKB +${Math.round(R.pkb[N.kolej] * 100)}%, podwójna dostawa od sąsiadów ${Math.round(R.dostawa[N.kolej] * 100)}%.` };
    },
    // szturm okrążonego miasta wroga { m } (działanie wojenne)
    szturm(stan, n, a, N) {
      const m = Z.miasto(stan, a.m), R = Z.ZASADY.miasta.szturm;
      if (!m) return { ok: false, blad: 'Nie ma takiego miasta.' };
      const cel = m.kto, C = stan.narody[cel];
      if (cel === n) return { ok: false, blad: 'To twoje miasto.' };
      if (!Z.wWojnie(stan, n, cel)) return { ok: false, blad: `Nie prowadzisz wojny z państwem ${C.nazwa}.` };
      if (!m.okr || m.okr.zw !== n) return { ok: false, blad: `${m.n}: szturmujesz tylko miasto okrążone przez twoje wojska (za linią frontu).` };
      if (Z.ileAtakow(stan, n, 'szturm:' + m.id) >= Z.ZASADY.wojna.powtorzen) return { ok: false, blad: `${m.n}: szturm był już ${Z.ZASADY.wojna.powtorzen} razy w tej turze.` };
      if (Z.zolnierze(N) < R.piechota) return { ok: false, blad: `Szturm: potrzeba co najmniej ${R.piechota} tys. żołnierzy piechoty.` };
      if (Z.ileSprzetu(N, 'm109') < R.haubice) return { ok: false, blad: `Szturm: potrzeba co najmniej ${R.haubice} haubic (${Z.nazwaSprzetu(stan, 'm109')}).` };
      const k = Z.kosztSzturmu(stan, n, m), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.ataki.push('szturm:' + m.id);
      const tarcza = odparty(stan, cel), szansa = Z.szansaSzturmu(stan, n, m), udany = !tarcza && los(stan) < szansa;
      const krok = Z.DZIALY.wojsko.jedn.krok;
      let tekst;
      if (udany) {
        polegli(N, R.zwyciestwo / krok);
        m.lud = Math.max(Z.ZASADY.miasta.minLud, zaokr(m.lud * (1 - R.ludnosc), 10));
        N.licz.bojowe++;
        tekst = `Szturm: ${m.n} zdobyte! Tracisz ${R.zwyciestwo} tys. żołnierzy, miasto traci ${Math.round(R.ludnosc * 100)}% mieszkańców`;
        kapitulacja(stan, m, n, 'szturm');
        const w = Z.wojna(stan, n, cel);   // ostatnie miasto na zajętej ziemi: teren (albo cały kraj) od razu twój
        if (w && w.mst && Z.postep(stan, n, cel) >= 99 && !Z.miastaNaFroncie(stan, n, cel).length) zdobycz(stan, w, n, cel);
      } else {
        polegli(N, R.porazka / krok);
        tekst = `Szturm: ${m.n} – ${tarcza ? '🛡️ obrońca był przygotowany (ochrona prewencyjna)' : 'natarcie odparte'}; tracisz ${R.porazka} tys. żołnierzy`;
      }
      wpis(stan, `🏰 ${N.nazwa} → ${C.nazwa}: ${tekst.toLowerCase()}.`, 'wojna', [n, cel]);
      return { ok: true, udana: udany, tekst: tekst + '.' };
    },
    // --- korupcja i obce siatki: śledztwo w kole na mapie { p: [szer., dł.] }, wymiana kadry { i }, wydalenie agentów { i } ---
    sledztwo(stan, n, a, N) {
      // wersja 18: śledztwo obejmuje jedno miasto i budynki w zasięgu jego dojazdu (a.miasto albo punkt a.p przy mieście)
      if (!a.miasto && (!Array.isArray(a.p) || !Number.isFinite(+a.p[0]) || !Number.isFinite(+a.p[1]))) return { ok: false, blad: 'Wybierz miasto śledztwa.' };
      const lim = Z.limitSledztw(stan, n);
      if ((N.sled || 0) >= lim) return { ok: false, blad: `W tej turze możesz prowadzić najwyżej ${lim} ${lim === 1 ? 'śledztwo' : 'śledztwa'} (więcej daje silniejszy kontrwywiad).` };
      const m = Z.miastoSledztwa(stan, n, a);
      if (!m) return { ok: false, blad: 'Wskaż swoje miasto (albo miejsce w zasięgu dojazdu do niego).' };
      const wKole = N.obiekty.map((o, i) => ({ o, i })).filter(x => x.o.m === m.id);
      if (!wKole.length) return { ok: false, blad: `${m.n}: w tym mieście i wokół niego nie ma twoich budynków.` };
      const koszt = Z.kosztSledztwa(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy na śledztwo (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      N.sled = (N.sled || 0) + 1; N.licz.sledztwa = (N.licz.sledztwa || 0) + 1;
      const kor = [], siat = [];
      for (const { o } of wKole) {
        if (o.kor && !o.korW && los(stan) < Z.szansaSledztwa(stan, n, null)) { o.korW = 1; kor.push(o); }
        if (o.siatka && !o.siatkaW && los(stan) < Z.szansaSledztwa(stan, n, o)) { o.siatkaW = 1; siat.push(o); }
      }
      const nazwa = o => `${Z.BUDYNKI[o.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)})`;
      const sponsor = o => (stan.narody[o.siatka] ? stan.narody[o.siatka].nazwa : 'nieznany sponsor');
      const czesci = [];
      if (kor.length) czesci.push(`afery korupcyjne: ${kor.map(nazwa).join(', ')} – wymień kadrę w tych budynkach`);
      if (siat.length) czesci.push(`obce siatki agentów: ${siat.map(o => `${nazwa(o)} – ${sponsor(o)}`).join(', ')} – możesz wydalić agentów`);
      return { ok: true, udana: !!(kor.length || siat.length), znalezione: kor.length + siat.length,
        tekst: `Śledztwo – ${m.n} (${wKole.length} ${wKole.length === 1 ? 'budynek' : wKole.length < 5 ? 'budynki' : 'budynków'}, ${Z.kasa(koszt)}): ${czesci.length ? czesci.join('; ') : 'nic nie znaleziono – to nie znaczy, że nic tam nie ma'}.` };
    },
    kadra(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !o.kor) return { ok: false, blad: 'W tym budynku nie ma afery korupcyjnej.' };
      if (!o.korW) return { ok: false, blad: 'Najpierw wykryj aferę śledztwem.' };
      const koszt = Z.kosztKadry(stan, n, i);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy na wymianę kadry (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); delete o.kor; delete o.korW;
      N.licz.kadra = (N.licz.kadra || 0) + 1;
      return { ok: true, tekst: `${Z.BUDYNKI[o.typ].nazwa} (${Z.nazwaT(stan, o.t)}): nowa kadra za ${Z.kasa(koszt)} – afera zamknięta, budynek pracuje dalej.` };
    },
    wydal(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !o.siatka) return { ok: false, blad: 'W tym budynku nie ma obcej siatki.' };
      if (!o.siatkaW) return { ok: false, blad: 'Najpierw wykryj siatkę śledztwem.' };
      const s = o.siatka, S = stan.narody[s], R = Z.ZASADY.sledztwo;
      delete o.siatka; delete o.siatkaW;
      N.licz.wydaleni = (N.licz.wydaleni || 0) + 1;
      if (S && S.zyje) {
        Z.zmienRelacje(stan, n, s, -R.wydalenie);
        wpis(stan, `🎭 ${N.nazwa} wydala agentów państwa ${S.nazwa} wykrytych w budynku: ${Z.BUDYNKI[o.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)}).`, 'tajne', [n, s]);
      }
      return { ok: true, tekst: `Agenci wydaleni${S ? ` (${S.nazwa}, relacje −${R.wydalenie})` : ''} – siatka rozbita.` };
    },
    // --- placówki: ambasada albo konsulat w innym państwie { cel, rodzaj }; konsulat można podnieść do ambasady ---
    placowka(stan, n, a, N) {
      const R = Z.ZASADY.placowki, P = R[a.rodzaj], cel = a.cel;
      if (!P || !['ambasada', 'konsulat'].includes(a.rodzaj)) return { ok: false, blad: 'Nie ma takiej placówki.' };
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Wybierz państwo.' };
      const C = stan.narody[cel], jest = Z.placowka(stan, n, cel);
      if (Z.wWojnie(stan, n, cel)) return { ok: false, blad: `${C.nazwa}: w czasie wojny nie otworzysz placówki.` };
      if (Z.relacja(stan, n, cel) < R.minRelacje) return { ok: false, blad: `${C.nazwa}: za złe relacje (potrzeba co najmniej ${R.minRelacje}).` };
      if (jest && (jest.rodzaj === 'ambasada' || a.rodzaj === 'konsulat')) return { ok: false, blad: `${C.nazwa}: masz już tam ${R[jest.rodzaj].nazwa.toLowerCase()}.` };
      const koszt = Z.kosztPlacowki(stan, n, a.rodzaj, cel);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      const wklad = P.dyplomacja - (jest ? jest.wklad : 0);
      const G = R.gospodarz[a.rodzaj];
      dodajUlamek(C, 'dyplomacja', G.dyplomacja - (jest ? jest.wkladG || 0 : 0));   // gospodarz też zyskuje
      if (jest) { jest.rodzaj = a.rodzaj; jest.wklad = P.dyplomacja; jest.wkladG = G.dyplomacja; }
      else { stan.placowki = stan.placowki || []; stan.placowki.push({ kto: n, w: cel, rodzaj: a.rodzaj, wklad: P.dyplomacja, wkladG: G.dyplomacja, od: stan.runda }); N.licz.placowki = (N.licz.placowki || 0) + 1; }
      if (a.rodzaj === 'ambasada') N.licz.ambasady = (N.licz.ambasady || 0) + 1;
      dodajUlamek(N, 'dyplomacja', wklad);
      Z.zmienRelacje(stan, n, cel, 3);
      if (wazne(stan, n, cel) && C.gracz === 'czlowiek') wpis(stan, `🏛️ ${N.nazwa} otwiera u ciebie: ${P.nazwa.toLowerCase()} (podatki +${lb(G.podatki * 100)}%, tańsze kontrakty u tego państwa).`, 'dyplomacja', [n, cel], cel);
      return { ok: true, tekst: `${P.nazwa} w państwie ${C.nazwa}${jest ? ' (z konsulatu)' : ''} za ${Z.kasa(koszt)}: dyplomacja ${Z.fmtStan(stan, n, 'dyplomacja')}, co turę relacje +${P.relacje}, kontrakty u gospodarza −${Math.round(P.rabat * 100)}%.` };
    },
    // zamknięcie placówki { cel, cudza }: własnej w państwie cel (zwrot części ceny) albo cudzej u siebie (relacje mocno w dół)
    zamknijPlacowke(stan, n, a, N) {
      const R = Z.ZASADY.placowki, C = stan.narody[a.cel];
      const p = C && (a.cudza ? Z.placowka(stan, a.cel, n) : Z.placowka(stan, n, a.cel));
      if (!p) return { ok: false, blad: a.cudza ? 'To państwo nie ma u ciebie placówki.' : 'Nie masz placówki w tym państwie.' };
      const P = R[p.rodzaj], zwrot = a.cudza ? 0 : Z.zwrotPlacowki(p), spadek = a.cudza ? R.wyrzucenie[p.rodzaj] : 5;
      stan.placowki = stan.placowki.filter(x => x !== p);
      dodajUlamek(stan.narody[p.kto], 'dyplomacja', -p.wklad);
      if (p.wkladG) dodajUlamek(stan.narody[p.w], 'dyplomacja', -p.wkladG);
      N.skarb = zaokr(N.skarb + zwrot);
      Z.zmienRelacje(stan, n, a.cel, -spadek);
      if (wazne(stan, n, a.cel)) wpis(stan, a.cudza ? `🏛️ ${N.nazwa} zamyka u siebie placówkę (${P.nazwa.toLowerCase()}) państwa: ${C.nazwa}.` : `🏛️ ${N.nazwa} zamyka swoją placówkę (${P.nazwa.toLowerCase()}) w państwie: ${C.nazwa}.`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: a.cudza ? `${P.nazwa} państwa ${C.nazwa} zamknięta. Relacje −${spadek}, tracisz korzyści gospodarza.` : `${P.nazwa} w państwie ${C.nazwa} zamknięta – wraca ${Z.kasa(zwrot)}, relacje −${spadek}.` };
    },
    // tryb gospodarki wojennej { wl }: więcej i taniej z fabryk zbrojeniowych kosztem firm i poparcia
    gospodarkaWojenna(stan, n, a, N) {
      const R = Z.ZASADY.gospodarkaWojenna, wl = !!a.wl, za = N.gwOd === undefined ? 0 : N.gwOd + R.tury - stan.runda;
      if (wl === !!N.gw) return { ok: false, blad: wl ? 'Gospodarka wojenna już działa.' : 'Gospodarka wojenna jest wyłączona.' };
      if (za > 0) return { ok: false, blad: `Przestawianie gospodarki trwa – następna zmiana możliwa za ${za} ${za === 1 ? 'turę' : 'tury'}.` };
      if (wl) N.gw = true; else delete N.gw;
      N.gwOd = stan.runda;
      if (wazne(stan, n)) wpis(stan, `🏭 ${N.nazwa} ${wl ? 'przestawia gospodarkę na tryb wojenny' : 'wraca do gospodarki pokojowej'}.`, 'info', [n]);
      return { ok: true, tekst: wl ? `Gospodarka wojenna: fabryki zbrojeniowe +${Math.round(R.produkcja * 100)}% produkcji, własny sprzęt −${Math.round(R.rabat * 100)}%, ale firmy −${Math.round(R.firmy * 100)}% PKB, a poparcie dąży do poziomu o ${Math.round(-R.poparcie * 5)}% niższego.` : 'Gospodarka wraca na tryb pokojowy: firmy znów pracują na pełnych obrotach.' };
    },
    // --- naukowcy z zagranicy { cel } ---
    naukowcy(stan, n, a, N) {
      const w = Z.naukowcy(stan, n, a.cel), R = Z.ZASADY.naukowcy;
      if (!w.ok) return { ok: false, blad: `Naukowcy: ${w.powod}.` };
      const C = stan.narody[a.cel];
      N.skarb = zaokr(N.skarb - w.koszt); N.naukaTura = stan.runda; N.nauka = N.nauka || {}; N.nauka[a.cel] = stan.runda;
      dodajUlamek(N, 'technologia', w.zysk); dodajUlamek(C, 'technologia', -R.strata);
      Z.zmienRelacje(stan, n, a.cel, -R.relacje);
      N.licz.naukowcy = (N.licz.naukowcy || 0) + 1;
      if (wazne(stan, n, a.cel)) wpis(stan, `🔬 ${N.nazwa} sprowadza naukowców z państwa ${C.nazwa} (stypendia ${Z.kasa(w.koszt)}).`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: `Naukowcy z państwa ${C.nazwa}: technologia +${Z.liczba(w.zysk * Z.DZIALY.technologia.jedn.krok, 1)} tys. naukowców (${Z.fmtStan(stan, n, 'technologia')}), u nich ubywa ${Z.liczba(R.strata * Z.DZIALY.technologia.jedn.krok, 1)} tys.; relacje −${R.relacje}.` };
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
      const kw = Z.wartoscBanku(stan, n, ile), R = Z.ZASADY.rynek;
      N.bank.ile -= ile; N.skarb = zaokr(N.skarb + kw);
      stan.rynek = stan.rynek || {}; stan.rynek.zloto = Math.max(R.min, Math.round((obnizka(stan, 'zloto') - R.spadek * Math.floor(ile / R.porcja)) * 1000) / 1000);   // duża sprzedaż obniża cenę złota
      if (!N.bank.ile) N.bank.premia = 0;
      return { ok: true, tekst: `Bank sprzedaje ${Z.ilosc('zloto', ile)} złota za ${Z.kasa(kw)}.` };
    },
    // gracz wskazuje na mapie miejsce gotowego budynku
    // budynek poza miastem stoi najwyżej ZASADY.miasta.dojazd stopni od swojego miasta; koszary (obóz) – gdziekolwiek poza miastami
    // stocznia wojenna: kliknięcie przyciąga ją do najbliższego miejsca na wybrzeżu (Z.miejscaNadMorzem, najwyżej 0,8° dalej)
    postaw(stan, n, a, N) {
      const b = N.czeka[a.i || 0];
      if (!b) return { ok: false, blad: 'Nie ma budynku do postawienia.' };
      const mb = b.m && Z.BUDYNKI[b.typ].brzeg ? Z.miasto(stan, b.m) : null, brzeg = mb && mb.kto === n ? Z.miejscaNadMorzem(stan, n, mb) : [];
      if (brzeg.length && Array.isArray(a.p) && a.p.every(Number.isFinite)) {
        const c = brzeg.map(x => ({ x, d: odleglosc(x.p, a.p) })).sort((x, y) => x.d - y.d)[0];
        if (c.d > 0.8) return { ok: false, blad: `${Z.BUDYNKI[b.typ].nazwa} stoi na wybrzeżu – kliknij jeden z niebieskich punktów nad morzem przy mieście ${mb.n}.` };
        a = Object.assign({}, a, { t: c.x.t, p: c.x.p });
      }
      if (!stan.t[a.t] || stan.t[a.t].w !== n || !Array.isArray(a.p) || !a.p.every(Number.isFinite)) return { ok: false, blad: 'Wybierz miejsce na terenie swojego państwa.' };
      const B = Z.BUDYNKI[b.typ], p = [zaokr(a.p[0], 100), zaokr(a.p[1], 100)], D = Z.ZASADY.miasta.dojazd;
      if (!Z.mozeUmocnic(stan, n, a.t, p)) return { ok: false, blad: 'Tę część terytorium zajmuje wróg – wskaż miejsce przed linią frontu.' };
      const wKole = (stan.miasta || []).find(m => !(m.za > 0) && Z.wMiescie(m, p));
      if (wKole) return { ok: false, blad: `To teren miasta ${wKole.n} – ${B.nazwa.toLowerCase()} stawiasz poza miastem.` };
      const m = b.m ? Z.miasto(stan, b.m) : null, swoje = m && m.kto === n;
      if (swoje && odleglosc(m.p, p) > D) return { ok: false, blad: `Za daleko od miasta ${m.n} – pracownicy dojeżdżają najwyżej ${D}° (ok. ${D * 111} km).` };
      N.czeka.splice(a.i || 0, 1);
      const o = { typ: b.typ, s: b.s || null, t: a.t, p };
      if (swoje) { o.m = m.id; o.poza = 1; }
      if (b.rk) o.rk = b.rk;
      N.obiekty.push(o);
      return { ok: true, tekst: `${B.nazwa}: ${Z.nazwaT(stan, a.t)}${swoje ? ` (pracownicy z miasta ${m.n})` : ''}.` };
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
      return { ok: true, tekst: `Front (${stan.narody[a.cel].nazwa}): ${D.nazwa.toLowerCase()} – ${D.opis}.` };
    },
    // --- sprzęt wojskowy ---
    // zamówienie { sprzet, ile, od? } – od = państwo, w którego fabrykach zamawiasz (import); bez „od” – we własnych fabrykach
    zamow(stan, n, a, N) {
      const typ = a.sprzet, S = Z.SPRZET[typ], ile = calk(a.ile), od = a.od && a.od !== n ? a.od : n;
      if (!S) return { ok: false, blad: 'Nie ma takiego sprzętu.' };
      if (ile < 1) return { ok: false, blad: 'Podaj liczbę sztuk (co najmniej 1).' };
      if (ile > 100000) return { ok: false, blad: 'Za duże zamówienie.' };
      const B = Z.BUDYNKI[S.fab], P = stan.narody[od];
      if (S.kat === 'flota' && !(mocTypu(N, 'port') > 0)) return { ok: false, blad: `${Z.nazwaSprzetu(stan, typ)}: okręty potrzebują portu (Sklep → Buduj, w mieście nad morzem).` };
      if (od === n) {
        if (!N.bud[S.fab]) return { ok: false, blad: `${Z.nazwaSprzetu(stan, typ)}: potrzebna fabryka – ${B.nazwa} (Sklep → Buduj)${S.piechota ? '' : ' albo zamówienie za granicą'}.` };
        if (!Z.znaTechnologie(stan, n, typ)) return { ok: false, blad: `${Z.nazwaSprzetu(stan, typ)}: twoje fabryki tego nie zbudują – potrzebna technologia wojska ${Z.fmtTw(Z.wymaganaTechnologia(typ))} (masz ${Z.fmtTw(Z.techWojska(N))}). Możesz go kupić za granicą.` };
      } else {
        if (S.piechota) return { ok: false, blad: 'Żołnierzy nie kupuje się za granicą – rekrutuj ich we własnych koszarach.' };
        if (!P || !P.zyje) return { ok: false, blad: 'Nie ma takiego sprzedawcy.' };
        if (!Z.sprzedawcy(stan, n, typ).includes(od)) return { ok: false, blad: `${P.nazwa} nie sprzeda ci tego sprzętu (potrzebna ${B.nazwa.toLowerCase()}, technologia wojska co najmniej ${Z.fmtTw(Z.wymaganaTechnologia(typ))}, wystawiona oferta, relacje co najmniej ${Z.ZASADY.zbrojenia.importRelacje} i pokój).` };
      }
      const k = Z.kosztZamowienia(stan, n, typ, ile, od), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      if (od !== n) {   // sprzedawca dostaje cenę bez cła z premią eksportową, cło – kraje na trasie lądowej
        const clo = Z.ZASADY.kontrakty.clo, bez = k.pieniadze / (1 + clo), zysk = zaokr(bez * (1 + Z.ZASADY.gospodarkaWojenna.eksport) * (Z.zd(stan, od).eksportSprzetu || 1));
        P.skarb = zaokr(P.skarb + zysk); Z.zmienRelacje(stan, n, od, 2); P.licz.sprzedaz = zaokr((P.licz.sprzedaz || 0) + zysk);
        rozdajClo(stan, Z.trasaLadowa(stan, od, n), k.pieniadze - bez);
      }
      P.produkcja = P.produkcja || [];
      P.produkcja.push({ id: stan.nastepneId++, typ, ile, zostalo: ile, postep: 0, dla: n, r: stan.runda });
      const tury = Z.czasProdukcji(stan, od, S.fab);
      if (od !== n && (P.gracz === 'czlowiek' || N.gracz === 'czlowiek')) wpis(stan, `🏭 ${N.nazwa} zamawia w fabrykach państwa ${P.nazwa}: ${ile}× ${Z.nazwaSprzetu(stan, typ)} za ${Z.kasa(k.pieniadze)}.`, 'dyplomacja', [n, od]);
      return { ok: true, tekst: `Zamówiono: ${ile}× ${Z.nazwaSprzetu(stan, typ)} za ${Z.kasa(k.pieniadze)}${od !== n ? ` w fabrykach państwa ${P.nazwa}` : ''} – całość gotowa za około ${tury} ${tury === 1 ? 'turę' : 'tury'}.` };
    },
    // anulowanie własnego zamówienia we własnej fabryce: wraca połowa ceny niewyprodukowanych sztuk
    anulujZamowienie(stan, n, a, N) {
      const z = (N.produkcja || []).find(x => x.id === a.id && x.dla === n);
      if (!z) return { ok: false, blad: 'Nie ma takiego zamówienia we własnych fabrykach.' };
      const zwrot = zaokr(z.zostalo * Z.cenaSprzetu(stan, n, z.typ) * 0.5, 100);
      N.produkcja = N.produkcja.filter(x => x !== z); N.skarb = zaokr(N.skarb + zwrot);
      return { ok: true, tekst: `Zamówienie anulowane – wraca ${Z.kasa(zwrot)} (połowa ceny niewyprodukowanych sztuk).` };
    },
    // oferta sprzedaży sprzętu z własnej fabryki innym państwom { fab, wl }
    ofertaBroni(stan, n, a, N) {
      if (!Z.BUDYNKI[a.fab] || !Z.BUDYNKI[a.fab].fabryka || a.fab === 'koszary') return { ok: false, blad: 'Nie ma takiej fabryki.' };
      N.oferta = N.oferta || {};
      if (a.wl) N.oferta[a.fab] = true; else delete N.oferta[a.fab];
      return { ok: true, tekst: `${Z.BUDYNKI[a.fab].nazwa}: ${a.wl ? 'sprzedajesz sprzęt innym państwom (zamówienia zajmują twoją fabrykę, pieniądze dostajesz od razu)' : 'sprzęt tylko dla ciebie'}.` };
    },
    // fortyfikacja { rodzaj, t, p } – na własnej ziemi albo na zajętej już części spornego terytorium
    umocnij(stan, n, a, N) {
      const U = Z.UMOCNIENIA[a.rodzaj], R = Z.ZASADY.umocnienia;
      if (!U) return { ok: false, blad: 'Nie ma takiej fortyfikacji.' };
      if (!stan.t[a.t] || !Array.isArray(a.p) || !a.p.every(Number.isFinite)) return { ok: false, blad: 'Wskaż miejsce na mapie.' };
      if (!Z.mozeUmocnic(stan, n, a.t, a.p)) return { ok: false, blad: 'Fortyfikacje stawiasz na własnej ziemi albo na części ziemi wroga zajętej przez twoje wojska (za linią frontu).' };
      if (stan.umocnienia.filter(u => u.kto === n && u.t === a.t).length >= R.naTerytorium) return { ok: false, blad: `Na jednym terytorium najwyżej ${R.naTerytorium} fortyfikacji.` };
      // kształt: linia (drugi punkt a.p2 na terytorium a.t2, najwyżej ZASADY.umocnienia.linie[typ] stopni – dłuższa jest przycinana) albo koło
      const ks = Z.ksztaltUmocnienia(a.rodzaj), nowy = { id: 0, kto: n, typ: a.rodzaj, t: a.t, p: [zaokr(a.p[0], 100), zaokr(a.p[1], 100)], za: U.tury };
      if (ks === 'kolo') nowy.r = R.kola[a.rodzaj];
      else if (Array.isArray(a.p2) && a.p2.every(Number.isFinite)) {
        const max = R.linie[a.rodzaj], d = odleglosc(a.p, a.p2);
        const p2 = d > max ? Z.koniecLinii(a.p, [a.p2[0] - a.p[0], a.p2[1] - a.p[1]], max) : [zaokr(a.p2[0], 100), zaokr(a.p2[1], 100)];
        const t2 = a.t2 && stan.t[a.t2] ? a.t2 : a.t;
        if (!Z.mozeUmocnic(stan, n, t2, p2)) return { ok: false, blad: 'Koniec linii wypada poza twoją ziemią – wskaż bliższy punkt.' };
        nowy.p2 = p2; if (t2 !== a.t) nowy.t2 = t2;
      } else if (Array.isArray(a.kier)) {   // komputer: linia wzdłuż frontu, środkiem w punkcie a.p
        const max = R.linie[a.rodzaj] * 0.8;
        for (let dl = max; dl > 0.1; dl /= 2) {
          const p1 = Z.koniecLinii(a.p, a.kier, -dl / 2), p2 = Z.koniecLinii(a.p, a.kier, dl / 2);
          if (Z.mozeUmocnic(stan, n, a.t, p1) && Z.mozeUmocnic(stan, n, a.t, p2)) { nowy.p = p1; nowy.p2 = p2; break; }
        }
      }
      const k = { pieniadze: zaokr(U.koszt * doplata(N)), sur: U.sur }, b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      nowy.id = stan.nastepneId++;
      stan.umocnienia.push(nowy);
      N.licz.umocnienia = (N.licz.umocnienia || 0) + 1;
      return { ok: true, tekst: `${U.nazwa}: ${Z.nazwaT(stan, a.t)} – gotowe za ${U.tury} ${U.tury === 1 ? 'turę' : 'tury'}. Chronią teren wokół siebie, gdy linia frontu się zbliży.` };
    },
    // rozbudowa budynku stojącego na mapie o jeden poziom { i: numer w N.obiekty } – od razu; kolejny poziom w tej samej turze drożej
    rozbuduj(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !Z.BUDYNKI[o.typ]) return { ok: false, blad: 'Nie ma takiego budynku.' };
      if (o.wl) return { ok: false, blad: 'Tego budynku nie rozbudujesz – stoi na okupowanej ziemi, którą wróg może odbić.' };
      const B = Z.BUDYNKI[o.typ], k = Z.kosztRozbudowy(stan, n, i);
      if (!k) return { ok: false, blad: `${B.nazwa}: to już najwyższy poziom.` };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); o.poz = k.poziom; liczRozb(stan, o);
      N.licz.rozbudowy = (N.licz.rozbudowy || 0) + 1;
      return { ok: true, tekst: `${B.nazwa}${o.s ? ' (' + Z.SUROWCE[o.s].nazwa + ')' : ''}: poziom ${k.poziom} – ${Z.efektBudynku(o.typ, k.poziom)}.` };
    },
    // fuzja firm { i, j }: firma o niższym poziomie znika, druga przejmuje jej zyski i co turę zarabia więcej
    fuzja(stan, n, a, N) {
      let i = calk(a.i), j = calk(a.j);
      const b = Z.bladFuzji(stan, n, i, j);
      if (b) return { ok: false, blad: b };
      const koszt = Z.kosztFuzji(stan, n, i, j);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy na fuzję (potrzeba ${Z.kasa(koszt)}).` };
      if ((N.obiekty[j].poz || 1) > (N.obiekty[i].poz || 1)) [i, j] = [j, i];
      const o = N.obiekty[i], d = N.obiekty[j];
      N.skarb = zaokr(N.skarb - koszt);
      o.fuz = { t: 0, p: d.poz || 1 };
      if (d.kor) o.kor = o.kor || d.kor;   // afera i obca siatka przechodzą do nowej firmy
      if (d.siatka) o.siatka = o.siatka || d.siatka;
      N.obiekty.splice(j, 1); zdejmijBudynek(N, 'firma');
      N.licz.fuzje = (N.licz.fuzje || 0) + 1;
      synchronizuj(stan, n);
      return { ok: true, tekst: `Fuzja firm (${Z.miasto(stan, o.m).n}): za ${Z.kasa(koszt)} powstała jedna firma. Co turę zarabia o ${Math.round(100 * Z.ZASADY.fuzja.wzrost)}% więcej (najwyżej ×${Z.ZASADY.fuzja.max}).` };
    },
    // polityka ludnościowa państwa { co: klucz Z.POLITYKI albo '' }
    polityka(stan, n, a, N) {
      const co = a.co || '', P = Z.POLITYKI[co], teraz = N.pol ? N.pol.typ : '', za = N.polOd === undefined ? 0 : N.polOd + Z.POLITYKA_TURY - stan.runda;
      if (co && !P) return { ok: false, blad: 'Nie ma takiej polityki.' };
      if (co === teraz) return { ok: false, blad: 'Ta polityka już obowiązuje.' };
      if (za > 0) return { ok: false, blad: `Następna zmiana polityki ludnościowej możliwa za ${za} ${za === 1 ? 'turę' : 'tury'}.` };
      if (P) N.pol = { typ: co, od: stan.runda }; else delete N.pol;
      N.polOd = stan.runda;
      return { ok: true, tekst: P ? `${P.ikona} ${P.nazwa}: ${P.opis}.` : 'Polityka ludnościowa: neutralna.' };
    },
    // przesiedlenie mieszkańców bez pracy { z, do, ile (tys.) } między swoimi miastami
    przesiedl(stan, n, a, N) {
      const R = Z.ZASADY.miasta.przesiedlenie, A = Z.miasto(stan, a.z), B = Z.miasto(stan, a.do), ile = calk(a.ile);
      if (!A || !B || A === B || A.kto !== n || B.kto !== n || A.za > 0 || B.za > 0) return { ok: false, blad: 'Wybierz dwa swoje miasta.' };
      if (A.okr || B.okr || A.wl || B.wl) return { ok: false, blad: 'Nie przesiedlisz ludzi z ani do miasta okrążonego albo zdobytego.' };
      const max = Z.limitPrzesiedlenia(stan, n, A.id, B.id);
      if (!(ile >= 10) || ile > max) return { ok: false, blad: max >= 10 ? `Możesz przesiedlić od 10 do ${max} tys. osób.` : 'Teraz nie da się nikogo przesiedlić (brak wolnych rąk, brak miejsca albo limit tury).' };
      const koszt = zaokr(ile / 10 * R.koszt * doplata(N));
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); A.lud = zaokr(A.lud - ile, 10); B.lud = zaokr(B.lud + ile, 10);
      N.przes = { r: stan.runda, ile: (N.przes && N.przes.r === stan.runda ? N.przes.ile : 0) + ile };
      synchronizuj(stan, n);
      return { ok: true, tekst: `${ile} tys. osób przeniosło się: ${A.n} → ${B.n} (${Z.kasa(koszt)}).` };
    },
    // przedmieścia { m }: więcej miejsca i pierwsi mieszkańcy od razu; raz na turę w mieście, nie zajmują placu
    przedmiescia(stan, n, a, N) {
      const m = Z.miasto(stan, a.m), R = Z.ZASADY.miasta.przedmiescia;
      if (!m || m.kto !== n || m.za > 0) return { ok: false, blad: 'Wybierz jedno ze swoich miast.' };
      if (m.wl || m.okr) return { ok: false, blad: `${m.n}: w mieście zdobytym albo okrążonym nie zbudujesz przedmieść.` };
      const k = Z.kosztPrzedmiesc(stan, n, m);
      if (!k) return { ok: false, blad: `${m.n}: ma już komplet przedmieść (${R.max}).` };
      if (m.przedR === stan.runda) return { ok: false, blad: `${m.n}: przedmieścia były już budowane w tej turze.` };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); m.przed = (m.przed || 0) + 1; m.przedR = stan.runda; m.lud = zaokr(m.lud + R.odRazu, 10);
      synchronizuj(stan, n);
      return { ok: true, tekst: `${m.n}: nowe przedmieścia (${m.przed}/${R.max}) – miejsca o ${R.lud} tys. więcej, od razu wprowadza się ${R.odRazu} tys. osób.` };
    },
    // przedmieścia w każdym mieście, na ile wystarczy pieniędzy (najpierw najtańsze)
    przedmiesciaWszedzie(stan, n, a, N) {
      const P = Z.planPrzedmiesc(stan, n), R = Z.ZASADY.miasta.przedmiescia;
      if (!P.miasta) return { ok: false, blad: 'W żadnym mieście nie da się teraz zbudować przedmieść.' };
      if (!P.stac.length) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(Z.kosztPrzedmiesc(stan, n, Z.miasta(stan, n).filter(m => !m.wl && !m.okr && m.przedR !== stan.runda && Z.kosztPrzedmiesc(stan, n, m)).sort((x, y) => (x.przed || 0) - (y.przed || 0))[0]).pieniadze)}).` };
      for (const x of P.stac) AKCJE.przedmiescia(stan, n, { m: x.m.id }, N);
      return { ok: true, tekst: `Nowe przedmieścia w ${P.stac.length} z ${P.miasta} miast za ${Z.kasa(P.koszt)}: miejsca o ${R.lud * P.stac.length} tys. więcej, od razu ${R.odRazu * P.stac.length} tys. nowych mieszkańców.` };
    },
    // pracownicy z zagranicy { m, ile (tys.) }
    sprowadz(stan, n, a, N) {
      const m = Z.miasto(stan, a.m), ile = calk(a.ile);
      if (!m || m.kto !== n || m.za > 0 || m.wl || m.okr) return { ok: false, blad: 'Wybierz jedno ze swoich miast (nie okrążone i nie zdobyte).' };
      const max = Z.limitSprowadzenia(stan, n, m);
      if (!(ile >= 10) || ile > max) return { ok: false, blad: max >= 10 ? `Możesz sprowadzić od 10 do ${max} tys. osób.` : `${m.n}: brak miejsca dla nowych mieszkańców albo limit tury wykorzystany.` };
      const koszt = Z.kosztSprowadzenia(stan, n, ile);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); m.lud = zaokr(m.lud + ile, 10);
      const S = N.sprow || { razem: 0 };
      N.sprow = { r: stan.runda, ile: (S.r === stan.runda ? S.ile : 0) + ile, razem: S.razem + ile };
      synchronizuj(stan, n);
      return { ok: true, tekst: `${m.n}: przyjechało ${ile} tys. pracowników z zagranicy (${Z.kasa(koszt)}).` };
    },
    // robotyzacja kraju: następny poziom, raz na turę
    robotyzacja(stan, n, a, N) {
      const k = Z.kosztRobotyzacji(stan, n);
      if (!k) return { ok: false, blad: 'Robotyzacja ma już najwyższy poziom.' };
      if (N.robotR === stan.runda) return { ok: false, blad: 'Robotyzacja była już rozbudowana w tej turze.' };
      const b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.robot = k.poziom; N.robotR = stan.runda;
      synchronizuj(stan, n);
      return { ok: true, tekst: `Robotyzacja: poziom ${N.robot} – wszystkie budynki potrzebują o ${Math.round(100 * Z.ZASADY.miasta.robotyzacja.czesc * N.robot)}% mniej ludzi.` };
    },
    // odbudowa budynku po sabotażu { i } – 25% jego wartości, gotowy w następnej turze
    odbuduj(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !o.sab) return { ok: false, blad: 'Ten budynek nie wymaga odbudowy.' };
      if (o.naprawa) return { ok: false, blad: `${Z.BUDYNKI[o.typ].nazwa}: odbudowa już trwa.` };
      const koszt = Z.kosztOdbudowy(stan, n, i);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy na odbudowę (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); o.naprawa = stan.runda + Z.ZASADY.sabotaz.tury;
      return { ok: true, tekst: `${Z.BUDYNKI[o.typ].nazwa}: odbudowa za ${Z.kasa(koszt)} – budynek ruszy w następnej turze.` };
    },
    // sprzedaż budynku { i } – zwraca 40% tego, co w niego włożono; budynek znika
    sprzedajBudynek(stan, n, a, N) {
      const i = calk(a.i), o = N.obiekty[i];
      if (!o || !Z.BUDYNKI[o.typ]) return { ok: false, blad: 'Nie ma takiego budynku.' };
      if (o.wl) return { ok: false, blad: 'Tego budynku nie sprzedasz – stoi na okupowanej ziemi.' };
      const cena = Z.cenaSprzedazyBudynku(stan, n, i);
      N.obiekty.splice(i, 1); zdejmijBudynek(N, o.typ, o.s);
      N.skarb = zaokr(N.skarb + cena);
      synchronizuj(stan, n);
      return { ok: true, tekst: `Sprzedano: ${Z.BUDYNKI[o.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)}) za ${Z.kasa(cena)}.` };
    },
    // działania wojenne
    atak(stan, n, a, N) {
      const A = Z.ATAKI[a.rodzaj], cel = a.cel;
      if (!A || !zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy atak.' };
      const w = Z.wojna(stan, n, cel);
      if (!w) return { ok: false, blad: 'Najpierw wypowiedz wojnę.' };
      if (Z.ileAtakow(stan, n, a.rodzaj + ':' + cel) >= Z.ZASADY.wojna.powtorzen) return { ok: false, blad: `To działanie było już użyte ${Z.ZASADY.wojna.powtorzen} razy w tej turze.` };
      if (A.lad && !Z.frontLadowy(stan, n, cel)) return { ok: false, blad: `${A.nazwa}: potrzebna granica lądowa z wrogiem.` };
      if (a.rodzaj === 'kontratak' && Z.postep(stan, n, cel) >= 0) return { ok: false, blad: 'Kontratak ma sens tylko wtedy, gdy przegrywasz na tym froncie.' };
      const brak = Z.brakSprzetu(stan, n, A.wym);
      if (brak) return { ok: false, blad: `${A.nazwa}: ${brak.charAt(0).toLowerCase()}${brak.slice(1)}` };
      const zas = Z.bladZasiegu(stan, n, cel, A);
      if (zas) return { ok: false, blad: zas };
      const k = Z.kosztAtaku(stan, n, a.rodzaj, cel), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); N.ataki.push(a.rodzaj + ':' + cel);
      const C = stan.narody[cel], przed = Z.postep(stan, n, cel);
      const tarcza = odparty(stan, cel);   // ochrona prewencyjna celu
      if (tarcza && (a.rodzaj === 'ofensywa' || A.front)) {
        if (A.rodzaj) stracSprzet(stan, n, A.rodzaj, 0.03); else polegli(N, 0.2);
        const tekst = `${A.nazwa} przeciw: ${C.nazwa} – 🛡️ natarcie rozbiło się o przygotowaną obronę (ochrona prewencyjna), front stoi w miejscu`;
        wpis(stan, `⚔ ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        return { ok: true, udana: false, tekst: tekst + '.' };
      }
      if (a.rodzaj === 'ofensywa') {
        const W = Z.ZASADY.wojna;
        const pa = Z.silaNatarcia(stan, n, cel) * (1 - W.los + 2 * W.los * los(stan));
        const pb = Z.silaObrony(stan, cel, n) * (1 - W.los + 2 * W.los * los(stan));
        const r = pa / (pa + pb), ruch = Math.round((r - 0.5) * W.tempoOfensywy);
        szturm(stan, w, n);
        polegli(N, 0.4 * (1 - r)); polegli(C, 0.4 * r);
        const sm = stracSprzet(stan, n, 'wojsko', W.zuzycie + 0.05 * (1 - r)), sw = stracSprzet(stan, cel, 'wojsko', 0.04 * r);
        przesun(stan, w, n, ruch, a.k);
        const tekst = `Ofensywa przeciw: ${C.nazwa} – ${ruch > 0 ? `front przesuwa się naprzód (+${ruch})` : ruch < 0 ? `natarcie odparte, front cofa się (${ruch})` : 'front stoi w miejscu'}${sm ? `; tracisz: ${sm}` : ''}${sw ? `; wróg traci: ${sw}` : ''}`;
        wpis(stan, `⚔ ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        const wziete = poOperacji(stan, w, n, przed);
        if (ruch > 0) N.licz.bojowe++;
        return { ok: true, udana: ruch > 0, tekst: tekst + '.' + wziete };
      }
      if (A.front) {
        // działania, które od razu przesuwają front
        const W = Z.ZASADY.wojna, P = Z.prognozaAtaku(stan, n, cel, a.rodzaj), traf = () => 1 - W.los + 2 * W.los * los(stan);
        let ruch = 0, opis = '';
        if (a.rodzaj === 'artyleria') {
          ruch = Math.max(1, Math.round(P.ruch * traf())); polegli(C, 0.2); const zuz = stracSprzet(stan, n, null, W.zuzycie, ['m109', 'himars']);
          // ostrzał burzy jedną fortyfikację wroga działającą na tym froncie
          const fort = Z.umocnieniaNaFroncie(stan, cel, n);
          const zburzone = fort.length ? fort[Math.floor(los(stan) * fort.length)] : null;
          if (zburzone) stan.umocnienia = stan.umocnienia.filter(u => u !== zburzone);
          opis = `front +${ruch}, wróg traci 10 tys. żołnierzy${zburzone ? ` – zburzono: ${Z.UMOCNIENIA[zburzone.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, zburzone.t)})` : ''}${zuz ? `; tracisz: ${zuz}` : ''}`;
        } else if (a.rodzaj === 'pancerne') {
          szturm(stan, w, n);
          if (los(stan) < P.szansa) { ruch = 25; polegli(C, 0.5); polegli(N, 0.2); const sm = stracSprzet(stan, n, null, 0.05, ['abrams']), sw = stracSprzet(stan, cel, 'wojsko', 0.06); opis = `przełamanie! front +25, wróg traci 25 tys. żołnierzy${sw ? ' i sprzęt: ' + sw : ''}${sm ? `; tracisz: ${sm}` : ''}`; }
          else { ruch = -8; polegli(N, 0.6); const sm = stracSprzet(stan, n, null, 0.1, ['abrams']); opis = `natarcie załamało się – front −8, tracisz 30 tys. żołnierzy${sm ? ' i ' + sm : ''}`; }
        } else if (A.rodzaj) {
          const x = Z.silaRodzajuNaFroncie(stan, n, cel, A.rodzaj) * traf(), y = Z.silaRodzajuNaFroncie(stan, cel, n, A.rodzaj) * traf(), u = x + y > 0 ? x / (x + y) : 0.5;
          ruch = Math.round(ogr((u - 0.4) * 50, -10, 20) * (1 - (Z.karaPogody ? Z.karaPogody(stan, n, cel, A.rodzaj === 'flota' ? 'morze' : 'lot') : 0)));
          const sm = stracSprzet(stan, n, A.rodzaj, W.zuzycie + 0.07 * (1 - u)), sw = stracSprzet(stan, cel, A.rodzaj, 0.08 * u);
          opis = `${ruch > 0 ? `przewaga – front +${ruch}` : ruch < 0 ? `wróg górą – front ${ruch}` : 'bez rozstrzygnięcia'}; straty: ty – ${sm || 'brak'}, wróg – ${sw || 'brak'}`;
        } else if (a.rodzaj === 'kontratak') {
          const pa = Z.silaNaFroncie(stan, n, cel) * 1.3 * traf(), pb = Z.silaObrony(stan, cel, n) / Z.premiaObroncy(stan, cel, n) * Z.wyczerpanie(stan, cel, n) * traf(), r = pa / (pa + pb);
          ruch = Math.min(-Z.postep(stan, n, cel), Math.max(0, Math.round((r - 0.35) * W.tempoOfensywy * 0.85)));
          szturm(stan, w, n);
          polegli(N, 0.3 * (1 - r)); polegli(C, 0.3 * r);
          opis = ruch > 0 ? `odzyskujesz teren – front +${Math.round(ruch)}` : 'kontratak odparty, front stoi w miejscu';
        }
        przesun(stan, w, n, ruch, a.k);
        const tekst = `${A.nazwa} przeciw: ${C.nazwa} – ${opis}`;
        wpis(stan, `${A.ikona} ${N.nazwa}: ${tekst}.`, 'wojna', [n, cel]);
        const wziete = poOperacji(stan, w, n, przed);
        if (ruch > 0) N.licz.bojowe++;
        return { ok: true, udana: ruch > 0, ruch, tekst: tekst + '.' + wziete };
      }
      const udana = los(stan) < Z.szansaAtaku(stan, n, cel, a.rodzaj) && !tarcza;
      if (udana) N.licz.bojowe++;
      let skutek = tarcza ? '🛡️ atak odparty – cel miał ochronę prewencyjną' : a.rodzaj === 'nalot' ? 'atak nieskuteczny – myśliwce i obrona przeciwlotnicza wroga zadziałały' : 'atak nieskuteczny – wyrzutnie wroga zdążyły się ukryć';
      if (!udana) { const s = stratyOperacji(stan, n, A.wym); if (s) skutek += `; tracisz: ${s}`; }
      if (udana && a.rodzaj === 'nalot') {
        const co = zniszczBudynek(stan, cel, true);
        const strata = co ? 0 : zaokr(Math.max(0, C.skarb) * 0.05);
        if (strata) C.skarb = zaokr(C.skarb - strata);
        dodajUlamek(C, 'stabilnosc', -0.2);
        if (Z.poNalocie) Z.poNalocie(stan, n, cel);   // przecięte zaopatrzenie frontu
        skutek = co ? `zniszczono: ${co}` : `zniszczenia na zapleczu – straty ${Z.kasa(strata)}`;
      } else if (udana) {
        polegli(C, 0.5);
        const sw = stracSprzet(stan, cel, 'wojsko', 0.05);
        skutek = `armia wroga traci 25 tys. żołnierzy${sw ? ' i sprzęt: ' + sw : ''}`;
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
      if (!Z.kupiony(stan, n, cel) && Z.relacja(stan, n, cel) < R.relacje) return { ok: false, blad: `${C.nazwa}: za słabe relacje na inwestycję (potrzeba co najmniej ${R.relacje}).` };
      const moje = stan.inwestycje.filter(i => i.od === n);
      if (moje.length >= Z.limitFirmZag(stan, n)) return { ok: false, blad: `Możesz mieć najwyżej ${Z.limitFirmZag(stan, n)} firm zagranicznych.` };
      if (moje.filter(i => i.w === cel).length >= Z.naPanstwo(stan, n, cel, R)) return { ok: false, blad: `${C.nazwa}: najwyżej ${Z.naPanstwo(stan, n, cel, R)} twoje firmy w jednym państwie.` };
      const koszt = Z.kosztInwestycji(stan, n);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      const t = C.stolica, s0 = Z.scen(stan).terytoria[t].s;
      stan.inwestycje.push({ id: stan.nastepneId++, poz: 1, wl: koszt, od: n, w: cel, t, p: [zaokr(s0[0] + (los(stan) - 0.5) * 1.2, 100), zaokr(s0[1] + (los(stan) - 0.5) * 1.8, 100)], za: R.tury });
      spelnijObietnice(stan, n, cel);
      Z.zmienRelacje(stan, n, cel, 6);
      if ([n, cel].some(x => stan.narody[x].gracz === 'czlowiek' || (Z.scen(stan).grywalne || []).includes(x))) wpis(stan, `🏭 ${N.nazwa} inwestuje w firmę w państwie: ${C.nazwa}.`, 'dyplomacja', [n, cel]);   // drobne państwa między sobą – bez wpisu
      return { ok: true, tekst: `Firma zagraniczna (${C.nazwa}): ruszy za ${R.tury} tury – tobie +${R.pkb} mld $ PKB, gospodarzowi +${R.pkbGospodarza} mld $. Relacje +6.` };
    },
    // kopalnia za granicą { cel, s }
    kopalniaZag(stan, n, a, N) {
      const R = Z.ZASADY.zloza.zagranica, bl = Z.SUROWCE[a.s] ? Z.bladKopalniZag(stan, n, a.cel, a.s) : 'Nie ma takiego surowca.';
      if (bl) return { ok: false, blad: bl };
      const koszt = Z.kosztKopalniZag(stan, n, a.s), C = stan.narody[a.cel], S = Z.SUROWCE[a.s];
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      const m = Z.miejscaKopalni(stan, a.cel).filter(x => x.s === a.s).sort((x, y) => y.wolne - x.wolne)[0];
      N.skarb = zaokr(N.skarb - koszt); C.skarb = zaokr(C.skarb + koszt * R.gospodarz);
      (stan.kopZag = stan.kopZag || []).push({ id: stan.nastepneId++, od: n, w: a.cel, t: m.t, s: a.s, za: R.tury, wl: koszt });
      Z.zmienRelacje(stan, n, a.cel, 4);
      if (wazne(stan, n, a.cel)) wpis(stan, `⛏️ ${N.nazwa} kupuje kopalnię w państwie: ${C.nazwa} (${S.nazwa.toLowerCase()}).`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: `Kopalnia (${S.nazwa.toLowerCase()}, ${C.nazwa}) za ${Z.kasa(koszt)}: za ${R.tury} tury zacznie dawać ${Z.ilosc(a.s, S.wydobycie)} na turę. Relacje +4.` };
    },
    // rozbudowa kopalni za granicą o poziom { id }: trwa turę, w tym czasie kopalnia pracuje jak dotąd
    ulepszKopalnieZag(stan, n, a, N) {
      const k = Z.kopalnieZag(stan, n).find(x => String(x.id) === String(a.id)), bl = Z.bladRozbudowyZag(stan, n, k);
      if (bl) return { ok: false, blad: bl };
      const koszt = Z.kosztRozbudowyZag(stan, k), C = stan.narody[k.w], p = Z.poziomKopalniZag(k) + 1;
      N.skarb = zaokr(N.skarb - koszt); k.wl = zaokr(k.wl + koszt); k.roz = 1;
      if (k.w !== n) { C.skarb = zaokr(C.skarb + koszt * Z.ZASADY.zloza.zagranica.gospodarz); Z.zmienRelacje(stan, n, k.w, 2); }
      return { ok: true, tekst: `Kopalnia (${Z.SUROWCE[k.s].nazwa.toLowerCase()}, ${C.nazwa}): poziom ${p} za ${Z.kasa(koszt)}, od następnej tury ${Z.ilosc(k.s, Z.wydobycieZag(k, p))} na turę.` };
    },
    // sprzedaż kopalni za granicą { id }: wraca część pieniędzy, tak jak przy firmach
    sprzedajKopalnieZag(stan, n, a, N) {
      const k = Z.kopalnieZag(stan, n).find(x => String(x.id) === String(a.id));
      if (!k) return { ok: false, blad: 'Nie masz takiej kopalni za granicą.' };
      const zwrot = zaokr(k.wl * Z.ZASADY.inwestycje.zwrot);
      stan.kopZag = stan.kopZag.filter(x => x !== k); N.skarb = zaokr(N.skarb + zwrot);
      return { ok: true, tekst: `Kopalnia (${Z.SUROWCE[k.s].nazwa.toLowerCase()}, ${stan.narody[k.w].nazwa}) sprzedana – wraca ${Z.kasa(zwrot)}.` };
    },
    // rozbudowa własnej firmy zagranicznej o poziom { id }
    ulepszInwestycje(stan, n, a, N) {
      const R = Z.ZASADY.inwestycje, i = stan.inwestycje.find(x => String(Z.idInwestycji(x)) === String(a.id) && x.od === n);
      if (!i) return { ok: false, blad: 'Nie masz takiej firmy zagranicznej.' };
      if (i.za > 0) return { ok: false, blad: 'Ta firma jest jeszcze w budowie.' };
      const koszt = Z.kosztUlepszeniaInwestycji(stan, i);
      if (koszt === null) return { ok: false, blad: 'Firma ma już najwyższy poziom.' };
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); i.wl = zaokr(Z.wlozoneWInwestycje(i) + koszt); i.poz = (i.poz || 1) + 1;
      Z.zmienRelacje(stan, n, i.w, 3); synchronizuj(stan, i.w);
      const z = Z.zyskInwestycji(stan, i);
      return { ok: true, tekst: `Firma zagraniczna (${stan.narody[i.w].nazwa}): poziom ${i.poz} z ${R.zyski.length - 1} za ${Z.kasa(koszt)} – teraz tobie +${lb(z.od)} mld $ PKB, gospodarzowi +${lb(z.w)} mld $. Relacje +3.` };
    },
    // wykup istniejącej firmy od państwa komputera { cel, poz } – działa dalej jako firma zagraniczna; od gracza: przez negocjacje
    wykupFirme(stan, n, a, N) {
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Wybierz państwo.' };
      const C = stan.narody[a.cel], poz = calk(a.poz) || 1, bl = Z.bladWykupu(stan, n, a.cel, poz);
      if (bl) return { ok: false, blad: bl };
      const cena = zaokr(Z.cenaWykupu(stan, poz) * doplata(N));
      if (C.gracz === 'czlowiek') return propozycja(stan, n, a.cel, { typ: 'oferta', daje: [{ typ: 'pieniadze', ile: cena }], chce: [{ typ: 'firma', poz }], umowa: false, sojusz: false });
      if (N.skarb < cena) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(cena)}).` };
      N.skarb = zaokr(N.skarb - cena); C.skarb = zaokr(C.skarb + cena);
      wykupFirmy(stan, n, a.cel, poz, cena);
      if (wazne(stan, n, a.cel)) wpis(stan, `💼 ${N.nazwa} wykupuje firmę w państwie: ${C.nazwa} (${Z.kasa(cena)}).`, 'dyplomacja', [n, a.cel]);
      return { ok: true, tekst: `Wykupiona firma (${C.nazwa}, poziom ${poz}) za ${Z.kasa(cena)} – od razu pracuje dla ciebie jako firma zagraniczna.` };
    },
    // zamknięcie firmy zagranicznej { id }: własnej (zwrot części pieniędzy) albo cudzej u siebie (relacje w dół)
    zamknijInwestycje(stan, n, a, N) {
      const R = Z.ZASADY.inwestycje, i = stan.inwestycje.find(x => String(Z.idInwestycji(x)) === String(a.id) && (x.od === n || x.w === n));
      if (!i) return { ok: false, blad: 'Nie ma takiej firmy zagranicznej.' };
      const moja = i.od === n, X = stan.narody[moja ? i.w : i.od], x = moja ? i.w : i.od;
      stan.inwestycje = stan.inwestycje.filter(y => y !== i);
      const zwrot = moja ? Z.zwrotInwestycji(i) : 0;
      N.skarb = zaokr(N.skarb + zwrot);
      Z.zmienRelacje(stan, n, x, moja ? -5 : -R.zamkniecie);
      synchronizuj(stan, x);
      if (wazne(stan, n, x)) wpis(stan, moja ? `🏭 ${N.nazwa} zamyka swoją firmę w państwie: ${X.nazwa}.` : `🏭 ${N.nazwa} zamyka u siebie firmę, której właścicielem było państwo: ${X.nazwa}.`, 'dyplomacja', [n, x]);
      return { ok: true, tekst: moja ? `Firma w państwie ${X.nazwa} zamknięta – wraca ${Z.kasa(zwrot)}, relacje −5.` : `Firma państwa ${X.nazwa} zamknięta. Relacje −${R.zamkniecie}, tracisz jej wkład w PKB.` };
    },
    // głowica jądrowa: w elektrowni atomowej na poziomie ZASADY.atom.glowica.poziom; gotowa po kilku turach
    glowica(stan, n, a, N) {
      const G = Z.ZASADY.atom.glowica, bl = Z.bladGlowicy(stan, n);
      if (bl) return { ok: false, blad: bl };
      const k = Z.kosztGlowicy(stan, n), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k); if (k.mat) N.at.mat = zaokr(N.at.mat - k.mat, 100);
      N.glowiceW = (N.glowiceW || []).concat(k.tury);
      return { ok: true, tekst: `Głowica jądrowa: produkcja ruszyła – gotowa za ${k.tury} tury (każda głowica +${Math.round(Z.ZASADY.glowicaObrona * 100)}% obrony).` };
    },
    // dofinansowanie uczelni i szkół { rodzaj: maly | sredni | duzy }: większy przyrost we wszystkich budynkach szkolących przez kilka tur
    dofinansowanie(stan, n, a, N) {
      const R = Z.ZASADY.nauka, P = R.pakiety[a.rodzaj];
      if (!P) return { ok: false, blad: 'Nie ma takiego pakietu.' };
      if (Z.pakiet(stan, n)) return { ok: false, blad: `Dofinansowanie już trwa (do tury ${N.pakiet.do}).` };
      const k = { pieniadze: zaokr(P.koszt * doplata(N)), sur: {} }, b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      N.pakiet = { r: a.rodzaj, od: stan.runda, do: stan.runda + R.tury - 1 };
      return { ok: true, tekst: `${P.nazwa}: przez ${R.tury} tury uczelnie, centra badawcze i szkoły wywiadu kształcą o ${Math.round(P.premia * 100)}% więcej.` };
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
      // w czasie wojny sojusznik przysyła mały kontyngent (bez wypowiadania wojny); jeden naraz od jednego sojusznika
      const nowe = [];
      if (Z.wrogowie(stan, n).some(w => w !== cel) && !(stan.kontyngenty || []).some(k => k.pomoc && k.od === cel && k.dla === n)) {
        const Rk = Z.ZASADY.pomocSojusznika.kontyngent, k = wyslijKontyngent(stan, cel, n, Rk, { pomoc: true });
        if (k) nowe.push(`kontyngent (${Z.opisKontyngentu(k.dal, stan)}) na ${Rk.tury} tury`);
      }
      Z.zmienRelacje(stan, n, cel, -5);
      const opis = dal.length || nowe.length ? [dal.length ? 'przekazuje ' + dal.join(' i ') : '', nowe.length ? 'przysyła ' + nowe.join(', ') : ''].filter(Boolean).join(', ') : 'nie ma czym pomóc';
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
      return { ok: true, tekst: `Ochrona prewencyjna wykupiona za ${Z.kasa(koszt)} – przez ${R.tury} tury każdy atak na ciebie ma ${Math.round(Z.szansaOchrony(stan, n) * 100)}% szans na odparcie; tarcza znika po odparciu jednego (masz ${mam + 1}).` };
    },
    // operacja specjalna jednego z rodzajów wojsk
    specjalna(stan, n, a, N) {
      const S = Z.SPECJALNE[a.rodzaj], R = Z.ZASADY.specjalne;
      if (!S) return { ok: false, blad: 'Nie ma takiej operacji.' };
      if (S.szlak) return operacjaNaSzlaku(stan, n, a, N, S);
      const D = Z.RODZAJE_WOJSK[S.rodzaj], cel = S.cel ? a.cel : null, C = cel ? stan.narody[cel] : null;
      if (S.cel && !zywy(stan, n, cel)) return { ok: false, blad: 'Wybierz państwo, którego dotyczy operacja.' };
      const W = Z.wymOperacji(stan, n, S, cel), brak = Z.brakSprzetu(stan, n, W) || Z.brakSprzetu(stan, n, S.wym2);
      if (brak) return { ok: false, blad: `${S.nazwa}: ${brak.charAt(0).toLowerCase()}${brak.slice(1)}` };
      const zas = cel && Z.bladZasiegu(stan, n, cel, S);
      if (zas) return { ok: false, blad: zas };
      if (N.spec.includes(S.rodzaj)) return { ok: false, blad: `${D.nazwa}: operacja specjalna była już w tej turze.` };
      // wersja 18: cele nowych operacji
      const R18 = Z.ZASADY.specjalne18;
      let m = null, obj = null;
      if (S.sojusznik && !Z.wSojuszu(stan, n, cel)) return { ok: false, blad: 'Wspólne manewry odbywają się tylko z sojusznikiem.' };
      if (a.rodzaj === 'zrzut') {
        m = Z.miasto(stan, a.miasto);
        if (!m || !m.okr || !(m.kto === n || Z.wSojuszu(stan, n, m.kto))) return { ok: false, blad: 'Wybierz okrążone miasto – swoje albo sojusznika.' };
      }
      if (a.rodzaj === 'spadochron') {
        m = Z.miasto(stan, a.miasto);
        if (!m || m.kto !== cel || m.okr) return { ok: false, blad: `Wybierz nieokrążone miasto państwa ${C.nazwa}.` };
        if (!Object.keys(Z.sasiedzi(stan, m.t) || {}).some(t => stan.t[t] && stan.t[t].w === n)) return { ok: false, blad: `${m.n} leży za daleko od frontu – desant ląduje tylko przy twojej granicy.` };
      }
      if (a.rodzaj === 'drony') { obj = Z.celSabotazu(stan, cel, a); if (!obj) return { ok: false, blad: a.obiekt || a.miasto ? 'Tego budynku już tam nie ma.' : `${C.nazwa} nie ma budynków.` }; }
      if (a.rodzaj === 'miny' && !C.obiekty.some(o => o.typ === 'port')) return { ok: false, blad: `${C.nazwa} nie ma portu.` };
      if (a.rodzaj === 'kolej' && !(C.kolej > 0)) return { ok: false, blad: `${C.nazwa} nie ma już kolei.` };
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
      const udana = los(stan) < Z.szansaSpecjalnej(stan, n, a.rodzaj === 'zrzut' ? m.okr.zw : cel, a.rodzaj) && !tarcza;
      let skutek;
      if (!udana && a.rodzaj === 'spadochron') {   // desant ginie
        dodajSprzet(N, 'c130', -Math.min(N.sprzet.c130 || 0, W.ile));
        dodajUlamek(N, 'wojsko', -Math.min(R18.spadochron, Math.max(0, poziomy(N).wojsko - minPoziom('wojsko'))));
        skutek = `desant rozbity – stracono ${W.ile}× ${Z.nazwaSprzetu(stan, 'c130')} i 10 tys. żołnierzy`;
      } else if (!udana) {
        const straty = stratyOperacji(stan, n, W);
        skutek = `${tarcza ? '🛡️ atak odparty – cel miał ochronę prewencyjną' : 'operacja nieudana'}${straty ? ` – straty własne: ${straty}` : ' – bez strat'}`;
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
        const w = Z.wojna(stan, n, cel), przed = Z.postep(stan, n, cel);
        w.postep = zaokr(w.postep + (w.a === n ? 1 : -1) * R.desant);
        skutek = `przyczółek zdobyty – front +${R.desant}`;
        skutek += poOperacji(stan, w, n, przed);
      } else if (a.rodzaj === 'most') {
        const ile = N.dostawy.length;
        for (const d of N.dostawy) dodajSurowiec(stan, n, d.s, d.ile);
        N.dostawy = [];
        skutek = `dostawy na miejscu (${ile})`;
      } else if (a.rodzaj === 'zwiad') {
        N.wglad[cel] = stan.runda + R.zwiadTury - 1;
        skutek = `przez ${R.zwiadTury} tury widzisz zadania i zapasy: ${C.nazwa}`;
      } else if (a.rodzaj === 'zrzut') {
        const Rm = Z.ZASADY.miasta.oblezenie;
        m.okr.sur.ropa = zaokr((m.okr.sur.ropa || 0) + m.lud / 1000 * Rm.paliwo, 1000);
        skutek = `${m.n}: zapasy na kolejną turę okrążenia`;
      } else if (a.rodzaj === 'miny') {
        for (const o of C.obiekty) if (o.typ === 'port') o.stop = stan.runda + R18.miny - (C.tura < stan.runda ? 1 : 0);
        skutek = `porty zaminowane – nie działają przez ${R18.miny} tury`;
      } else if (a.rodzaj === 'kolej') {
        C.kolej = Math.max(0, C.kolej - 1);
        skutek = `kolej traci poziom – zostaje ${C.kolej}`;
      } else if (a.rodzaj === 'pokaz') {
        N.pokaz = N.pokaz || {}; N.pokaz[cel] = stan.runda + R18.pokazTury - 1;
        for (const x of Z.sasiedniNarody(stan, cel)) if (x !== n && stan.narody[x].zyje) Z.urazPodboju(stan, n, x, R18.pokazSasiedzi);
        skutek = `przez ${R18.pokazTury} tury twoja przewaga w ultimatach +${Math.round(R18.pokaz * 100)}%; sąsiedzi celu −${R18.pokazSasiedzi} relacji`;
      } else if (a.rodzaj === 'spadochron') {
        okrazenie(stan, m, n);
        skutek = `${m.n} okrążone przez desant`;
      } else if (a.rodzaj === 'eskorta') {
        N.eskorta = stan.runda + R18.eskortaTury - 1;
        skutek = `przez ${R18.eskortaTury} tury wrogie operacje morskie przeciw twoim dostawom mają o połowę mniejszą szansę`;
      } else if (a.rodzaj === 'drony') {
        const B = Z.BUDYNKI[obj.typ];
        if ((obj.poz || 1) <= 1) { C.obiekty.splice(C.obiekty.indexOf(obj), 1); zdejmijBudynek(C, obj.typ, obj.s); skutek = `zniszczono: ${B.nazwa.toLowerCase()} (${Z.nazwaT(stan, obj.t)})`; }
        else { obj.poz--; skutek = `${B.nazwa.toLowerCase()} (${Z.nazwaT(stan, obj.t)}) traci poziom – zostaje ${obj.poz}`; }
        synchronizuj(stan, cel);
      } else if (a.rodzaj === 'manewry') {
        N.manewry = stan.runda + R18.manewryTury - 1; C.manewry = N.manewry;
        Z.zmienRelacje(stan, n, cel, R18.manewryRelacje);
        skutek = `relacje +${R18.manewryRelacje}, przez ${R18.manewryTury} tury oba wojska +${Math.round(R18.manewry * 100)}% siły`;
      } else if (a.rodzaj === 'bombowce') {
        const co = zniszczBudynek(stan, cel, true);
        dodajUlamek(C, 'stabilnosc', -0.5);
        skutek = `${co ? 'zniszczono: ' + co + ', ' : ''}poparcie −2,5%`;
      }
      if (udana) { N.licz.spec++; N.licz['s_' + a.rodzaj] = (N.licz['s_' + a.rodzaj] || 0) + 1; if (S.wrogie >= 20 || S.wojna) N.licz.bojowe++; }
      // zwiad jest cichy, gdy się uda; pozostałe operacje przeciw innemu państwu są jawne i (wrogie) psują relacje
      const jawna = !!cel && !(a.rodzaj === 'zwiad' && udana);
      if (jawna && S.wrogie && !wojna) Z.zmienRelacje(stan, n, cel, -S.wrogie);
      if (jawna) wpis(stan, `${S.ikona} ${N.nazwa} → ${C.nazwa}: ${S.nazwa.toLowerCase()} – ${skutek}.`, S.wrogie || S.wojna ? 'wojna' : 'dyplomacja', [n, cel]);
      return { ok: true, udana, tekst: `${S.nazwa}: ${skutek}.` };
    },
    buduj(stan, n, a, N) {
      const B = Z.BUDYNKI[a.budynek];
      if (!B) return { ok: false, blad: 'Nie ma takiego budynku.' };
      if (B.wybor && !Z.KOPALINY.includes(a.s)) return { ok: false, blad: 'Wybierz surowiec dla kopalni.' };
      const ba = blokadaAtomu(stan, n, a.budynek);
      if (ba) return { ok: false, blad: ba };
      if (B.max && Z.liczbaBudynkow(stan, n, a.budynek, true) >= Z.limitBudynku(stan, n, a.budynek)) return { ok: false, blad: `Najwyżej ${Z.limitBudynku(stan, n, a.budynek)} (${B.nazwa}).` };
      if (a.tryb === 'kupno' && !B.kupno) return { ok: false, blad: `${B.nazwa}: tego nie da się odkupić – budowa trwa tylko 1 turę.` };
      if (a.tryb === 'kupno' && !Z.zostaloOdkupu(stan, n, a.budynek)) return { ok: false, blad: `${B.nazwa}: inwestorzy nie mają już nic na sprzedaż (najwyżej ${Z.ZASADY.odkup} na całą grę). Zbuduj od zera.` };
      if (a.budynek === 'stoczniaWoj' && !N.bud.port) return { ok: false, blad: 'Stocznia wojenna potrzebuje portu – najpierw zbuduj port w mieście nad morzem.' };
      // miasto: wskazane (a.m) albo wybrane samo; budynek „do wyboru” bez wskazania (a.poza) stawia się poza miastem
      const g = Z.gdzie(a.budynek), poza = g === 'poza' || (g === 'oba' && (a.poza === undefined ? true : !!a.poza));
      let m = null;
      if (g !== 'oboz') {
        m = a.m || Z.najlepszeMiasto(stan, n, a.budynek, poza, a.s);
        if (!m) {
          const lista = Z.miasta(stan, n);
          // port i stocznia: powód z największego miasta nad morzem (podpowiada, co rozbudować), a nie z miasta w głębi kraju
          if (a.budynek === 'port' || B.brzeg) lista.sort((x, y) => (!!y.morze - !!x.morze) || y.poz - x.poz);
          const powod = !lista.length ? 'nie masz żadnego miasta' : (a.budynek === 'port' || B.brzeg) && !lista[0].morze ? 'nie masz miasta nad morzem' : lista.map(x => Z.bladMiasta(stan, n, a.budynek, x.id, poza, a.s)).filter(Boolean)[0] || 'brak miejsca';
          return { ok: false, blad: `${B.nazwa}: żadne miasto nie może go przyjąć – ${powod.charAt(0).toLowerCase() + powod.slice(1)}` };
        }
        const bl = Z.bladMiasta(stan, n, a.budynek, m, poza, a.s);
        if (bl) return { ok: false, blad: bl };
      }
      const k = Z.kosztBudowy(stan, n, a.budynek, a.tryb === 'kupno' ? 'kupno' : 'budowa', B.wybor ? a.s : undefined), b = niestac(N, k);
      if (b) return { ok: false, blad: b };
      zaplac(N, k);
      if (a.tryb === 'kupno') { N.odk = N.odk || {}; N.odk[a.budynek] = (N.odk[a.budynek] || 0) + 1; }
      const bud = { typ: a.budynek, s: B.wybor ? a.s : null, za: k.tury };
      if (m) { bud.m = m; if (poza) bud.poza = 1; }
      if (a.budynek === 'atomowa') bud.rk = Z.reaktorBudowy(stan, n);
      N.budowy.push(bud);
      const mn = m && Z.miasto(stan, m);
      return { ok: true, tekst: `${B.nazwa}: ${a.tryb === 'kupno' ? 'odkupiono od inwestorów' : 'rozpoczęto budowę'}${mn ? ` (${poza ? 'przy mieście' : 'w mieście'} ${mn.n})` : ''} – gotowe za ${k.tury} ${k.tury === 1 ? 'turę' : 'tury'}.` };
    },
    operacja(stan, n, a, N) {
      const O = Z.OPERACJE[a.rodzaj], cel = a.cel;
      if (!O || !zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowa operacja.' };
      if (N.ops.length >= Z.ZASADY.operacjiMax) return { ok: false, blad: `Najwyżej ${Z.ZASADY.operacjiMax} operacji w jednej turze.` };
      const C = stan.narody[cel];
      if (a.rodzaj === 'kradziez' && poziomy(C).technologia <= poziomy(N).technologia) return { ok: false, blad: 'Cel nie ma więcej naukowców.' };
      if (a.rodzaj === 'sabotaz' && a.miasto && !(Z.miasto(stan, a.miasto) && Z.miasto(stan, a.miasto).kto === cel)) return { ok: false, blad: `To miasto nie należy do: ${C.nazwa}.` };
      if (O.dzial && poziomy(C)[O.dzial] <= minPoziom(O.dzial) + 1e-9) return { ok: false, blad: `${C.nazwa}: ${Z.DZIALY[O.dzial].nazwa.toLowerCase()} jest już na minimum (${Z.fmtDzial(O.dzial, minPoziom(O.dzial))}) – dywersja nic nie da.` };
      if (O.kat && !Object.keys(C.sprzet || {}).some(t => Z.SPRZET[t] && Z.SPRZET[t].kat === O.kat && C.sprzet[t] > 0)) return { ok: false, blad: `${C.nazwa} nie ma sprzętu tego rodzaju (${Z.RODZAJE_WOJSK[O.kat].nazwa.toLowerCase()}) – dywersja nic nie da.` };
      // wersja 18: cele nowych operacji (domyślne, gdy nie wskazano)
      const T = Z.ZASADY.tajne, cele = Z.celeOperacji(stan, n, cel, a);
      if (cele.blad) return { ok: false, blad: cele.blad };
      if (a.flaga && (!zywy(stan, n, a.flaga) || a.flaga === cel)) return { ok: false, blad: 'Fałszywa flaga: wskaż inne państwo, na które ma spaść wina.' };
      const koszt = Z.kosztOperacji(stan, n, a.rodzaj, cel) + (a.flaga ? Z.kosztFlagi(stan, n, cel) : 0);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt); N.ops.push(cel);
      const tarcza = odparty(stan, cel);   // ochrona prewencyjna: operacja nieudana, sprawca znany
      const udana = los(stan) < Z.szansaOperacji(stan, n, cel) && !tarcza;
      const wykryty = tarcza || Z.zd(stan, cel).wykrywa || ((C.podwojni || {})[n] || 0) >= stan.runda || los(stan) < (udana ? ogr(0.1 + 0.06 * (C.d.wywiadW - N.d.wywiadZ), 0, 0.6) : ogr(0.5 + 0.05 * C.d.wywiadW, 0, 0.9));
      let skutek = '';
      const flagaOk = !!a.flaga && wykryty && !tarcza && los(stan) < T.flagaSzansa;   // wina spada na wskazane państwo
      const kto = flagaOk ? a.flaga : n;
      if (udana) {
        const R = Z.ZASADY; N.licz.ops++;
        if (a.rodzaj === 'terror') { C.d.stabilnosc = Math.max(R.minStabilnosc, C.d.stabilnosc - 2); skutek = 'zamach – poparcie społeczne −10%'; }
        else if (O.dzial) {
          // dywersja: cały krok danego rodzaju wojsk (albo tyle, ile zostało do minimum)
          const J = Z.DZIALY[O.dzial].jedn, przed = poziomy(C)[O.dzial];
          dodajUlamek(C, O.dzial, -1);
          const ubylo = Math.round((przed - poziomy(C)[O.dzial]) * J.krok);
          skutek = `${O.nazwa.toLowerCase()} – ubyło ${ubylo}${J.po}`;
        } else if (O.kat) {
          // dywersja w sprzęcie: 10% każdego typu, a gdy to za mało – jedna sztuka najliczniejszego
          let co = stracSprzet(stan, cel, O.kat, 0.1);
          if (!co) { const t = Object.keys(C.sprzet).filter(x => Z.SPRZET[x].kat === O.kat && C.sprzet[x] > 0).sort((x, y) => C.sprzet[y] - C.sprzet[x])[0]; if (t) { dodajSprzet(C, t, -1); co = `1× ${Z.nazwaSprzetu(stan, t)}`; } }
          skutek = `${O.nazwa.toLowerCase()} – zniszczono: ${co || 'nic'}`;
        } else if (a.rodzaj === 'korupcja') {
          if (Z.zd(stan, cel).bezKorupcji) skutek = 'próba przekupienia urzędników – bez skutku';
          else { const o = zasiej(stan, cel, 'kor', null); skutek = o ? 'afera korupcyjna w jednym z budynków – korupcja +6%' : 'próba przekupienia urzędników – brak budynków, bez skutku'; }
        }
        else if (a.rodzaj === 'wplywy') { const o = zasiej(stan, cel, 'siatka', n); skutek = o ? 'obca siatka agentów w jednym z budynków – wpływy obcych mocarstw +4%' : 'brak budynków, w których dałoby się ukryć agentów'; }
        else if (a.rodzaj === 'kradziez') { dodajUlamek(C, 'technologia', -R.nauka.kradziez); dodajUlamek(N, 'technologia', R.nauka.kradziez); skutek = `wykradziono technologie – ubyło ${Z.liczba(R.nauka.kradziez * Z.DZIALY.technologia.jedn.krok, 1)} tys. naukowców${Z.kradziezBadan ? Z.kradziezBadan(stan, n, cel) : ''}`; }
        else if (a.rodzaj === 'cyber') {
          const do_ = stan.runda + T.cyber - (C.tura < stan.runda ? 1 : 0);
          if (cele.co === 'kolej') { C.kolejStop = do_; skutek = `cyberatak – kolej stoi przez ${T.cyber} tury`; }
          else { cele.obiekt.stop = do_; skutek = `cyberatak – ${Z.BUDYNKI[cele.obiekt.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, cele.obiekt.t)}) stoi przez ${T.cyber} tury`; }
        } else if (a.rodzaj === 'werbunek') {
          const q = Math.min(C.sprzet[cele.typ] || 0, Math.max(1, Math.floor((C.sprzet[cele.typ] || 0) * T.werbunek)));
          dodajSprzet(C, cele.typ, -q); dodajSprzet(N, cele.typ, q);
          skutek = `oficer dezerteruje – ${q}× ${Z.nazwaSprzetu(stan, cele.typ)}`;
        } else if (a.rodzaj === 'strajki') {
          const do_ = stan.runda + T.strajki - (C.tura < stan.runda ? 1 : 0);
          for (const o of C.obiekty) if (o.m === cele.miasto.id && o.typ === 'firma') o.stop = do_;
          dodajUlamek(C, 'stabilnosc', -T.strajkiPoparcie);
          synchronizuj(stan, cel);
          skutek = `strajki w mieście ${cele.miasto.n} – firmy stoją przez ${T.strajki} tury, poparcie −2,5%`;
        } else if (a.rodzaj === 'zamach') {
          dodajUlamek(C, 'technologia', -T.zamach);
          skutek = `zamach na naukowców – ubyło ${Z.liczba(T.zamach * Z.DZIALY.technologia.jedn.krok)} tys.`;
        } else if (a.rodzaj === 'magazyn') {
          const q = Math.min(T.magazyn, Math.floor((C.sur[cele.s] || 0) * 1000) / 1000);
          C.sur[cele.s] = zaokr(C.sur[cele.s] - q, 1000); N.dostawy.push({ s: cele.s, ile: q, za: 1 });
          skutek = `kradzież z magazynu – ${Z.SUROWCE[cele.s].nazwa}: ${Z.ilosc(cele.s, q)}`;
        } else if (a.rodzaj === 'podwojni') {
          const x = Math.min(Math.max(0, poziomy(C).wywiadZ - minPoziom('wywiadZ')), T.podwojni * Z.wartoscDzialu('wywiadZ', poziomy(C).wywiadZ) / Z.DZIALY.wywiadZ.jedn.krok);
          dodajUlamek(C, 'wywiadZ', -x); dodajUlamek(N, 'wywiadZ', x / 2);
          N.podwojni = N.podwojni || {}; N.podwojni[cel] = stan.runda + T.podwojniTury - 1;
          skutek = `podwójni agenci – ubyło ${Math.round(x * Z.DZIALY.wywiadZ.jedn.krok)} agentów`;
        } else if (a.rodzaj === 'dezinformacja') {
          Z.zmienRelacje(stan, cel, cele.wobec, -T.dezinformacja);
          skutek = `dezinformacja – relacje z państwem ${stan.narody[cele.wobec].nazwa} −${T.dezinformacja}`;
        }
        else if (a.rodzaj === 'sabotaz') {
          // wersja 18: wybrany (albo losowy) budynek przestaje działać i traci 1–3 poziomy; bez budynków – budowa albo skarbiec
          const o = Z.celSabotazu(stan, cel, a), co = o ? sabotujObiekt(stan, cel, o) : (a.obiekt || a.miasto) ? null : C.budowy.length ? zniszczBudynek(stan, cel, false, true) : null;
          if (co) skutek = `sabotaż – ${co}`;
          else if (a.obiekt || a.miasto) skutek = 'sabotaż – wskazanego budynku już tam nie ma';
          else { const kw = zaokr(Math.max(0, C.skarb) * 0.08); C.skarb = zaokr(C.skarb - kw); skutek = kw > 0 ? `sabotaż – straty ${Z.kasa(kw)}` : 'sabotaż bez większych strat'; }
        }
        wpis(stan, `${C.nazwa}: ${skutek}. Sprawca: ${wykryty ? (flagaOk ? stan.narody[a.flaga].nazwa : N.nazwa) : 'nieznany'}.`, 'tajne', [cel], wykryty ? null : cel);
      } else if (tarcza) {
        wpis(stan, `🛡️ ${C.nazwa}: ochrona prewencyjna udaremnia operację (${O.nazwa.toLowerCase()}) – sprawca: ${N.nazwa}.`, 'tajne', [n, cel]);
      } else if (wykryty) {
        wpis(stan, `${C.nazwa} udaremnia operację (${O.nazwa.toLowerCase()}) i wskazuje sprawcę: ${stan.narody[kto].nazwa}.`, 'tajne', [kto, cel]);
      } else {
        wpis(stan, `${C.nazwa}: służby udaremniły obcą operację. Sprawca nieznany.`, 'tajne', [cel], cel);
      }
      if (wykryty) {
        Z.zmienRelacje(stan, kto, cel, -40);
        for (const s of Z.sojusznicy(stan, cel)) if (s !== kto) Z.urazPodboju(stan, kto, s, 15);
      }
      return { ok: true, udana, wykryty, tekst: `${O.nazwa}: ${tarcza ? 'cel miał ochronę prewencyjną – operacja udaremniona' : udana ? 'operacja udana' + (skutek ? ` (${skutek})` : '') : 'operacja nieudana'}${flagaOk ? ` – wykryto ją, ale wina spadła na: ${stan.narody[a.flaga].nazwa}` : a.flaga && wykryty ? ' – fałszywa flaga nie zadziałała, wykryto, kto za nią stoi!' : wykryty ? ' – i wykryto, kto za nią stoi!' : ', sprawca pozostał nieznany.'}` };
    },
    // zwiad wywiadu: rodzaj danych o celu; budynki – w mieście (a.miasto) albo w kole wokół punktu (a.p)
    zwiad(stan, n, a, N) {
      const R = Z.ZASADY.zwiady, cel = a.cel, Zw = Z.ZWIADY[a.rodzaj];
      if (!Zw || !zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy zwiad.' };
      const C = stan.narody[cel];
      let obszar = null;
      if (a.rodzaj === 'budynki') {
        if (a.miasto) { const m = Z.miasto(stan, a.miasto); if (!m || m.kto !== cel) return { ok: false, blad: `To miasto nie należy do: ${C.nazwa}.` }; obszar = { miasto: m.id, n: m.n }; }
        else if (Array.isArray(a.p) && a.p.every(Number.isFinite)) obszar = { p: a.p, r: R.promien };
        else return { ok: false, blad: 'Wskaż miasto albo punkt na mapie.' };
      }
      if (Z.zwiadyTeraz(stan, n) >= Z.limitZwiadow(stan, n)) return { ok: false, blad: `Limit zwiadów na tę turę: ${Z.limitZwiadow(stan, n)} (więcej agentów – więcej zwiadów).` };
      const koszt = Z.kosztZwiadu(stan, n, a.rodzaj, cel);
      if (N.skarb < koszt) return { ok: false, blad: `Za mało pieniędzy (potrzeba ${Z.kasa(koszt)}).` };
      N.skarb = zaokr(N.skarb - koszt);
      N.zw = { r: stan.runda, ile: Z.zwiadyTeraz(stan, n) + 1 };
      const tarcza = odparty(stan, cel), udana = !tarcza && los(stan) < Z.szansaZwiadu(stan, n, cel);
      if (udana) {
        N.raporty = N.raporty || {}; const Rc = N.raporty[cel] = N.raporty[cel] || {};
        const d = zaszum(stan, Z.daneWywiadu(stan, cel, a.rodzaj, obszar), '');
        if (a.rodzaj === 'budynki') Rc.budynki = [{ r: stan.runda, obszar, d }].concat((Rc.budynki || []).filter(x => JSON.stringify(x.obszar) !== JSON.stringify(obszar))).slice(0, 6);
        else Rc[a.rodzaj] = { r: stan.runda, d };
        N.licz.zwiady = (N.licz.zwiady || 0) + 1;
        return { ok: true, udana: true, tekst: `${Zw.ikona} Zwiad udany: ${C.nazwa} – ${Zw.nazwa.toLowerCase()}${obszar ? ` (${obszar.n || 'wskazany obszar'}: ${d.lista.length} budynków)` : ''}. Liczby mogą się mylić o 10–20%.` };
      }
      const wykryty = tarcza || los(stan) < ogr(0.5 + 0.05 * C.d.wywiadW, 0, 0.9);
      if (wykryty) {
        Z.zmienRelacje(stan, n, cel, -R.relacje);
        wpis(stan, `🕵️ ${C.nazwa} wykrywa obcy zwiad (${Zw.nazwa.toLowerCase()}) – zleceniodawca: ${N.nazwa}.`, 'tajne', [n, cel]);
      }
      return { ok: true, udana: false, wykryty, tekst: `Zwiad nieudany${tarcza ? ' – cel ma ochronę prewencyjną' : ''}${wykryty ? ` i wykryty: relacje −${R.relacje}` : ''}.` };
    },
    // wymiana raportów z sojusznikiem (patronem, satelitą): wyłączenie działa w obie strony
    wymianaWywiadu(stan, n, a, N) {
      if (!zywy(stan, n, a.cel) || !Z.sojusznicy(stan, n).includes(a.cel)) return { ok: false, blad: 'Raportami wymieniasz się tylko z sojusznikami, patronem i satelitami.' };
      N.bezWymiany = N.bezWymiany || {};
      const wlacz = a.wlacz === undefined ? !!N.bezWymiany[a.cel] : !!a.wlacz;
      if (wlacz) delete N.bezWymiany[a.cel]; else N.bezWymiany[a.cel] = true;
      return { ok: true, tekst: `Wymiana wywiadu z: ${stan.narody[a.cel].nazwa} – ${wlacz ? 'włączona' : 'wyłączona (w obie strony)'}.` };
    },
    // --- dyplomacja ---
    wojna(stan, n, a) {
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      if (Z.wWojnie(stan, n, a.cel)) return { ok: false, blad: 'Już trwa wojna.' };
      if (!Z.wojnaDozwolona(stan)) return { ok: false, blad: `Pokój na start: wojnę można wypowiedzieć dopiero od tury ${Z.ZASADY.pokojStart + 1}.` };
      const pat = Z.patroni(stan, n);
      if (pat.length && !pat.includes(a.cel)) return { ok: false, blad: `Państwo satelickie nie wypowiada wojen. Najpierw wyzwól się spod zależności (wojna z patronem: ${pat.map(p => stan.narody[p].nazwa).join(' albo ')}).` };
      const zlamany = !!Z.pakt(stan, n, a.cel);
      if (zlamany) zlamPakt(stan, n, a.cel);
      if (!((stan.narody[n].casus || {})[a.cel] >= stan.runda)) zdarzenie(stan, 'wojna', n, a.cel);   // wojna bez powodu – świat może odpowiedzieć sankcjami
      wypowiedzWojne(stan, n, a.cel);
      return { ok: true, tekst: `Wypowiedziano wojnę: ${stan.narody[a.cel].nazwa}.${zlamany ? ` Złamałeś pakt o nieagresji: poparcie −${Z.ZASADY.pakt.stabilnosc * 5}%, relacje z mocarstwami −${Z.ZASADY.pakt.opinia}.` : ''}` };
    },
    sojusz(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'sojusz' }); },
    // dostawca wstrzymuje (albo wznawia) dostawy własnego kontraktu – kupiec nie płaci, czas kontraktu biegnie
    wstrzymaj(stan, n, a, N) {
      const k = (stan.kontrakty || []).find(x => x.id === a.id && x.od === n);
      if (!k) return { ok: false, blad: 'Dostawy wstrzymuje tylko dostawca – to nie jest twój kontrakt.' };
      k.wstrzymany = !k.wstrzymany;
      if (k.wstrzymany) Z.zmienRelacje(stan, n, k.dla, -Z.ZASADY.wstrzymanie.relacje);
      const B = stan.narody[k.dla];
      if (B.gracz === 'czlowiek') wpis(stan, `${k.wstrzymany ? '⏸' : '▶'} ${N.nazwa} ${k.wstrzymany ? 'wstrzymuje' : 'wznawia'} dostawy dla: ${B.nazwa} (${opisKontraktu(k)}).`, 'dyplomacja', [n, k.dla], k.dla);
      return { ok: true, tekst: k.wstrzymany ? `Wstrzymano dostawy dla: ${B.nazwa} (relacje −${Z.ZASADY.wstrzymanie.relacje}). Kupiec nie płaci, a czas kontraktu biegnie.` : `Wznowiono dostawy dla: ${B.nazwa}.` };
    },
    // blokada tranzytu koleją przez własny kraj: dostawy od i dla wskazanego państwa jadą dłużej i drożej
    tranzyt(stan, n, a, N) {
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const R = Z.ZASADY.tranzyt, jest = Z.blokujeTranzyt(stan, n, a.cel), C = stan.narody[a.cel];
      stan.tranzyt = stan.tranzyt || [];
      if (a.blokuj === false || (a.blokuj === undefined && jest)) {
        if (!jest) return { ok: false, blad: 'Nie blokujesz tranzytu tego państwa.' };
        stan.tranzyt = stan.tranzyt.filter(b => !(b.kto === n && b.wobec === a.cel));
        return { ok: true, tekst: `Kolej znów przepuszcza dostawy od i dla: ${C.nazwa}.` };
      }
      if (jest) return { ok: false, blad: 'Już blokujesz tranzyt tego państwa.' };
      stan.tranzyt.push({ kto: n, wobec: a.cel, r: stan.runda });
      return { ok: true, tekst: `Blokada tranzytu: dostawy od i dla: ${C.nazwa} jadące koleją przez twój kraj docierają o turę później i są droższe o ${Math.round(R.cena * 100)}%. Za każdy zablokowany kontrakt relacje z obiema stronami −${R.relacje}.` };
    },
    // sankcje gospodarcze (tylko mocarstwa): cel traci podatki, kontrakty i umowy między wami się kończą
    sankcje(stan, n, a, N) {
      const R = Z.ZASADY.sankcje;
      if (!Z.mocarstwo(stan, n)) return { ok: false, blad: 'Sankcje nakładają tylko mocarstwa.' };
      if (!zywy(stan, n, a.cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const jest = Z.sankcjeOd(stan, n).find(x => x.cel === a.cel);
      if (jest) return { ok: false, blad: `Twoje sankcje już obowiązują (do tury ${jest.do}).` };
      if (Z.zalezne(stan, n, a.cel)) return { ok: false, blad: 'Nie nakładasz sankcji na państwo zależne.' };
      if (Z.traktat(stan, n, a.cel) && Z.zlamSojusz) Z.zlamSojusz(stan, n, a.cel, 'sankcje');
      const x = nalozSankcje(stan, n, a.cel), C = stan.narody[a.cel];
      return { ok: true, tekst: `Sankcje na: ${C.nazwa} przez ${R.tury} tur – jego podatki −${Math.round(Z.karaSankcji(stan, a.cel) * 100)}%${x.koalicja ? ' (koalicja)' : ''}; kontrakty i umowy między wami wygasły, relacje −${R.relacje}.` };
    },
    zniesSankcje(stan, n, a, N) {
      const jest = Z.sankcjeOd(stan, n).find(x => x.cel === a.cel);
      if (!jest) return { ok: false, blad: 'Nie masz sankcji na to państwo.' };
      stan.sankcje = stan.sankcje.filter(x => x !== jest);
      Z.zmienRelacje(stan, n, a.cel, Z.ZASADY.sankcje.znies);
      return { ok: true, tekst: `Zniesiono sankcje: ${stan.narody[a.cel].nazwa} (relacje +${Z.ZASADY.sankcje.znies}).` };
    },
    pakt(stan, n, a) { return propozycja(stan, n, a.cel, { typ: 'pakt' }); },   // pakt o nieagresji
    // prośba do sojuszniczego mocarstwa o wspólne sankcje na cel
    wspolneSankcje(stan, n, a) { return propozycja(stan, n, a.sojusznik, { typ: 'sankcjeWsp', cel: a.cel }); },
    // pokój; warunek 'satelita' = cel zostaje twoim państwem satelickim, 'poddanie' = ty zostajesz jego satelitą
    pokoj(stan, n, a) {
      if (a.warunek && a.warunek !== 'satelita' && a.warunek !== 'poddanie') return { ok: false, blad: 'Nieznany warunek pokoju.' };
      return propozycja(stan, n, a.cel, a.warunek ? { typ: 'pokoj', satelita: a.warunek === 'satelita' ? a.cel : n } : { typ: 'pokoj' });
    },
    // ultimatum niezależności: satelita kupuje wolność – oddaje patronowi (patronom) na stałe część firm i fabryk
    wykup(stan, n, a, N) {
      const R = Z.ZASADY.niezaleznosc, pat = (stan.satelity || []).filter(x => x.s === n && stan.narody[x.p].zyje).map(x => x.p);
      if ((stan.satelity || []).some(x => x.s === n && x.u && (x.u.dykt || x.u.izol))) return { ok: false, blad: 'Patron na to nie pozwala: narzucił dyktaturę albo izolację. Zostaje bunt.' };
      if (!pat.length) return { ok: false, blad: 'Nie jesteś państwem satelickim.' };
      if (pat.some(p => Z.wWojnie(stan, n, p))) return { ok: false, blad: 'Trwa wojna z patronem – wolność wywalczysz na froncie.' };
      const oddane = [];
      pat.forEach((p, i) => oddane.push(...oddajBudynki(stan, n, p, R.wykup / pat.length)));
      stan.satelity = stan.satelity.filter(x => x.s !== n);
      synchronizuj(stan, n);
      wpis(stan, `🕊 ${N.nazwa} wykupuje niezależność od: ${pat.map(p => stan.narody[p].nazwa).join(' i ')} – oddaje na stałe ${oddane.length} budynków.`, 'wazne', [n].concat(pat));
      return { ok: true, tekst: `Jesteś wolny. Patron dostał na stałe ${oddane.length} budynków (${Math.round(R.wykup * 100)}% firm i fabryk).` };
    },
    // patron zwalnia państwo satelickie z zależności
    uwolnij(stan, n, a, N) {
      if (!zywy(stan, n, a.cel) || !Z.jestPatronem(stan, n, a.cel)) return { ok: false, blad: 'To nie jest twoje państwo satelickie.' };
      stan.satelity = stan.satelity.filter(x => !(x.s === a.cel && x.p === n));
      Z.zmienRelacje(stan, n, a.cel, 40);
      wpis(stan, `🕊 ${N.nazwa} zwalnia z zależności: ${stan.narody[a.cel].nazwa}.`, 'wazne', [n, a.cel]);
      return { ok: true, tekst: `${stan.narody[a.cel].nazwa}: koniec zależności. Relacje +40.` };
    },
    // wspólny atak: prosisz sojusznika (albo satelitę), żeby uderzył razem z tobą na państwo, z którym walczysz
    wspolnyAtak(stan, n, a, N) {
      const x = a.sojusznik, cel = a.cel;
      if (!zywy(stan, n, x) || !zywy(stan, n, cel) || x === cel) return { ok: false, blad: 'Nieprawidłowy sojusznik albo cel.' };
      if (!Z.wSojuszu(stan, n, x)) return { ok: false, blad: `${stan.narody[x].nazwa} nie jest twoim sojusznikiem.` };
      if (!Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Najpierw wypowiedz wojnę – wspólny atak to pomoc w trwającej wojnie.' };
      if (Z.wSojuszu(stan, x, cel)) return { ok: false, blad: `${stan.narody[x].nazwa} nie zaatakuje własnego sojusznika.` };
      if ((stan.wspolne || []).some(w => w.cel === cel && ((w.a === n && w.b === x) || (w.a === x && w.b === n)))) return { ok: false, blad: 'Wspólny atak na to państwo już trwa.' };
      return propozycja(stan, n, x, { typ: 'wspolny', cel });
    },
    // patron prosi państwo satelickie o kontyngent wojsk (na kilka tur)
    kontyngent(stan, n, a, N) {
      const cel = a.cel, R = Z.ZASADY.kontyngent;
      if (!zywy(stan, n, cel) || !Z.zalezne(stan, n, cel)) return { ok: false, blad: 'O specjalną pomoc wojenną (kontyngent) prosisz tylko swoje państwo satelickie albo swojego patrona.' };
      const C = stan.narody[cel], jest = Z.kontyngent(stan, cel);
      if (jest) return { ok: false, blad: `${C.nazwa}: kontyngent już u ciebie służy (jeszcze ${Math.max(1, jest.do - stan.runda)} tur).` };
      const dal = Z.mozliwyKontyngent(stan, cel);
      if (!Object.keys(dal).length) return { ok: false, blad: `${C.nazwa} nie ma już wojsk, które można wysłać.` };
      wyslijKontyngent(stan, cel, n, R);
      // specjalna pomoc wojenna: także pieniądze (jak prośba sojusznika) i surowiec, którego proszącemu brakuje najbardziej
      const Rp = Z.ZASADY.prosba, kwota = zaokr(Math.min(Rp.max, C.skarb * Rp.czesc)), extra = [];
      if (kwota >= 1) { C.skarb = zaokr(C.skarb - kwota); N.skarb = zaokr(N.skarb + kwota); extra.push(Z.kasa(kwota)); }
      const zuz = Z.zuzycie(stan, n).razem, zuzC = Z.zuzycie(stan, cel).razem;
      const sur = Object.keys(zuz).filter(x => zuz[x] > 0 && C.sur[x] - Rp.surowiec >= (zuzC[x] || 0) * 3).sort((x, y) => N.sur[x] / zuz[x] - N.sur[y] / zuz[y])[0];
      if (sur) { C.sur[sur] -= Rp.surowiec; dodajSurowiec(stan, n, sur, Rp.surowiec); extra.push(`${Z.SUROWCE[sur].nazwa} – ${Z.ilosc(sur, Rp.surowiec)}`); }
      const satK = (stan.satelity || []).find(x => x.p === n && x.s === cel);   // relacje patrona z satelitą nie spadają, za to rośnie opór
      if (satK) { satK.u = satK.u || { sur: {}, op: 0 }; satK.u.op = Math.min(100, (satK.u.op || 0) + R.relacje); } else Z.zmienRelacje(stan, n, cel, -R.relacje);
      const opis = Z.opisKontyngentu(dal, stan) + (extra.length ? '; do tego ' + extra.join(' i ') : '');
      wpis(stan, `🪖 ${C.nazwa} wysyła kontyngent do państwa: ${N.nazwa} (${opis}) na ${R.tury} tur.`, 'wazne', [n, cel]);
      return { ok: true, tekst: `${C.nazwa} wysyła kontyngent: ${opis}. Wojska wrócą za ${R.tury} tur.${satK ? ` Opór +${R.relacje}.` : ''}` };
    },
    // żądanie koncesji pod groźbą ataku
    ultimatum(stan, n, a, N) {
      const R = Z.ZASADY.koncesje, cel = a.cel, K = Z.KONCESJE[a.rodzaj];
      if (!K) return { ok: false, blad: 'Nie ma takiej koncesji.' };
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const C = stan.narody[cel];
      if (Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Trwa wojna – żądania stawia się przy pokoju.' };
      if (Z.jestPatronem(stan, cel, n)) return { ok: false, blad: 'Nie postawisz ultimatum swojemu patronowi.' };
      if (Z.pakt(stan, n, cel)) return { ok: false, blad: 'Macie pakt o nieagresji – nie możesz grozić atakiem.' };
      if (Z.wSojuszu(stan, n, cel) && !Z.jestPatronem(stan, n, cel)) return { ok: false, blad: 'To twój sojusznik.' };
      if (N.ult === stan.runda) return { ok: false, blad: 'Możesz postawić jedno ultimatum na turę.' };
      if (N.ultimata[cel] && stan.runda - N.ultimata[cel] < R.przerwa) return { ok: false, blad: `${C.nazwa}: następne ultimatum dopiero za ${R.przerwa - (stan.runda - N.ultimata[cel])} tur.` };
      if (stan.koncesje.some(x => x.od === cel && x.dla === n && x.typ === a.rodzaj && x.do > stan.runda)) return { ok: false, blad: 'Ta koncesja już obowiązuje.' };
      if (a.rodzaj === 'embargo' && (!zywy(stan, n, a.na) || a.na === cel)) return { ok: false, blad: 'Wskaż państwo, z którym ma przestać handlować.' };
      if (a.rodzaj === 'gospodarcza' && a.s !== undefined && !Z.SUROWCE[a.s]) return { ok: false, blad: 'Nie ma takiego surowca.' };
      if (stan.propozycje.some(x => x.od === n && x.do === cel && x.typ === 'ultimatum')) return { ok: false, blad: 'Poprzednie ultimatum czeka jeszcze na odpowiedź.' };
      const prz = Z.przewaga(stan, n, cel);
      if (prz < R.przewaga) return { ok: false, blad: `Groźba niewiarygodna: ${C.nazwa} (z sojusznikami) nie boi się twojej siły – potrzebujesz wyraźnie silniejszej armii.` };
      N.ult = stan.runda; N.ultimata[cel] = stan.runda;
      Z.zmienRelacje(stan, n, cel, -R.relacje);
      for (const x in stan.narody) if (x !== n && x !== cel && stan.narody[x].zyje && Z.relacja(stan, x, cel) > 20) Z.urazPodboju(stan, n, x, R.opinia, cel);
      return propozycja(stan, n, cel, Object.assign({ typ: 'ultimatum', rodzaj: a.rodzaj }, a.rodzaj === 'embargo' ? { na: a.na } : {}, a.rodzaj === 'gospodarcza' ? { s: a.s } : {}));
    },
    // finansowanie opozycji: opłata co turę, poparcie w państwie celu spada; zakończenie: opozycjaStop
    opozycja(stan, n, a, N) {
      const R = Z.ZASADY.opozycja, cel = a.cel;
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowy cel.' };
      const C = stan.narody[cel];
      if (stan.opozycja.some(o => o.od === n && o.cel === cel)) return { ok: false, blad: 'Już finansujesz opozycję w tym państwie.' };
      if (Z.opozycjaNarodu(stan, n).length >= R.max) return { ok: false, blad: `Możesz finansować opozycję najwyżej w ${R.max} państwach naraz.` };
      const koszt = Z.kosztOpozycji(stan, n, cel);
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
    // „targuj się” po odrzuconej ofercie { cel }: szansa, że państwo obniży żądania o 5–15%
    targuj(stan, n, a, N) {
      const T = Z.ZASADY.targi, cel = a.cel;
      if (!zywy(stan, n, cel)) return { ok: false, blad: 'Nieprawidłowe państwo.' };
      const C = stan.narody[cel], g = Z.nego(stan, n, cel);
      if (C.gracz !== 'ai') return { ok: false, blad: 'Z drugim graczem targujcie się sami – wyślij mu po prostu lepszą ofertę.' };
      if (!g || !g.ost) return { ok: false, blad: `Najpierw złóż ofertę – targować się można, gdy ${C.nazwa} ją odrzuci.` };
      if (g.targi >= T.proby) return { ok: false, blad: `${C.nazwa} nie chce się już targować (najwyżej ${T.proby} próby na jedne negocjacje).` };
      g.targi++;
      const udane = los(stan) < Z.szansaTargu(stan, n, cel), przed = g.rabat;
      if (udane) g.rabat = Math.min(T.limit, Math.round((g.rabat + T.min + (T.max - T.min) * los(stan)) * 100) / 100);
      const w = global.MocarstwaAI ? global.MocarstwaAI.wycena(stan, Object.assign({ od: n, do: cel, typ: 'oferta' }, g.ost)) : null;
      const chce = w && Number.isFinite(w.oczekuje) ? ` Oczekuje teraz co najmniej ${Z.kasa(Math.ceil(w.oczekuje))} (twoja oferta jest dla niego warta ${Z.kasa(Math.round(w.dostaje))}).` : '';
      const zostalo = T.proby - g.targi;
      return { ok: true, udana: udane, tekst: (udane ? `${C.nazwa} spuszcza z ceny o ${Math.round((g.rabat - przed) * 100)}%.` : `${C.nazwa} nie ustępuje.`) + chce + (zostalo ? ` Możesz spróbować jeszcze ${zostalo} ${zostalo === 1 ? 'raz' : 'razy'}.` : '') };
    },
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
  const NAZWY_PROP = { sojusz: 'sojuszu', pokoj: 'pokoju', umowa: 'umowy handlowej', oferta: 'układu', ultimatum: 'ultimatum', pakt: 'paktu o nieagresji', wspolny: 'wspólnego ataku', sankcjeWsp: 'wspólnych sankcji' };

  // Opis oferty słowami (dla okien i dziennika)
  Z.opisPozycji = function (stan, x) {
    if (x.typ === 'pieniadze') return Z.kasa(x.ile);
    if (x.typ === 'surowiec') return `${Z.SUROWCE[x.s].nazwa} ${Z.ilosc(x.s, x.ile)}`;
    if (x.typ === 'przywilej') return `📜 przywileje handlowe (${Math.round(Z.ZASADY.przywilejProcent * 100)}% podatków przez ${Z.ZASADY.przywilejTury} tur)`;
    if (x.typ === 'blokada') return `⛔ blokada: ${Z.CIESNINY[x.c].nazwa} wobec ${stan.narody[x.cel].nazwa} (${Z.ZASADY.blokadaTury} tur)`;
    if (x.typ === 'embargo') return `⛔ embargo na: ${stan.narody[x.na] ? stan.narody[x.na].nazwa : '?'} (${Z.ZASADY.embargo.tury} tur)`;
    if (x.typ === 'kontrakt') return `📦 kontrakt: ${Z.SUROWCE[x.s].nazwa} ${Z.ilosc(x.s, x.ile)} na turę przez ${x.tury} tur`;
    const U = Z.ZASADY.udogodnienia;
    if (x.typ === 'wojska') return `🪖 wysłanie wojsk na ${U.wojska.tury} tur (do ${Math.round(U.wojska.kroki * Z.DZIALY.wojsko.jedn.krok)} tys. żołnierzy i ${Math.round(U.wojska.sprzet * 100)}% sprzętu)`;
    if (x.typ === 'obietnica') return `🤝 obietnica inwestycji (firma zagraniczna w ciągu ${U.obietnica.tury} tur)`;
    if (x.typ === 'technologia') return `🔬 przekazanie technologii (+${lb(U.technologia.zysk * Z.DZIALY.technologia.jedn.krok)} tys. naukowców)`;
    if (x.typ === 'firma') return `🏢 firma na poziomie ${x.poz} (jako firma zagraniczna)`;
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
      } else if (x.typ === 'kontrakt') {
        const b = sprawdzKontraktOferty(stan, dawca, odbiorca, x, lista);
        if (b) return b;
      } else if (x.typ === 'embargo') {
        if (!zywy(stan, dawca, x.na) || x.na === odbiorca) return 'Nieprawidłowy cel embarga.';
        if (Z.embargoNa(stan, dawca).some(e => e.na === x.na)) return `${D.nazwa} już nie handluje z: ${stan.narody[x.na].nazwa}.`;
      } else if (['wojska', 'obietnica', 'technologia', 'firma'].includes(x.typ)) {
        const O = stan.narody[odbiorca];
        if (lista.filter(y => y.typ === x.typ).length > 1) return 'To samo udogodnienie może być w układzie tylko raz.';
        if (x.typ === 'wojska') {
          if (Z.wrogowie(stan, dawca).length) return `${D.nazwa} samo prowadzi wojnę – nie wyśle wojsk.`;
          if (Z.kontyngentyNarodu(stan, odbiorca).some(k => k.od === dawca)) return `${D.nazwa}: wojska już służą w państwie ${O.nazwa}.`;
          if (!Object.keys(Z.mozliwyKontyngent(stan, dawca, Z.ZASADY.udogodnienia.wojska)).length) return `${D.nazwa} nie ma wojsk, które można wysłać.`;
        } else if (x.typ === 'obietnica') {
          if ((stan.obietnice || []).some(o => o.od === dawca && o.dla === odbiorca)) return `${D.nazwa} już obiecało tam inwestycję – najpierw trzeba jej dotrzymać.`;
          const moje = stan.inwestycje.filter(i => i.od === dawca);
          if (moje.length >= Z.limitFirmZag(stan, dawca) || moje.filter(i => i.w === odbiorca).length >= Z.ZASADY.inwestycje.naPanstwo) return `${D.nazwa} ma już tyle firm zagranicznych, że nie zdoła dotrzymać takiej obietnicy.`;
        } else if (x.typ === 'technologia') {
          if (poziomy(D).technologia - Z.ZASADY.udogodnienia.technologia.strata < minPoziom('technologia')) return `${D.nazwa} nie ma technologii do przekazania.`;
        } else { const b = Z.bladWykupu(stan, odbiorca, dawca, x.poz, true); if (b) return b; }
      } else return 'Nieznany składnik układu.';
    }
    return null;
  }
  Z.sprawdzOferte = function (stan, p) {
    if (!p.daje.length && !p.chce.length && !p.umowa && !p.sojusz) return 'Układ jest pusty.';
    if (p.sojusz && Z.wSojuszu(stan, p.od, p.do)) return 'Już jesteście w sojuszu.';
    if (Z.embargo(stan, p.od, p.do) && p.daje.concat(p.chce).some(x => x.typ === 'kontrakt')) return 'Między wami obowiązuje embargo – bez kontraktów.';
    if (Z.sankcje(stan, p.od, p.do) && (p.umowa || p.daje.concat(p.chce).some(x => x.typ === 'kontrakt'))) return 'Między wami obowiązują sankcje – bez kontraktów i umów handlowych.';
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
      else if (x.typ === 'kontrakt') kontraktZOferty(stan, dawca, odbiorca, x);
      else if (x.typ === 'embargo') nalozEmbargo(stan, dawca, x.na, odbiorca);
      else if (x.typ === 'wojska') wyslijKontyngent(stan, dawca, odbiorca, R.udogodnienia.wojska, { uklad: true });
      else if (x.typ === 'obietnica') { stan.obietnice = stan.obietnice || []; stan.obietnice.push({ od: dawca, dla: odbiorca, do: stan.runda + R.udogodnienia.obietnica.tury }); }
      else if (x.typ === 'technologia') { dodajUlamek(O, 'technologia', R.udogodnienia.technologia.zysk); dodajUlamek(D, 'technologia', -R.udogodnienia.technologia.strata); }
      else if (x.typ === 'firma') wykupFirmy(stan, odbiorca, dawca, x.poz, Z.cenaWykupu(stan, x.poz));
    }
  }
  // Kontrakt jako składnik układu: dawca = dostawca, odbiorca = kupiec (płaci zwykłą cenę kontraktu za każdą dostawę).
  // Wynegocjowany kontrakt nie wymaga dobrych relacji ani wystawionej oferty eksportu – mocarstwo-dostawca sprzedaje z magazynów.
  const miejsceNaKontrakt = (stan, od, s) => (Z.mocarstwo(stan, od) ? Z.ZASADY.kontrakty.eksportMax - Z.sprzedane(stan, od, s) : Z.wolnyEksport(stan, od, s));
  function sprawdzKontraktOferty(stan, dawca, odbiorca, x, lista) {
    const K = Z.ZASADY.kontrakty, D = stan.narody[dawca], O = stan.narody[odbiorca];
    if (!Z.SUROWCE[x.s] || !Number.isInteger(x.ile) || x.ile < 1) return 'Nieprawidłowy kontrakt (surowiec, ilość na turę).';
    if (!K.czas[x.tury]) return `Kontrakt można podpisać na ${Object.keys(K.czas).join(', ')} tur.`;
    if (!Z.mocarstwo(stan, odbiorca)) return `${O.nazwa} nie podpisuje kontraktów – robią to tylko mocarstwa.`;
    if (lista.filter(y => y.typ === 'kontrakt').length > 1) return 'W jednym układzie może być tylko jeden kontrakt w każdą stronę.';
    if (Z.wolneKontrakty(stan, odbiorca) <= 0) return `${O.nazwa}: brak miejsca na kolejny kontrakt.`;
    if ((((D.eksport || {})[x.s] || {}).zakaz || []).includes(odbiorca)) return `${D.nazwa} wpisał(a) ${O.nazwa} na listę państw, którym nie sprzedaje (${Z.SUROWCE[x.s].nazwa}).`;
    const wolne = miejsceNaKontrakt(stan, dawca, x.s);
    if (wolne < x.ile) return wolne > 0 ? `${D.nazwa} może dostarczać najwyżej ${Z.ilosc(x.s, wolne)} na turę (${Z.SUROWCE[x.s].nazwa}).` : `${D.nazwa} nie ma wolnego surowca na kontrakt (${Z.SUROWCE[x.s].nazwa}).`;
    return null;
  }
  function kontraktZOferty(stan, dawca, odbiorca, x) {
    const D = stan.narody[dawca], O = stan.narody[odbiorca];
    const c = Z.cenaKontraktu(stan, odbiorca, dawca, x.s, x.tury);
    const k = { id: stan.nastepneId++, od: dawca, dla: odbiorca, s: x.s, ile: x.ile, cena: c.cena, zostalo: x.tury, tury: x.tury, start: stan.runda, brak: 0, uklad: true };
    stan.kontrakty.push(k);
    if (Z.mocarstwo(stan, dawca)) {
      // wynegocjowana ilość dopisuje się do oferty eksportu dostawcy (żeby inni nie kupili tego samego)
      D.eksport = D.eksport || {};
      const e = D.eksport[x.s] || { ile: 0, zakaz: [] };
      D.eksport[x.s] = { ile: Math.max(e.ile, Z.sprzedane(stan, dawca, x.s)), zakaz: e.zakaz || [] };
    }
    O.licz.kontrakty = (O.licz.kontrakty || 0) + 1;
    const dost = dostawaKontraktu(stan, k);
    for (const kto of [dawca, odbiorca]) if (stan.narody[kto].gracz === 'czlowiek') wpis(stan, `📦 Kontrakt z układu: ${D.nazwa} → ${O.nazwa}, ${opisKontraktu(k)} przez ${x.tury} tur po ${Z.kasa(c.cena)}. ${dost}`, 'dyplomacja', [dawca, odbiorca], kto);
  }
  function zalozBlokade(stan, kto, c, cel, doRundy) {
    stan.blokady.push({ c, kto, cel, do: doRundy });
    Z.zmienRelacje(stan, kto, cel, -30);
    wpis(stan, `⛔ ${stan.narody[kto].nazwa} zamyka ${Z.CIESNINY[c].nazwa} dla: ${stan.narody[cel].nazwa}.`, 'wazne', [kto, cel]);
  }
  // ---- Sankcje i zdarzenia polityczne (wersja 18, etap 3) --------------------------------------------------------
  Z.sankcjeNa = (stan, cel) => (stan.sankcje || []).filter(x => x.cel === cel && x.do >= stan.runda);
  Z.sankcjeOd = (stan, n) => (stan.sankcje || []).filter(x => x.od === n && x.do >= stan.runda);
  Z.sankcje = (stan, a, b) => (stan.sankcje || []).some(x => x.do >= stan.runda && ((x.od === a && x.cel === b) || (x.od === b && x.cel === a)));
  Z.karaSankcji = (stan, n) => { const R = Z.ZASADY.sankcje; return Math.min(R.max, R.podatki * Z.sankcjeNa(stan, n).filter(x => Z.mocarstwo(stan, x.od)).length); };
  // zdarzenie, na które komputer może odpowiedzieć sankcjami (lista pamięta dwie ostatnie rundy)
  function zdarzenie(stan, typ, kto, cel) {
    stan.zdarzenia = stan.zdarzenia || [];
    stan.zdarzenia.push({ id: stan.nastepneId++, typ, kto, cel: cel || null, r: stan.runda });
  }
  Z.zdarzenia = stan => stan.zdarzenia || [];
  function nalozSankcje(stan, od, cel) {
    const R = Z.ZASADY.sankcje, O = stan.narody[od], C = stan.narody[cel];
    stan.sankcje = stan.sankcje || [];
    const inni = Z.sankcjeNa(stan, cel).filter(x => x.od !== od && Z.mocarstwo(stan, x.od));
    const x = { od, cel, r: stan.runda, do: stan.runda + R.tury - 1, koalicja: inni.length > 0 };
    stan.sankcje.push(x);
    // koalicja: liczy się każdemu jej członkowi raz za te sankcje (zadanie „Koalicja sankcji”)
    if (x.koalicja) { O.licz.koalicje = (O.licz.koalicje || 0) + 1; for (const y of inni) if (!y.koalicja) { y.koalicja = true; stan.narody[y.od].licz.koalicje = (stan.narody[y.od].licz.koalicje || 0) + 1; } }
    Z.zmienRelacje(stan, od, cel, -R.relacje);
    for (const k of stan.kontrakty.filter(k => (k.od === od && k.dla === cel) || (k.od === cel && k.dla === od))) if (!k.czarny && !Z.wolnyHandel(stan, od, cel)) zakonczKontrakt(stan, k, 'sankcje');   // przemyt trwa mimo sankcji
    usunUmowe(stan, od, cel);
    const ile = Z.sankcjeNa(stan, cel).filter(y => Z.mocarstwo(stan, y.od)).length;
    wpis(stan, `🚫 ${O.nazwa} nakłada sankcje na: ${C.nazwa}${ile > 1 ? ` (koalicja: ${ile} ${ile < 5 ? 'mocarstwa' : 'mocarstw'}, podatki −${Math.round(Z.karaSankcji(stan, cel) * 100)}%)` : ''}.`, 'wazne', [od, cel]);
    return x;
  }
  // ---- Embargo i tranzyt koleją (wersja 18, etap 3) ----------------------------------------------------------------
  // embargo: „kto” nie handluje z „na” (kontrakty w obie strony); „dla” – kto go wymógł
  Z.embargoNa = (stan, kto) => (stan.embarga || []).filter(e => e.kto === kto && e.do >= stan.runda);
  Z.embargo = (stan, a, b) => (stan.embarga || []).some(e => e.do >= stan.runda && ((e.kto === a && e.na === b) || (e.kto === b && e.na === a)));
  function nalozEmbargo(stan, kto, na, dla) {
    stan.embarga = (stan.embarga || []).filter(e => !(e.kto === kto && e.na === na));
    stan.embarga.push({ kto, na, dla, do: stan.runda + Z.ZASADY.embargo.tury - 1 });
    for (const k of stan.kontrakty.filter(k => (k.od === kto && k.dla === na) || (k.od === na && k.dla === kto))) if (!k.czarny && !Z.wolnyHandel(stan, kto, na)) zakonczKontrakt(stan, k, 'embargo');
    if (wazne(stan, kto, na) || stan.narody[dla].gracz === 'czlowiek') wpis(stan, `⛔ ${stan.narody[kto].nazwa} wprowadza embargo na: ${stan.narody[na].nazwa} (wymógł: ${stan.narody[dla].nazwa}, ${Z.ZASADY.embargo.tury} tur).`, 'dyplomacja', [kto, na, dla]);
  }
  // Droga lądowa dla dostawy: [] = sąsiedzi, [x] albo [x, y] = kraje tranzytowe (najkrótsza trasa, bez krajów walczących z dostawcą
  // albo kupcem), null = tylko morze
  Z.trasaLadowa = function (stan, od, dla) {
    if (Z.styk(stan, od, dla)) return [];
    const R = Z.ZASADY.tranzyt, wolno = x => stan.narody[x] && stan.narody[x].zyje && !Z.wWojnie(stan, x, od) && !Z.wWojnie(stan, x, dla);
    let fala = [[od]];
    const byl = new Set([od]);
    for (let krok = 0; krok < R.kraje; krok++) {
      const nowa = [];
      for (const droga of fala) for (const x of Z.sasiedniNarody(stan, droga[droga.length - 1])) {
        if (byl.has(x) || x === dla || !wolno(x)) continue;
        byl.add(x);
        const d = droga.concat(x);
        if (Z.styk(stan, x, dla)) return d.slice(1);
        nowa.push(d);
      }
      fala = nowa;
    }
    return null;
  };
  // kto blokuje tranzyt: lista państw na trasie, które zamknęły kolej dla dostawcy albo kupca
  Z.blokadyTranzytu = (stan, n) => (stan.tranzyt || []).filter(b => b.kto === n);
  Z.blokujeTranzyt = (stan, kto, wobec) => (stan.tranzyt || []).some(b => b.kto === kto && b.wobec === wobec);
  // Budynki oddane na stałe (ultimatum niezależności): część firm i fabryk zostaje na miejscu, ale należy już do nowego właściciela
  function oddajBudynki(stan, od, dla, czesc) {
    const A = stan.narody[od], B = stan.narody[dla];
    const kand = potasuj(stan, A.obiekty.filter(o => !o.wl && (o.typ === 'firma' || Z.BUDYNKI[o.typ].fabryka)));
    const ile = Math.min(kand.length, Math.round(kand.length * czesc + 1e-9) || (kand.length ? 1 : 0)), oddane = [];
    for (const o of kand.slice(0, ile)) {
      A.obiekty.splice(A.obiekty.indexOf(o), 1); zdejmijBudynek(A, o.typ, o.s);
      B.bud[o.typ] = (B.bud[o.typ] || 0) + 1;
      o.przejety = od; delete o.wl;
      B.obiekty.push(o);
      oddane.push(Z.BUDYNKI[o.typ].nazwa);
    }
    synchronizuj(stan, od); synchronizuj(stan, dla);
    return oddane;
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
    const H = Z.haki.propozycja[typ], bH = H && H.blad(stan, n, cel, dane);   // propozycje z walki o wpływy (js/wplywy-*.js)
    if (bH) return { ok: false, blad: bH };
    if (typ === 'sojusz' && (Z.wSojuszu(stan, n, cel) || Z.wWojnie(stan, n, cel))) return { ok: false, blad: 'Sojusz niemożliwy.' };
    if (typ === 'sojusz' || dane.sojusz) {
      const b = zakazSojuszu(stan, n, cel);
      if (b) return { ok: false, blad: b };
    }
    if (typ === 'pokoj' && !Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Nie ma wojny.' };
    if (typ === 'pokoj' && dane.satelita && Z.nietykalny(stan, dane.satelita)) return { ok: false, blad: `${stan.narody[dane.satelita].nazwa} ma ${Z.ZASADY.atom.glowica.nietykalny} głowic jądrowych – nie zostanie państwem satelickim.` };
    if (typ === 'pakt' && Z.pakt(stan, n, cel)) return { ok: false, blad: `Pakt o nieagresji już obowiązuje (jeszcze ${Z.pakt(stan, n, cel).do - stan.runda} tur).` };
    if (typ === 'pakt' && Z.wSojuszu(stan, n, cel)) return { ok: false, blad: 'Sojusznikom i państwom zależnym pakt nie jest potrzebny.' };
    if (typ === 'wspolny' || typ === 'sankcjeWsp') {   // prośby sojusznika: raz na kilka tur od tego samego państwa
      if (!Z.wSojuszu(stan, n, cel)) return { ok: false, blad: `${C.nazwa} nie jest twoim sojusznikiem.` };
      const ost = (stan.prosby || {})[n + '>' + cel], co = Z.ZASADY.prosbaSoj.co;
      if (ost !== undefined && stan.runda - ost < co) return { ok: false, blad: `Prosiłeś to państwo niedawno – następna prośba za ${co - (stan.runda - ost)} tur.` };
    }
    if (typ === 'sankcjeWsp') {
      const D = stan.narody[dane.cel];
      if (!D || !D.zyje || dane.cel === cel || dane.cel === n) return { ok: false, blad: 'Nieprawidłowy cel sankcji.' };
      if (!Z.mocarstwo(stan, cel)) return { ok: false, blad: `${C.nazwa} nie jest mocarstwem – nie nakłada sankcji.` };
      if (Z.sankcjeOd(stan, cel).some(x => x.cel === dane.cel)) return { ok: false, blad: `${C.nazwa} już nałożyło sankcje na: ${D.nazwa}.` };
      if (Z.wSojuszu(stan, cel, dane.cel) || Z.zalezne(stan, cel, dane.cel)) return { ok: false, blad: `${D.nazwa} to sojusznik albo państwo zależne od: ${C.nazwa}.` };
    }
    if (typ === 'wspolny' && Z.pakt(stan, cel, dane.cel)) return { ok: false, blad: `${C.nazwa} ma pakt o nieagresji z: ${stan.narody[dane.cel].nazwa}.` };
    if (typ !== 'pokoj' && typ !== 'sojusz' && typ !== 'szantaz' && typ !== 'konf' && !(Z.PROP_WOJENNE || []).includes(typ) && Z.wWojnie(stan, n, cel)) return { ok: false, blad: 'Trwa wojna – najpierw pokój.' };
    const p = Object.assign({ id: stan.nastepneId++, od: n, do: cel, r: stan.runda }, dane);
    if (typ === 'umowa') { p.typ = 'oferta'; p.daje = []; p.chce = []; p.umowa = true; p.prosta = true; }
    if (p.typ === 'oferta') { const b = Z.sprawdzOferte(stan, p); if (b) return { ok: false, blad: b }; }
    if (stan.propozycje.some(x => x.od === n && x.do === cel && x.typ === p.typ)) return { ok: false, blad: 'Poprzednia propozycja czeka jeszcze na odpowiedź.' };
    if (typ === 'wspolny' || typ === 'sankcjeWsp') { stan.prosby = stan.prosby || {}; stan.prosby[n + '>' + cel] = stan.runda; }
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

  // Trwające negocjacje państwa n z państwem cel: { r, ile (odrzuconych ofert), targi (prób targowania), rabat, ost (ostatnia oferta) } albo null
  Z.nego = function (stan, n, cel) { const g = (stan.narody[n].nego || {})[cel]; return g && stan.runda - g.r < Z.ZASADY.targi.pamiec ? g : null; };
  // mnożnik żądań drugiej strony: rabat z targowania i podwyżka za kolejne odrzucone oferty
  Z.mnoznikNego = function (stan, n, cel) { const g = Z.nego(stan, n, cel), T = Z.ZASADY.targi; return g ? (1 - g.rabat) * (1 + T.drozej * Math.max(0, g.ile - T.gratis)) : 1; };
  Z.szansaTargu = (stan, n, cel) => ogr(Z.ZASADY.targi.szansa + 0.03 * (poziomy(stan.narody[n]).dyplomacja - poziomy(stan.narody[cel]).dyplomacja) + 0.002 * (Z.relacja(stan, n, cel) + Z.premiaPlacowki(stan, n, cel)), 0.15, 0.85);

  function rozstrzygnij(stan, p, zgoda) {
    const A = stan.narody[p.od], B = stan.narody[p.do];
    if (!A.zyje || !B.zyje) return null;
    if (p.typ === 'ultimatum') {
      const K = Z.KONCESJE[p.rodzaj], R = Z.ZASADY.koncesje;
      if (Z.wWojnie(stan, p.od, p.do)) return null;
      if (zgoda) { nadajKoncesje(stan, p.od, p.do, p.rodzaj, p); zdarzenie(stan, 'ultimatum', p.od, p.do); return null; }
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
      const Ho = Z.haki.propozycja[p.typ];
      if (Ho && Ho.odmowa) { Ho.odmowa(stan, p); return null; }
      if (p.typ === 'wspolny' || p.typ === 'sankcjeWsp') Z.zmienRelacje(stan, p.od, p.do, -(p.typ === 'wspolny' ? Z.ZASADY.prosbaSoj.wojna : Z.ZASADY.prosbaSoj.odmowa));
      else if (p.typ === 'pokoj') Z.zmienRelacje(stan, p.od, p.do, -3);
      else {   // zwykłe propozycje: pierwsze odmowy nic nie kosztują (ZASADY.targi), potem relacje spadają, a żądania rosną
        const T = Z.ZASADY.targi, g = Z.nego(stan, p.od, p.do) || { ile: 0, targi: 0, rabat: 0 };
        g.r = stan.runda; g.ile++;
        if (p.typ === 'oferta') g.ost = { daje: p.daje, chce: p.chce, umowa: !!p.umowa, sojusz: !!p.sojusz };
        A.nego = A.nego || {}; A.nego[p.do] = g;
        if (g.ile > T.gratis) Z.zmienRelacje(stan, p.od, p.do, -T.relacje);
      }
      if (!cicho) wpis(stan, `${B.nazwa} odrzuca propozycję ${co} od: ${A.nazwa}.`, 'dyplomacja', [p.od, p.do]);
      return null;
    }
    const H = Z.haki.propozycja[p.typ];
    if (H) { const b = H.blad(stan, p.od, p.do, p); if (b) return { blad: b }; H.przyjmij(stan, p); return null; }
    if (p.typ === 'sankcjeWsp') {
      const w = AKCJE.sankcje(stan, p.do, { cel: p.cel }, B);
      if (!w.ok) return { blad: w.blad };
    } else if (p.typ === 'wspolny') {
      const Rw = Z.ZASADY.wspolny, cel = p.cel, C = stan.narody[cel];
      if (!C || !C.zyje || !Z.wWojnie(stan, p.od, cel) || !Z.wSojuszu(stan, p.od, p.do) || Z.wSojuszu(stan, p.do, cel)) return { blad: 'Wspólny atak nie jest już możliwy.' };
      if (!Z.wWojnie(stan, p.do, cel) && !Z.moznaDolaczyc(stan, p.do, cel)) return { blad: 'Wspólny atak nie jest już możliwy.' };
      if (!Z.wWojnie(stan, p.do, cel)) wypowiedzWojne(stan, p.do, cel);
      // sojusznik od razu wysyła część piechoty i sprzętu lądowego – dociera po kilku turach
      const dal = {}, ile = Math.round(Math.min(Rw.czesc * (Z.zolnierze(B) / Z.DZIALY.wojsko.jedn.krok), poziomy(B).wojsko - minPoziom('wojsko')) * 1000) / 1000;
      if (ile > 0) { dal.wojsko = ile; dodajUlamek(B, 'wojsko', -ile); }
      for (const [typ, q] of Object.entries(B.sprzet || {})) { const S = Z.SPRZET[typ], x = Math.floor(q * Rw.czesc); if (S && S.kat === 'wojsko' && !S.piechota && x > 0) { dal.sprzet = dal.sprzet || {}; dal.sprzet[typ] = x; dodajSprzet(B, typ, -x); } }
      const za = Z.sasiedniNarody(stan, p.do).includes(cel) ? Rw.tury : Rw.daleko;
      stan.kontyngenty.push({ od: p.do, dla: p.od, cel, wspolny: true, za, do: Infinity, dal, wzial: {} });
      stan.wspolne = (stan.wspolne || []).concat({ a: p.od, b: p.do, cel, od: stan.runda });
      Z.zmienRelacje(stan, p.od, p.do, 5);
      wpis(stan, `⚔ Wspólny atak: ${B.nazwa} uderza razem z: ${A.nazwa} na: ${C.nazwa} – wysyła ${Z.opisKontyngentu(dal, stan) || 'symboliczne siły'} (dotrą za ${za} tury).`, 'wazne', [p.od, p.do, cel]);
    } else if (p.typ === 'pakt') {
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
        // wspólny atak: satelita jest wspólny – drugi patron (jego wojna z satelitą się kończy)
        const partner = Z.partnerAtaku(stan, pat, p.satelita);
        if (partner && partner !== pat && !Z.wSojuszu(stan, partner, p.satelita) && !stan.satelity.some(x => (x.s === p.satelita && x.p === partner) || (x.s === partner && x.p === p.satelita))) {
          stan.wojny = stan.wojny.filter(w => !((w.a === partner && w.b === p.satelita) || (w.a === p.satelita && w.b === partner)));
          stan.satelity.push({ s: p.satelita, p: partner, od: stan.runda });
          wpis(stan, `⛓ ${stan.narody[p.satelita].nazwa} zostaje wspólnym satelitą: ${stan.narody[pat].nazwa} i ${stan.narody[partner].nazwa}.`, 'wazne', [pat, partner, p.satelita]);
        }
        wpis(stan, `🕊 Pokój: ${A.nazwa} i ${B.nazwa} – ${stan.narody[p.satelita].nazwa} zostaje państwem satelickim (patron: ${stan.narody[pat].nazwa}); granice zostają jak na froncie.`, 'wazne', [p.od, p.do]);
        if (stan.narody[pat].gracz === 'czlowiek' && Z.poKapitulacji) Z.poKapitulacji(stan, pat, p.satelita);   // zwycięzca może też wcielić ten kraj
      } else wpis(stan, `🕊 Pokój: ${A.nazwa} i ${B.nazwa} (granice zostają jak na froncie).`, 'wazne', [p.od, p.do]);
    } else if (p.typ === 'oferta') {
      const b = Z.wWojnie(stan, p.od, p.do) ? 'Trwa wojna.' : (p.sojusz && zakazSojuszu(stan, p.od, p.do)) || Z.sprawdzOferte(stan, p);
      if (b) { wpis(stan, `Układ ${A.nazwa} – ${B.nazwa} nie doszedł do skutku (${b})`, 'dyplomacja', [p.od, p.do]); return { blad: b }; }
      przekaz(stan, p.od, p.do, p.daje);
      przekaz(stan, p.do, p.od, p.chce);
      if (p.umowa) stan.umowy.push({ a: p.od, b: p.do, od: stan.runda });
      if (p.sojusz && !Z.wSojuszu(stan, p.od, p.do)) { stan.sojusze.push({ nazwa: `${A.nazwa} – ${B.nazwa}`, czlonkowie: [p.od, p.do], od: stan.runda }); Z.zmienRelacje(stan, p.od, p.do, 30); }
      if (A.nego) delete A.nego[p.do];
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
  function ustanowSatelite(stan, s, pat, dobrowolnie) {   // dobrowolnie = przez wpływy, bez wojny: relacje zostają dobre
    const R = Z.ZASADY, S = stan.narody[s];
    stan.satelity = stan.satelity.filter(x => x.s !== s && !(x.s === pat && x.p === s));
    stan.satelity.push({ s, p: pat, od: stan.runda });
    for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== s);   // satelita wychodzi z sojuszy
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
    // koniec wojen satelity z patronem oraz z jego sojusznikami i satelitami
    stan.wojny = stan.wojny.filter(w => { const x = w.a === s ? w.b : w.b === s ? w.a : null; return !(x && (x === pat || Z.wSojuszu(stan, pat, x))); });
    stan.propozycje = stan.propozycje.filter(p => !((p.od === s || p.do === s) && (p.typ === 'sojusz' || p.sojusz)));
    stan.relacje[klucz(s, pat)] = dobrowolnie ? Math.max(R.satelita.relacje, Z.relacja(stan, s, pat)) : R.satelita.relacje;
    for (let i = 0; i < R.satelita.wplywy; i++) zasiej(stan, s, 'siatka', pat);   // agenci patrona w budynkach satelity
    synchronizuj(stan, s);
    stan.narody[pat].licz.satelity = (stan.narody[pat].licz.satelity || 0) + 1;
    przejecie(stan, pat, s);
    hak('satelita', stan, s, pat, dobrowolnie);
    przeliczFronty(stan);   // wojny satelity z obozem patrona się skończyły: zajęte budynki wracają od razu
  }
  // Przejęcie państwa (zrobienie z niego satelity albo podbicie całego) – do zadań „przejęcia”; każde państwo liczy się raz
  function przejecie(stan, kto, kogo) {
    const K = stan.narody[kto];
    if (!K || kto === kogo) return;
    K.przejete = K.przejete || [];
    if (!K.przejete.includes(kogo)) { K.przejete.push(kogo); K.licz.przejete = K.przejete.length; }
  }
  // Skutki koncesji wymuszonej groźbą: n = kto zyskuje, cel = kto ustąpił
  function nadajKoncesje(stan, n, cel, rodzaj, p) {
    const R = Z.ZASADY.koncesje, N = stan.narody[n], C = stan.narody[cel], K = Z.KONCESJE[rodzaj];
    let skutek;
    stan.koncesje = stan.koncesje.filter(x => !(x.od === cel && x.dla === n && x.typ === rodzaj));
    const kon = { od: cel, dla: n, typ: rodzaj, do: stan.runda + R.tury };
    stan.koncesje.push(kon);
    if (rodzaj === 'gospodarcza') {
      // surowiec wskazany w ultimatum; bez wskazania – ten, którego cel wydobywa najwięcej (wartościowo), a gdy nic nie wydobywa – najcenniejszy zapas
      const wyd = Z.wydobycie(stan, cel), wart = q => (wyd[q] || 0) * Z.SUROWCE[q].cena;
      kon.s = p && Z.SUROWCE[p.s] ? p.s : Object.keys(Z.SUROWCE).sort((a, b) => wart(b) - wart(a) || C.sur[b] * Z.SUROWCE[b].cena - C.sur[a] * Z.SUROWCE[a].cena)[0];
      skutek = `${Math.round(R.podatki * 100)}% podatków i ${Math.round(R.wydobycie * 100)}% wydobycia (${Z.SUROWCE[kon.s].nazwa}) przez ${R.tury} tur`;
    } else if (rodzaj === 'gwarancja') {
      const Rn = Z.ZASADY.niezaleznosc, oddane = oddajBudynki(stan, cel, n, Rn.gwarancja);
      kon.do = stan.runda + Rn.tury;
      stan.pakty = (stan.pakty || []).filter(x => !((x.a === n && x.b === cel) || (x.a === cel && x.b === n)));
      stan.pakty.push({ a: n, b: cel, od: stan.runda, do: stan.runda + Rn.tury, gwarancja: true });
      skutek = `oddaje na stałe ${oddane.length} budynków, a w zamian przez ${Rn.tury} tur nie zostanie zaatakowany`;
    } else if (rodzaj === 'embargo') {
      kon.na = p && p.na;
      if (kon.na && stan.narody[kon.na]) nalozEmbargo(stan, cel, kon.na, n);
      skutek = `embargo na: ${kon.na && stan.narody[kon.na] ? stan.narody[kon.na].nazwa : '?'} przez ${Z.ZASADY.embargo.tury} tur`;
    } else if (rodzaj === 'polityczna') {
      // dawni sojusznicy celu mają żal do żądającego
      const dawni = new Set(stan.sojusze.filter(g => g.czlonkowie.includes(cel)).flatMap(g => g.czlonkowie).filter(x => x !== cel && x !== n));
      for (const x of dawni) Z.urazPodboju(stan, n, x, R.sojusznicy);
      for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== cel);
      stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
      stan.propozycje = stan.propozycje.filter(p => !((p.od === cel || p.do === cel) && (p.typ === 'sojusz' || p.sojusz)));
      for (let i = 0; i < R.wplywy; i++) zasiej(stan, cel, 'siatka', n);
      synchronizuj(stan, cel);
      dodajUlamek(N, 'dyplomacja', R.dyplomacja);
      skutek = `zrywa sojusze i przez ${R.tury} tur nie zawrze nowych, w jego budynkach pojawiają się twoje siatki agentów`;
    } else {
      // wojskowa: demobilizacja części piechoty (nie poniżej minimum), część każdego typu sprzętu przechodzi do żądającego na stałe
      const ile = Math.min(R.piechota * Z.zolnierze(C), Math.max(0, Z.zolnierze(C) - Z.wartoscDzialu('wojsko', Z.ZASADY.minWojsko)));
      if (ile > 0) dodajUlamek(C, 'wojsko', -ile / Z.DZIALY.wojsko.jedn.krok);
      const wziete = [];
      for (const [typ, q] of Object.entries(C.sprzet || {})) { const x = Math.floor(q * R.sprzet); if (x > 0) { dodajSprzet(C, typ, -x); dodajSprzet(N, typ, x); wziete.push(`${x}× ${Z.nazwaSprzetu(stan, typ)}`); } }
      skutek = `demobilizuje ${Math.round(ile)} tys. żołnierzy, oddaje sprzęt (${wziete.join(', ') || 'nic'}) i na ${R.tury} tur bazy`;
    }
    // przyjęte ultimatum: świat (poza sojusznikami żądającego) patrzy na to źle
    for (const x of Object.keys(stan.narody)) if (x !== n && x !== cel && stan.narody[x].zyje && !Z.wSojuszu(stan, n, x)) Z.zmienRelacje(stan, n, x, -R.przyjete);
    N.licz.koncesje = (N.licz.koncesje || 0) + 1;
    hak('koncesja', stan, n, cel, rodzaj);
    if (wazne(stan, n, cel)) wpis(stan, `📜 ${C.nazwa} ustępuje przed groźbą – ${K.nazwa.toLowerCase()} dla: ${N.nazwa} (${skutek}).`, 'wazne', [n, cel]);
  }
  // Finansowanie opozycji – rozliczane na początku tury państwa, które płaci
  function finansujOpozycje(stan, n) {
    const R = Z.ZASADY.opozycja, N = stan.narody[n];
    for (const o of stan.opozycja.filter(x => x.od === n)) {
      const C = stan.narody[o.cel], usun = () => { stan.opozycja = stan.opozycja.filter(x => x !== o); };
      if (!C.zyje) { usun(); continue; }
      if (o.r === stan.runda) continue;   // pierwsza rata zapłacona przy rozpoczęciu
      const koszt = Z.kosztOpozycji(stan, n, o.cel);
      if (N.skarb < koszt) { usun(); N.raport.push(`⚠ Zabrakło pieniędzy na opozycję w państwie ${C.nazwa} – finansowanie przerwane.`); continue; }
      N.skarb = zaokr(N.skarb - koszt);
      const spadek = zaokr(R.efekt * Z.skutecznoscOpozycji(stan, n, o.cel), 1000);
      dodajUlamek(C, 'stabilnosc', -spadek);
      if (los(stan) < Z.wykrycieOpozycji(stan, n, o.cel)) {
        usun();
        Z.zmienRelacje(stan, n, o.cel, -R.relacje);
        if (Z.poWykryciu) Z.poWykryciu(stan, n, o.cel);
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
    for (let i = 0; i < 2; i++) zasiej(stan, cel, 'siatka', sponsor);
    synchronizuj(stan, cel);
    S.licz.ops++; S.licz.przewroty = (S.licz.przewroty || 0) + 1;
    wpis(stan, `🔥 Przewrót: ${C.nazwa} – władzę przejmuje opozycja opłacana przez: ${S.nazwa}. Nowy rząd zrywa sojusze i wiąże się ze sponsorem (relacje +${R.poPrzewrocie}).`, 'wazne', [cel, sponsor]);
    przeliczFronty(stan);   // koniec wojny ze sponsorem: zajęte budynki wracają od razu
    hak('przewrot', stan, cel, sponsor);
  }

  // Złamanie paktu o nieagresji: wypowiedzenie wojny mimo paktu kosztuje poparcie w kraju i zaufanie innych mocarstw
  function zlamPakt(stan, n, cel) {
    const R = Z.ZASADY.pakt, N = stan.narody[n];
    stan.pakty = stan.pakty.filter(x => !((x.a === n && x.b === cel) || (x.a === cel && x.b === n)));
    N.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, N.d.stabilnosc - R.stabilnosc);
    for (const x of Z.scen(stan).grywalne || []) if (x !== n && x !== cel && stan.narody[x].zyje) Z.urazPodboju(stan, n, x, R.opinia, cel);
    wpis(stan, `💥 ${N.nazwa} łamie pakt o nieagresji z: ${stan.narody[cel].nazwa}! Poparcie w kraju −${R.stabilnosc * 5}%, mocarstwa tracą zaufanie (relacje −${R.opinia}).`, 'wazne', [n, cel]);
  }
  function wypowiedzWojne(stan, a, b) {
    const A = stan.narody[a], B = stan.narody[b];
    if (Z.zalezne(stan, a, b)) {
      const bunt = Z.jestPatronem(stan, b, a);
      stan.satelity = stan.satelity.filter(x => !((x.s === a && x.p === b) || (x.s === b && x.p === a)));
      wpis(stan, bunt ? `✊ ${A.nazwa} wypowiada posłuszeństwo – wojna o niepodległość przeciw: ${B.nazwa}!` : `${A.nazwa} zrywa układ ze swoim państwem satelickim: ${B.nazwa}.`, 'wazne', [a, b]);
    } else if (Z.wSojuszu(stan, a, b)) {
      opuscSojusze(stan, a, b);
      wpis(stan, `${A.nazwa} łamie sojusz z: ${B.nazwa}!`, 'wazne', [a, b]);
    }
    const zacznij = (x, y, dolaczyl) => {
      stan.wojny.push(Object.assign({ a: x, b: y, od: stan.runda, postep: 0 }, dolaczyl ? { dolaczyl: true } : {}));
      stan.relacje[klucz(x, y)] = -100;
      usunUmowe(stan, x, y);
      stan.przywileje = stan.przywileje.filter(p => !((p.od === x && p.dla === y) || (p.od === y && p.dla === x)));
      stan.propozycje = stan.propozycje.filter(p => !((p.od === x && p.do === y) || (p.od === y && p.do === x)));
      zamknijPlacowki(stan, x, y, 'wybuchła wojna');
    };
    hak('wojna', stan, a, b);
    zacznij(a, b);
    wpis(stan, `⚔ ${A.nazwa} wypowiada wojnę: ${B.nazwa}.`, 'wazne', [a, b]);
    if (!(A.casus && A.casus[b] >= stan.runda)) A.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, A.d.stabilnosc - 1);   // odrzucone ultimatum = powód do wojny, poparcie nie spada
    // sojusznicy obrońcy (z traktatu – nie patron ani satelity) graniczący z agresorem przystępują do wojny;
    // pozostali pomagają bez wojny (Z.pomocnicy: część siły na froncie, kontyngent na prośbę)
    for (const s of Z.sojusznicyTraktatowi(stan, b)) {
      if (s === a || Z.wWojnie(stan, s, a) || Z.wSojuszu(stan, s, a) || Z.zalezne(stan, s, a) || !Z.styk(stan, s, a) || !Z.moznaDolaczyc(stan, s, a) || Z.ochronaStartu(stan, s) || (stan.misja && Z.pakt(stan, s, a))) continue;
      zacznij(s, a, true);
      wpis(stan, `${stan.narody[s].nazwa} graniczy z agresorem, dotrzymuje sojuszu i wypowiada wojnę: ${A.nazwa}.`, 'wazne', [s, a]);
    }
    const pom = Z.pomocnicy(stan, b, a);
    if (pom.length) wpis(stan, `🤝 Pomoc dla: ${B.nazwa} bez wypowiadania wojny – ${pom.map(x => stan.narody[x].nazwa).join(', ')}.`, 'dyplomacja', [b].concat(pom));
    for (const x in stan.narody) if (x !== a && x !== b && stan.narody[x].zyje && Z.relacja(stan, x, b) > 20) Z.urazPodboju(stan, a, x, Z.mocarstwo(stan, b) ? 10 : 5, b);
  }

  // ---- Wojny: co rundę przesuwa się front, przy 100 punktach pada terytorium -----
  // działanie wojenne przesuwa front; k = kierunek 0–2 (bez niego cały front) – js/wojna.js
  function przesun(stan, w, n, ruch, k) { w.postep = zaokr(w.postep + (w.a === n ? ruch : -ruch)); if (Z.poAtaku) Z.poAtaku(stan, w, n, ruch, k); }
  function rozstrzygnijWojny(stan) {
    const W = Z.ZASADY.wojna;
    for (const w of stan.wojny.slice()) {
      if (!stan.wojny.includes(w)) continue;
      const P = Z.ZASADY.pozycyjna;
      const ruchy = ruchyFrontu(stan, w, 1 - W.los + 2 * W.los * los(stan), 1 - W.los + 2 * W.los * los(stan));
      if (Z.przesunFront) Z.przesunFront(stan, w, ruchy); else w.postep = zaokr(w.postep + (ruchy[0] || 0));
      // postawy: natarcie kosztuje żołnierzy
      for (const k of ['a', 'b']) if ((w['p' + k] || 'rownowaga') === 'natarcie') { polegli(stan.narody[w[k]], P.straty); stracSprzet(stan, w[k], 'wojsko', P.zuzycie); }
      // front stał przez miasta (w.mst), a wszystkie już padły: ziemia pada bez czekania na kolejny ruch frontu
      const wolna = (x, y) => w.mst && !Z.miastaNaFroncie(stan, x, y).length;
      if (w.postep >= 100 || (w.postep >= 99 && wolna(w.a, w.b))) zdobycz(stan, w, w.a, w.b);
      else if (w.postep <= -100 || (w.postep <= -99 && wolna(w.b, w.a))) zdobycz(stan, w, w.b, w.a);
      // zmęczenie wojną
      if (stan.wojny.includes(w) && (stan.runda - w.od) % W.zmeczenie === W.zmeczenie - 1) {
        for (const x of [w.a, w.b]) stan.narody[x].d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, stan.narody[x].d.stabilnosc - 1);
      }
    }
  }
  // miasta, które trzymają jeszcze sporną ziemię (front stoi przez nie na 99)
  Z.miastaNaFroncie = function (stan, n, cel) {
    const c = Z.celFrontu(stan, n, cel);
    return c ? (stan.miasta || []).filter(m => m.t === c.cel && m.kto === cel && !(m.za > 0)) : [];
  };
  // po działaniu wojennym państwa n: przy +100 pada ziemia; gdy przed działaniem front stał już na 99 przez miasta,
  // udana operacja zajmuje jedno z nich (najsłabiej bronione), a po ostatnim ziemia pada od razu. Zwraca dopisek do wyniku.
  function poOperacji(stan, w, n, przed) {
    const zw = w.postep >= 100 ? w.a : w.postep <= -100 ? w.b : null;
    if (!zw) return '';
    const prz = zw === w.a ? w.b : w.a, P = stan.narody[prz], lista = zw === n && przed >= 99 && !Z.nietykalny(stan, prz) ? Z.miastaNaFroncie(stan, zw, prz) : [];
    let tekst = '';
    if (lista.length) {
      const waga = m => m.lud * Z.obronaMiasta(stan, m), m = lista.sort((a, b) => waga(a) - waga(b) || (a.id < b.id ? -1 : 1))[0];
      w.postep = zw === w.a ? 99 : -99; delete w.o;
      kapitulacja(stan, m, zw, 'natarcie');
      tekst = ` 🏙️ Zdobyte miasto: ${m.n}${lista.length > 1 ? ` (zostało: ${lista.length - 1})` : ''}.`;
    }
    zdobycz(stan, w, zw, prz);
    if (zw === n && !stan.wojny.includes(w) && P.zyje) tekst += ` 🏳 ${P.nazwa} kapituluje – wojna wygrana!`;
    return tekst;
  }
  function zdobycz(stan, w, zw, prz) {
    const ZW = stan.narody[zw], P = stan.narody[prz];
    // terytorium pada dopiero wtedy, gdy padną wszystkie jego miasta: do tego czasu front stoi tuż przed końcem, a miasta są okrążone
    const c0 = Z.celFrontu(stan, zw, prz);
    if (c0 && (stan.miasta || []).some(m => m.t === c0.cel && m.kto === prz && !(m.za > 0))) { w.postep = zw === w.a ? 99 : -99; w.mst = 1; delete w.o; przeliczFronty(stan); return; }
    delete w.mst;
    // głowice jądrowe (ZASADY.atom.glowica.nietykalny): ziemia nie przechodzi do zwycięzcy i nie ma kapitulacji – front stoi
    if (Z.nietykalny(stan, prz)) { w.postep = zw === w.a ? 99 : -99; delete w.o; return; }
    w.postep = 0; delete w.o;   // nowa linia frontu
    // terytorium przegranego przy granicy zwycięzcy: najpierw lądem, stolica na końcu (to samo, które było okupowane w miarę postępów frontu)
    const c = Z.celFrontu(stan, zw, prz), najl = c ? c.cel : null;
    if (!najl && Z.stracBaze && Z.stracBaze(stan, w, zw, prz)) return;   // walczyła tylko obca baza: przepada baza, nie państwo
    // bez wspólnej granicy albo gdy człowiekowi zostało do zdobycia ostatnie terytorium wroga: kapitulacja, a zwycięzca wybiera, co dalej
    if (!najl || (ZW.gracz === 'czlowiek' && Z.mocarstwo(stan, zw) && stan.t[najl].r !== zw && Z.terytoriaNarodu(stan, prz).length === 1)) {
      const kw = zaokr(P.skarb * Z.ZASADY.wojna.kontrybucja);
      P.skarb = zaokr(P.skarb - kw); ZW.skarb = zaokr(ZW.skarb + kw);
      P.d.stabilnosc = Math.max(Z.ZASADY.minStabilnosc, P.d.stabilnosc - 1);
      // Wygrana na froncie kończy wojnę: pokonany kapituluje, płaci kontrybucję i zostaje państwem satelickim zwycięzcy,
      // chyba że zwycięzca woli wcielić go do swojego państwa (Z.poKapitulacji, js/satelity.js).
      stan.wojny = stan.wojny.filter(x => x !== w);
      ustanowSatelite(stan, prz, zw);
      wpis(stan, `🏳 ${P.nazwa} kapituluje – wojnę wygrywa: ${ZW.nazwa}. Kontrybucja ${Z.kasa(kw)}; ${P.nazwa} zostaje państwem satelickim (patron: ${ZW.nazwa}).`, 'wazne', [zw, prz]);
      if (Z.poKapitulacji) Z.poKapitulacji(stan, zw, prz);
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
    przypiszMiasta(stan, t);
    stan.narody[nowy].licz.zdobyte++;
    stan.inwestycje = stan.inwestycje.filter(i => i.t !== t);   // firmy zagraniczne na zdobytej ziemi przepadają
    przejmijKopalnieZag(stan, t, nowy);
    stracBudynki(stan, stary, t, nowy);
    budynkiDoMiast(stan, t);
    hak('ziemia', stan, t, stary, nowy);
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
    // kopalnie za granicą przepadają, gdy wybuchła wojna z krajem, w którym stoją
    for (const k of (stan.kopZag || []).slice()) if (k.od !== k.w && (!stan.narody[k.od].zyje || !stan.narody[k.w].zyje || Z.wWojnie(stan, k.od, k.w))) {
      stan.kopZag.splice(stan.kopZag.indexOf(k), 1);
      wpis(stan, `⛏️ ${stan.narody[k.od].nazwa} traci kopalnię w państwie: ${stan.narody[k.w].nazwa} (${Z.SUROWCE[k.s].nazwa.toLowerCase()}) – wybuchła wojna.`, 'wazne', [k.od, k.w]);
    }
    for (const i of stan.inwestycje.slice()) {
      if (!stan.narody[i.od].zyje || !stan.narody[i.w].zyje) { stan.inwestycje.splice(stan.inwestycje.indexOf(i), 1); continue; }
      if (!Z.wWojnie(stan, i.od, i.w) && (Z.relacja(stan, i.od, i.w) > R.nacjonalizacja || Z.kupiony(stan, i.od, i.w))) continue;
      stan.inwestycje.splice(stan.inwestycje.indexOf(i), 1);
      const G = stan.narody[i.w];
      if (stan.t[i.t] && stan.t[i.t].w === i.w && !(i.za > 0)) { G.bud.firma++; G.obiekty.push({ typ: 'firma', s: null, t: i.t, p: i.p, poz: Math.max(2, i.poz || 1) }); }
      wpis(stan, `🏭 ${G.nazwa} nacjonalizuje firmę zagraniczną – traci ją: ${stan.narody[i.od].nazwa}.`, 'wazne', [i.od, i.w]);
    }
  }
  function upadek(stan, n, zwyciezca) {
    const N = stan.narody[n];
    N.zyje = false;
    hak('upadek', stan, n, zwyciezca);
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
    if (stan.kopZag) stan.kopZag = stan.kopZag.filter(k => k.od !== n && k.w !== n);
    stan.obietnice = (stan.obietnice || []).filter(o => o.od !== n && o.dla !== n);
    stan.satelity = stan.satelity.filter(x => x.s !== n && x.p !== n);
    stan.koncesje = stan.koncesje.filter(x => x.od !== n && x.dla !== n);
    stan.opozycja = stan.opozycja.filter(o => o.od !== n && o.cel !== n);
    for (const g of stan.sojusze) g.czlonkowie = g.czlonkowie.filter(c => c !== n);
    stan.sojusze = stan.sojusze.filter(g => g.czlonkowie.length > 1);
    stan.umocnienia = (stan.umocnienia || []).filter(u => u.kto !== n);
    zamknijPlacowki(stan, n, null, 'państwo upadło');
    if (zwyciezca) przejecie(stan, zwyciezca, n);
    // zamówienia w fabrykach upadłego państwa przepadają – kupcy dostają zwrot za niewyprodukowane sztuki
    for (const z of N.produkcja || []) if (z.dla !== n && stan.narody[z.dla] && stan.narody[z.dla].zyje) {
      const K = stan.narody[z.dla], zwrot = zaokr(z.zostalo * Z.SPRZET[z.typ].cena);
      K.skarb = zaokr(K.skarb + zwrot);
      wpis(stan, `🏭 ${N.nazwa} upada – niezrealizowane zamówienie (${z.zostalo}× ${Z.nazwaSprzetu(stan, z.typ)}) przepada, zwrot ${Z.kasa(zwrot)}.`, 'info', [z.dla], z.dla);
    }
    N.produkcja = [];
    wpis(stan, `${N.nazwa} przestaje istnieć – całe terytorium zajęte${zwyciezca ? ' przez: ' + stan.narody[zwyciezca].nazwa : ''}.`, 'wazne', [n]);
    const i = stan.kolejnosc.indexOf(n);
    if (i >= 0) { stan.kolejnosc.splice(i, 1); if (i < stan.kolej) stan.kolej--; }
  }

  // ---- Zadania ---------------------------------------------------------------------
  // Każde mocarstwo dostaje na początku dwa zadania główne i kilka małych. Wykonane zadanie = nagroda do wyboru, 1 z 3
  // (hak „zadanie”, js/zwyciestwo.js); punkty (pkt) to tylko waga zadania. Małe zadanie można wymienić za pieniądze – każda wymiana jest droższa.
  // Opis zadania: nowe(stan, n, N) losuje parametry (albo null, gdy zadanie nie pasuje do państwa),
  // czesci(stan, n, N, z) zwraca warunki: { opis, jest, cel } – zadanie jest wykonane, gdy każde jest ≥ cel.
  const czDzial = (N, k, cel) => ({ opis: `${Z.DZIALY[k].nazwa}: ${Z.fmtDzial(k, cel)}`, jest: N.d[k], cel, p: (N.d[k] + ((N.ul || {})[k] || 0)) / cel });
  // siła rodzaju wojsk ze sprzętu (w punktach siły, bez mnożników)
  const czSila = (N, k, cel) => { const pkt = Math.round(mocKat(N, k) / Z.ZASADY.zbrojenia.norma * 100); return { opis: `${Z.RODZAJE_WOJSK[k].nazwa}: siła ${cel} pkt`, jest: pkt, cel }; };
  const czZero = (N, k) => ({ opis: `${Z.DZIALY[k].nazwa}: 0%`, jest: -N.d[k], cel: 0, p: 1 - N.d[k] / 5 });
  const czPkb = (stan, n, cel) => { const p = Z.pkbBudynkow(stan, n); return { opis: `PKB: ${cel} mld $`, jest: Math.floor(p + 1e-9), cel, p: p / cel }; };
  // przyrost licznika od chwili wylosowania zadania (z.start = stan licznika wtedy)
  const czPrzyrost = (N, k, z, cel, opis) => ({ opis: `${opis}: ${cel}`, jest: (N.licz[k] || 0) - (z[k] || 0), cel });
  const ambasady = (stan, n) => Z.placowkiNarodu(stan, n).filter(p => p.rodzaj === 'ambasada').length;
  const doDziesiatek = x => Math.ceil(x / 10) * 10;
  const morskie = N => N.licz.s_blokada + N.licz.s_konwoj + N.licz.s_blokadaSzlaku + N.licz.s_kaperstwo;
  const czLicz = (N, k, cel, opis) => ({ opis: `${opis}: ${cel}`, jest: N.licz[k] || 0, cel });
  // stan liczników w chwili wylosowania zadania (do zadań liczonych „od teraz”)
  const liczniki = (N, ...k) => Object.fromEntries(k.map(x => [x, N.licz[x] || 0]));
  Z.ZADANIA = {
    // Zadania główne (30 pkt): każde wymaga rozbudowy państwa ORAZ działań wojskowych.
    // „operacje bojowe” = udane: rajd, blokada morska, przechwycenie transportu, nalot z zaskoczenia, desant albo działanie wojenne
    duze: {
      gospodarka:  { pkt: 30, nazwa: 'Potęga gospodarcza', nowe: (stan, n, N) => liczniki(N, 'firmy'),
        czesci: (stan, n, N, z) => [czPkb(stan, n, 140), czPrzyrost(N, 'firmy', z, 10, 'Nowe firmy'), czLicz(N, 'bojowe', 6, 'Udane operacje bojowe')] },
      armia:       { pkt: 30, nazwa: 'Machina wojenna', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'wojsko', 8), czSila(N, 'lotnictwo', 90), czSila(N, 'flota', 90), czLicz(N, 'bojowe', 10, 'Udane operacje bojowe')] },
      wywiad:      { pkt: 30, nazwa: 'Imperium wywiadu', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'wywiadZ', 7), czDzial(N, 'wywiadW', 6), czLicz(N, 'ops', 7, 'Udane operacje tajne'), czLicz(N, 's_zwiad', 4, 'Udane zwiady lotnicze'), czLicz(N, 'bojowe', 4, 'Udane operacje bojowe')] },
      technologia: { pkt: 30, nazwa: 'Lider technologii', nowe: (stan, n, N) => liczniki(N, 'naukowcy'),
        czesci: (stan, n, N, z) => [czDzial(N, 'technologia', 8), { opis: 'Laboratoria: 2', jest: N.bud.laboratorium || 0, cel: 2 }, { opis: 'Elektrownia atomowa: 1', jest: N.bud.atomowa || 0, cel: 1 }, czPrzyrost(N, 'naukowcy', z, 5, 'Sprowadzeni naukowcy'), czLicz(N, 'bojowe', 6, 'Udane operacje bojowe')] },
      dyplomacja:  { pkt: 30, nazwa: 'Hegemon dyplomacji', nowe: () => ({}), czesci: (stan, n, N) => [czDzial(N, 'dyplomacja', 9), { opis: 'Umowy handlowe naraz: 5', jest: Z.umowyNarodu(stan, n).length, cel: 5 }, { opis: 'Ambasady: 5', jest: ambasady(stan, n), cel: 5 }, czLicz(N, 's_misja', 6, 'Misje stabilizacyjne'), czLicz(N, 'bojowe', 4, 'Udane operacje bojowe')] },
      lad:         { pkt: 30, nazwa: 'Państwo wzorowe', nowe: (stan, n, N) => ({ czystka: (N.licz.kadra || 0) + (N.licz.wydaleni || 0) }),
        czesci: (stan, n, N, z) => [czDzial(N, 'stabilnosc', 4), czDzial(N, 'wywiadW', 6), czZero(N, 'korupcja'), czZero(N, 'wplywy'), { opis: 'Zamknięte afery i wydalone siatki: 3', jest: (N.licz.kadra || 0) + (N.licz.wydaleni || 0) - z.czystka, cel: 3 }, czLicz(N, 's_misja', 4, 'Misje stabilizacyjne'), czLicz(N, 'bojowe', 5, 'Udane operacje bojowe')] },
      podboj:      { pkt: 30, nazwa: 'Zdobywca',
        nowe: (stan, n, N) => (Z.sasiedniNarody(stan, n).length ? { start: Z.terytoriaNarodu(stan, n).length } : null),
        czesci: (stan, n, N, z) => [{ opis: 'Zajęte obce terytoria: 4', jest: Z.terytoriaNarodu(stan, n).length - z.start, cel: 4 }, czLicz(N, 'bojowe', 6, 'Udane operacje bojowe')] },
      // przejęcie = państwo satelickie (pokój z zapisem o zależności) albo podbite w całości
      imperium:    { pkt: 30, nazwa: 'Imperium', nowe: (stan, n, N) => liczniki(N, 'przejete'),
        czesci: (stan, n, N, z) => [czPrzyrost(N, 'przejete', z, 3, 'Przejęte państwa (satelity albo podbite)'), czLicz(N, 'bojowe', 8, 'Udane operacje bojowe')] }
    },
    // Małe zadania (8–14 pkt). woj: true = zadanie wojskowe – każde państwo dostaje co najmniej dwa takie.
    male: {
      bojowe: { nazwa: 'Siły specjalne', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.bojowe, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 6 udanych operacji bojowych (rajd, blokada, przechwycenie, nalot, desant, działanie wojenne)', jest: N.licz.bojowe - z.start, cel: 6 }] },
      rajdy: { nazwa: 'Komandosi', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_rajd, pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 4 udane rajdy komandosów', jest: N.licz.s_rajd - z.start, cel: 4 }] },
      blokada: { nazwa: 'Panowanie na morzu', woj: true,
        nowe: (stan, n, N) => ({ start: morskie(N), pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 4 udane operacje floty (blokada portów lub szlaku, przechwycenie transportu, przejmowanie statków)', jest: morskie(N) - z.start, cel: 4 }] },
      naloty: { nazwa: 'Uderzenie z powietrza', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_bombowce, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 3 udane naloty z zaskoczenia', jest: N.licz.s_bombowce - z.start, cel: 3 }] },
      misje: { nazwa: 'Błękitne hełmy', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_misja, pkt: 8 }),
        czesci: (stan, n, N, z) => [{ opis: 'Wyślij 8 misji stabilizacyjnych', jest: N.licz.s_misja - z.start, cel: 8 }] },
      zwiady: { nazwa: 'Oczy na niebie', woj: true,
        nowe: (stan, n, N) => ({ start: N.licz.s_zwiad, pkt: 8 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 5 udanych zwiadów lotniczych', jest: N.licz.s_zwiad - z.start, cel: 5 }] },
      przejecie: { nazwa: 'Przejęcia', woj: true,
        nowe: (stan, n, N) => (Z.sasiedniNarody(stan, n).length ? Object.assign(liczniki(N, 'przejete'), { pkt: 14 }) : null),
        czesci: (stan, n, N, z) => [czPrzyrost(N, 'przejete', z, 2, 'Przejmij państwa (satelita albo podbój)')] },
      rozwoj: { nazwa: 'Reforma',
        nowe(stan, n, N) {
          const k = wybierz(stan, Object.keys(Z.DZIALY).filter(x => !Z.DZIALY[x].minus && !Z.DZIALY[x].rekrutacja && !Z.DZIALY[x].pochodny && N.d[x] <= Z.ZASADY.maxPoziom - 3
            && !(x === 'stabilnosc' && N.d[x] + 3 > 4)));   // poparcie tylko dąży do poziomu docelowego (zwykle 2–4) – wyżej zadanie byłoby niewykonalne
          return k ? { k, start: N.d[k], cel: N.d[k] + 3, pkt: N.d[k] + 3 >= 6 ? 12 : 10 } : null;
        },
        czesci: (stan, n, N, z) => [{ opis: `${Z.DZIALY[z.k].nazwa}: rozwiń do ${Z.fmtDzial(z.k, z.cel)}`, jest: N.d[z.k] - z.start, cel: z.cel - z.start, p: (N.d[z.k] + ((N.ul || {})[z.k] || 0) - z.start) / (z.cel - z.start) }] },
      firmy: { nazwa: 'Inwestycje',
        nowe: (stan, n, N) => Object.assign(liczniki(N, 'firmy'), { pkt: 12 }),
        czesci: (stan, n, N, z) => [czPrzyrost(N, 'firmy', z, 8, 'Zbuduj nowe firmy')] },
      fabryki: { nazwa: 'Przemysł zbrojeniowy',
        nowe: (stan, n, N) => (Z.FABRYKI.filter(f => (N.bud[f] || 0) < Z.BUDYNKI[f].max).length >= 3 ? Object.assign(liczniki(N, 'fabryki'), { pkt: 10 }) : null),
        czesci: (stan, n, N, z) => [czPrzyrost(N, 'fabryki', z, 4, 'Zbuduj nowe fabryki zbrojeniowe')] },
      czystka: { nazwa: 'Czyste ręce',
        nowe: (stan, n, N) => ({ start: (N.licz.kadra || 0) + (N.licz.wydaleni || 0), pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Zamknij afery korupcyjne albo wydal obce siatki (śledztwa): razem 4', jest: (N.licz.kadra || 0) + (N.licz.wydaleni || 0) - z.start, cel: 4 }] },
      ambasady: { nazwa: 'Sieć placówek',
        nowe: (stan, n, N) => ({ start: ambasady(stan, n), pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: 'Otwórz 8 nowych ambasad', jest: ambasady(stan, n) - z.start, cel: 8 }] },
      naukowcy: { nazwa: 'Drenaż mózgów',
        nowe: (stan, n, N) => Object.assign(liczniki(N, 'naukowcy'), { pkt: 10 }),
        czesci: (stan, n, N, z) => [czPrzyrost(N, 'naukowcy', z, 8, 'Sprowadź naukowców z zagranicy (razy)')] },
      zapas: { nazwa: 'Rezerwy strategiczne',
        nowe(stan, n, N) { const s = wybierz(stan, ['uran', 'rzadkie', 'kobalt'].filter(x => N.sur[x] < 5)); return s ? { s, cel: 40, pkt: 10 } : null; },
        czesci: (stan, n, N, z) => [{ opis: `Zgromadź w magazynie: ${Z.SUROWCE[z.s].nazwa} – ${Z.ilosc(z.s, z.cel)}`, jest: N.sur[z.s], cel: z.cel }] },
      operacje: { nazwa: 'Tajna wojna',
        nowe: (stan, n, N) => ({ start: N.licz.ops, pkt: 12 }),
        czesci: (stan, n, N, z) => [{ opis: 'Przeprowadź 7 udanych operacji tajnych', jest: N.licz.ops - z.start, cel: 7 }] },
      bank: { nazwa: 'Rezerwa złota',
        nowe: (stan, n, N) => ({ start: N.bank.ile, cel: N.bank.ile + 40, pkt: 10 }),
        czesci: (stan, n, N, z) => [{ opis: `Miej w banku złota: ${Z.ilosc('zloto', z.cel)}`, jest: N.bank.ile, cel: z.cel, p: (N.bank.ile - z.start) / (z.cel - z.start) }] },
      skarb: { nazwa: 'Pełny skarbiec',
        nowe(stan, n, N) { const cel = Math.max(500, doDziesiatek(10 * Z.podatki(stan, n).netto)); return N.skarb < cel * 0.5 ? { cel, pkt: 8 } : null; },
        czesci: (stan, n, N, z) => [{ opis: `Zgromadź w skarbcu ${Z.kasa(z.cel)}`, jest: N.skarb, cel: z.cel }] },
      podatki: { nazwa: 'Wzrost dochodów',
        nowe(stan, n) { const p = Z.podatki(stan, n).netto; return { start: p, cel: Math.ceil(p * 3), pkt: 12 }; },
        czesci: (stan, n, N, z) => { const p = Z.podatki(stan, n).netto; return [{ opis: `Podnieś podatki do ${Z.kasa(z.cel)} na turę`, jest: p, cel: z.cel, p: (p - z.start) / (z.cel - z.start) }]; } },
      potega: { nazwa: 'Rosnąca potęga',
        nowe(stan, n) { const p = Z.potega(stan, n); return { start: p, cel: p + 30, pkt: 10 }; },
        czesci: (stan, n, N, z) => { const p = Z.potega(stan, n); return [{ opis: `Osiągnij ${z.cel} punktów potęgi (⭐)`, jest: p, cel: z.cel, p: (p - z.start) / (z.cel - z.start) }]; } },
      // nowe w wersji 18 (etap 3): miasto, atom, kolej, koalicja sankcji
      metropolia: { nazwa: 'Metropolia',
        nowe: (stan, n) => (Z.miasta(stan, n).some(m => !m.wl && m.poz < Z.ZASADY.zadania.metropolia) ? { pkt: 10 } : null),
        czesci: (stan, n) => { const p = Math.max(0, ...Z.miasta(stan, n).filter(m => !m.wl).map(m => m.poz)); return [{ opis: `Rozbuduj miasto do poziomu ${Z.ZASADY.zadania.metropolia}`, jest: p, cel: Z.ZASADY.zadania.metropolia }]; } },
      atom: { nazwa: 'Atom',
        nowe: (stan, n, N) => ((N.glowice || 0) < 1 ? { pkt: 12 } : null),
        czesci: (stan, n, N) => [{ opis: 'Elektrownia atomowa na poziomie 3', jest: Z.poziomAtomu(stan, n), cel: 3 }, { opis: 'Głowice jądrowe: 1', jest: N.glowice || 0, cel: 1 }] },
      kolej: { nazwa: 'Sieć kolejowa',
        nowe: (stan, n, N) => ((N.kolej || 0) < Z.ZASADY.zadania.kolej ? { pkt: 10 } : null),
        czesci: (stan, n, N) => [{ opis: `Rozbuduj kolej do poziomu ${Z.ZASADY.zadania.kolej}`, jest: N.kolej || 0, cel: Z.ZASADY.zadania.kolej }] },
      koalicja: { nazwa: 'Koalicja sankcji',
        nowe: (stan, n, N) => (Z.mocarstwo(stan, n) ? { start: N.licz.koalicje || 0, pkt: 10 } : null),
        czesci: (stan, n, N, z) => [{ opis: 'Nałóż 2 sankcje razem z innym mocarstwem (koalicja)', jest: (N.licz.koalicje || 0) - z.start, cel: 2 }] },
      relacje: { nazwa: 'Ocieplenie stosunków',
        nowe(stan, n) {
          const gr = Z.scen(stan).grywalne || Object.keys(stan.narody);
          const kto = wybierz(stan, gr.filter(x => x !== n && stan.narody[x] && stan.narody[x].zyje && !Z.wWojnie(stan, n, x) && Z.relacja(stan, n, x) < 10));
          return kto ? { kto, start: Z.relacja(stan, n, kto), cel: 60, pkt: 10 } : null;
        },
        nieaktualne: (stan, n, N, z) => !stan.narody[z.kto].zyje || Z.wWojnie(stan, n, z.kto),
        czesci: (stan, n, N, z) => { const r = Z.relacja(stan, n, z.kto); return [{ opis: `Popraw relacje z: ${stan.narody[z.kto].nazwa} do +${z.cel}`, jest: r, cel: z.cel, p: (r - z.start) / (z.cel - z.start) }]; } }
    }
  };
  // Czego zadania wymagają – w postaci, z której korzysta komputer: docelowe poziomy działów, budynki, surowce,
  // sprzęt (sprz: typ → sztuki; potrzebny do operacji), liczba operacji… (bojowe = wrogie operacje specjalne);
  // pkb = docelowe PKB, firmy / fabryki = ile nowych, placowki = ile ambasad, naukowcy, czystka = afery do zamknięcia,
  // przejmij = ile państw przejąć, podboj = ile ziem zająć (komputer szuka wtedy wojny z sąsiadem)
  const WOJ = { wojsko: 2 }, SPRZ_BOJ = { blackhawk: 4, b2: 1 };
  const reszta = (N, k, z, cel) => cel - ((N.licz[k] || 0) - ((z && z[k]) || 0));
  const POTRZEBY = Z.POTRZEBY_ZADAN = {
    gospodarka: (N, z) => ({ d: WOJ, sprz: SPRZ_BOJ, pkb: 140, firmy: reszta(N, 'firmy', z, 10), bojowe: 6 - N.licz.bojowe }),
    armia: (N) => ({ d: { wojsko: 8 }, sprz: { f16: 60, f35: 50, burke: 4, constellation: 6, blackhawk: 4 }, bojowe: 10 - N.licz.bojowe }),
    wywiad: (N) => ({ d: Object.assign({ wywiadZ: 7, wywiadW: 6 }, WOJ), sprz: Object.assign({ mq9: 2 }, SPRZ_BOJ), ops: 7 - N.licz.ops, zwiady: 4 - N.licz.s_zwiad, bojowe: 4 - N.licz.bojowe }),
    technologia: (N, z) => ({ d: Object.assign({ technologia: 8 }, WOJ), sprz: SPRZ_BOJ, bud: { atomowa: 1, laboratorium: 2 }, naukowcy: reszta(N, 'naukowcy', z, 5), bojowe: 6 - N.licz.bojowe }),
    dyplomacja: (N) => ({ d: Object.assign({ dyplomacja: 9 }, WOJ), sprz: Object.assign({ stryker: 10 }, SPRZ_BOJ), umowy: 5, placowki: 5, misje: 6 - N.licz.s_misja, bojowe: 4 - N.licz.bojowe }),
    lad: (N, z) => ({ d: Object.assign({ stabilnosc: 4, wywiadW: 6, korupcja: 0, wplywy: 0 }, WOJ), sprz: Object.assign({ stryker: 10 }, SPRZ_BOJ), czystka: 3 - ((N.licz.kadra || 0) + (N.licz.wydaleni || 0) - ((z && z.czystka) || 0)), misje: 4 - N.licz.s_misja, bojowe: 5 - N.licz.bojowe }),
    podboj: (N) => ({ d: { wojsko: 4 }, podboj: 4, bojowe: 6 - N.licz.bojowe }),
    imperium: (N, z) => ({ d: { wojsko: 4 }, przejmij: reszta(N, 'przejete', z, 3), bojowe: 8 - N.licz.bojowe }),
    bojowe: (N, z) => ({ d: WOJ, sprz: SPRZ_BOJ, bojowe: 6 - (N.licz.bojowe - z.start) }),
    rajdy: (N, z) => ({ d: { wojsko: 2 }, sprz: { blackhawk: 4 }, rajd: 4 - (N.licz.s_rajd - z.start) }),
    blokada: (N, z) => ({ sprz: { burke: 3 }, morskie: 4 - (morskie(N) - z.start) }),
    naloty: (N, z) => ({ sprz: { b2: 1, f35: 12 }, nalot: 3 - (N.licz.s_bombowce - z.start) }),
    misje: (N, z) => ({ sprz: { stryker: 10 }, misje: 8 - (N.licz.s_misja - z.start) }),
    zwiady: (N, z) => ({ sprz: { mq9: 2 }, zwiady: 5 - (N.licz.s_zwiad - z.start) }),
    przejecie: (N, z) => ({ d: { wojsko: 3 }, przejmij: reszta(N, 'przejete', z, 2) }),
    rozwoj: (N, z) => ({ d: { [z.k]: z.cel } }),
    firmy: (N, z) => ({ firmy: reszta(N, 'firmy', z, 8) }),
    fabryki: (N, z) => ({ fabryki: reszta(N, 'fabryki', z, 4) }),
    czystka: (N, z) => ({ czystka: 4 - ((N.licz.kadra || 0) + (N.licz.wydaleni || 0) - z.start) }),
    ambasady: (N, z) => ({ placowki: (z.start || 0) + 8 }),
    naukowcy: (N, z) => ({ naukowcy: reszta(N, 'naukowcy', z, 8) }),
    zapas: (N, z) => ({ sur: { [z.s]: z.cel } }),
    operacje: (N, z) => ({ ops: 7 - (N.licz.ops - z.start) }),
    bank: (N, z) => ({ zloto: z.cel }),
    podatki: () => ({ pkb: 140 }),
    relacje: (N, z) => ({ relacje: [z.kto] }),
    metropolia: () => ({ miasto: Z.ZASADY.zadania.metropolia }),
    atom: () => ({ bud: { atomowa: 1 }, atom: 3, glowice: 1 }),
    kolej: () => ({ kolej: Z.ZASADY.zadania.kolej }),
    koalicja: (N, z) => ({ sankcje: 2 - ((N.licz.koalicje || 0) - z.start) })
  };
  Z.potrzebyZadan = function (stan, n) {
    const N = stan.narody[n], w = { d: {}, bud: {}, sur: {}, sprz: {}, ops: 0, spec: 0, bojowe: 0, rajd: 0, morskie: 0, nalot: 0, misje: 0, zwiady: 0, umowy: 0, zloto: 0, pomoc: 0, pkb: 0, firmy: 0, fabryki: 0, placowki: 0, naukowcy: 0, czystka: 0, przejmij: 0, podboj: 0, relacje: [], miasto: 0, atom: 0, glowice: 0, kolej: 0, sankcje: 0 };
    if (!N.zad) return w;
    for (const z of Z.zadaniaNarodu(N)) {
      const p = POTRZEBY[z.t] ? POTRZEBY[z.t](N, z) : {};
      for (const k in p.d || {}) w.d[k] = Z.DZIALY[k].minus ? Math.min(w.d[k] === undefined ? 99 : w.d[k], p.d[k]) : Math.max(w.d[k] || 0, p.d[k]);
      for (const k in p.sprz || {}) w.sprz[k] = Math.max(w.sprz[k] || 0, p.sprz[k]);
      for (const k in p.bud || {}) w.bud[k] = Math.max(w.bud[k] || 0, p.bud[k]);
      for (const k in p.sur || {}) w.sur[k] = Math.max(w.sur[k] || 0, p.sur[k]);
      for (const k of ['ops', 'spec', 'bojowe', 'rajd', 'morskie', 'nalot', 'misje', 'zwiady', 'pomoc', 'firmy', 'fabryki', 'naukowcy', 'czystka', 'przejmij', 'podboj']) w[k] += Math.max(0, p[k] || 0);
      for (const k of ['umowy', 'zloto', 'pkb', 'placowki', 'miasto', 'atom', 'glowice', 'kolej']) w[k] = Math.max(w[k], p[k] || 0);
      w.sankcje += Math.max(0, p.sankcje || 0);
      if (p.relacje) w.relacje.push(...p.relacje);
    }
    return w;
  };
  const defZadania = z => Z.ZADANIA.duze[z.t] || Z.ZADANIA.male[z.t];
  // zadania główne (wersja 18: dwa; zapis z etapów 1–2 ma jedno w polu, nie w tablicy) i wszystkie aktywne zadania
  Z.zadaniaGlowne = N => (!N.zad ? [] : Array.isArray(N.zad.duze) ? N.zad.duze : [N.zad.duze]);
  Z.zadaniaNarodu = N => (!N.zad ? [] : Z.zadaniaGlowne(N).concat(N.zad.male).filter(Boolean));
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
  Z.kosztWymiany = (stan, n) => zaokr(Z.ZASADY.zadania.wymiana * Math.pow(Z.ZASADY.zadania.wzrost, stan.narody[n].zad ? stan.narody[n].zad.wymiany : 0) * (stan.narody[n].trud || 1), 1);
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
    if (!Array.isArray(Zd.duze)) Zd.duze = [Zd.duze];   // zapis z etapów 1–2: jedno zadanie główne – drugie dochodzi teraz
    if (!Zd.rozdane || Zd.duze.length < Z.ZASADY.zadania.glowne) {
      // „daleko” = do wykonania zostało co najmniej 5 kroków rozwoju
      const daleko = t => { if (Z.ZADANIA.duze[t].temat) return true; const p = POTRZEBY[t] ? POTRZEBY[t](N, {}).d || {} : {}, k = Object.keys(p).filter(x => !Z.DZIALY[x].minus); return !k.length || k.reduce((a, x) => a + Math.max(0, p[x] - N.d[x]), 0) >= 5; };
      const latwe = Object.keys(Z.ZADANIA.duze).filter(t => !daleko(t));
      while (Zd.duze.length < Z.ZASADY.zadania.glowne) {
        const bez = Zd.duze.filter(Boolean).map(z => z.t).concat(Zd.zrobione.filter(z => z.duze && z.t).map(z => z.t));
        Zd.duze.push(noweZadanie(stan, n, 'duze', latwe.concat(bez)) || noweZadanie(stan, n, 'duze', bez));
      }
    }
    Zd.rozdane = true;
  }
  // Zalicza wykonane zadania i daje za nie nagrody
  function sprawdzZadania(stan, n) {
    const N = stan.narody[n], Zd = N.zad;
    if (!Zd || !N.zyje || N.zestawy) return;
    const zalicz = z => {
      const info = Z.zadanieInfo(stan, n, z);
      if (!info.gotowe) return false;
      Zd.pkt += z.pkt;
      Zd.zrobione.push({ nazwa: info.duze ? info.nazwa : info.opis, pkt: z.pkt, r: stan.runda, duze: info.duze, t: z.t });
      wpis(stan, `🎯 ${N.nazwa}: wykonane zadanie${info.duze ? ' główne' : ''} „${info.duze ? info.nazwa : info.opis}”.`, 'zadanie', [n]);
      for (const f of Z.haki.zadanie) f(stan, n, info);
      return true;
    };
    if (!Array.isArray(Zd.duze)) Zd.duze = [Zd.duze];
    Zd.duze.forEach((z, i) => { if (z && zalicz(z)) Zd.duze[i] = null; });
    Zd.male.forEach((z, i) => { if (z && zalicz(z)) Zd.male[i] = null; });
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

  const hak = (nazwa, ...arg) => { for (const f of Z.haki[nazwa]) f(...arg); };
  function koniecRundy(stan) {
    rozstrzygnijWojny(stan);
    przeliczFronty(stan);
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
      if (Z.zalezne(stan, a, b)) { const S = Z.ZASADY.satelita; stan.relacje[k] = v >= S.relacjeCel ? v : Math.min(S.relacjeCel, Math.max(S.relacje, v + S.relacjeTempo)); continue; }
      if (Z.wSojuszu(stan, a, b)) stan.relacje[k] = Math.min(80, v + 1);
      else if (Z.maUmowe(stan, a, b)) stan.relacje[k] = Math.min(60, v + 1);
      else if (v > 0) stan.relacje[k] = v - 1;
      else if (v < 0) stan.relacje[k] = v + 1;
    }
    for (const u of stan.umowy) if (!((klucz(u.a, u.b)) in stan.relacje)) stan.relacje[klucz(u.a, u.b)] = 1;
    // ambasady i konsulaty: relacje z gospodarzem rosną co turę (do ZASADY.placowki.relacjeMax)
    for (const p of stan.placowki || []) {
      const P = Z.ZASADY.placowki[p.rodzaj];
      if (Z.relacja(stan, p.kto, p.w) < Z.ZASADY.placowki.relacjeMax && !Z.wWojnie(stan, p.kto, p.w)) Z.zmienRelacje(stan, p.kto, p.w, P.relacje + 1);   // +1 wyrównuje zwykły powrót relacji do zera
    }
    // wygasanie przywilejów, blokad z umów i starych propozycji; blokady po zmianie właściciela cieśniny
    stan.przywileje = stan.przywileje.filter(p => p.do > stan.runda);
    stan.blokady = stan.blokady.filter(b => Z.kontroler(stan, b.c) === b.kto && (!b.do || b.do > stan.runda));
    stan.blokadyMorskie = stan.blokadyMorskie.filter(b => b.do > stan.runda);
    stan.blokadySzlakow = stan.blokadySzlakow.filter(b => b.do > stan.runda && stan.narody[b.kto].zyje);
    nacjonalizuj(stan);
    sprawdzObietnice(stan);
    stan.koncesje = stan.koncesje.filter(x => x.do > stan.runda && stan.narody[x.od].zyje && stan.narody[x.dla].zyje);
    stan.satelity = stan.satelity.filter(x => stan.narody[x.s].zyje && stan.narody[x.p].zyje);
    for (const p of stan.propozycje.filter(p => p.typ === 'ultimatum' && stan.runda - p.r >= 2)) rozstrzygnij(stan, p, false);   // brak odpowiedzi na ultimatum = odmowa
    for (const p of stan.propozycje) if (p.typ === 'wspolny' && stan.runda - p.r >= 2 && Z.traktat(stan, p.od, p.do)) { Z.zmienRelacje(stan, p.od, p.do, -Z.ZASADY.prosbaSoj.wojna); if (stan.narody[p.od].gracz === 'czlowiek' || stan.narody[p.do].gracz === 'czlowiek') wpis(stan, `🤝 ${stan.narody[p.do].nazwa} nie odpowiada na prośbę o pomoc w wojnie (${stan.narody[p.od].nazwa}): relacje −${Z.ZASADY.prosbaSoj.wojna}.`, 'dyplomacja', [p.od, p.do]); }
    stan.propozycje = stan.propozycje.filter(p => stan.runda - p.r < 2);
    // powstania na okupowanych ziemiach państw pogrążonych w chaosie
    let powstania = 0;
    for (const [id, t] of Object.entries(stan.t)) {
      if (t.r === t.w) continue;
      const W = stan.narody[t.w];
      if (t.wc || W.d.stabilnosc > -3 || los(stan) > 0.05) continue;
      const R = stan.narody[t.r], stary = t.w, nazwa = Z.nazwaT(stan, id);
      if (!R.zyje) {
        R.zyje = true; R.gracz = 'ai'; R.skarb = 20; R.stolica = id; R.d.stabilnosc = 0; R.tura = stan.runda;
        stan.kolejnosc.push(t.r);
        wpis(stan, `Powstanie! ${R.nazwa} odradza się w: ${nazwa}.`, 'wazne', [t.r, stary]);
      } else wpis(stan, `Powstanie w: ${nazwa} – terytorium wraca do: ${R.nazwa}.`, 'wazne', [t.r, stary]);
      t.w = t.r; powstania++; przypiszMiasta(stan, id);
      stan.inwestycje = stan.inwestycje.filter(i => i.t !== id);   // firmy zagraniczne na tej ziemi przepadają
      przejmijKopalnieZag(stan, id, t.r);
      stracBudynki(stan, stary, id);
      budynkiDoMiast(stan, id);
      hak('ziemia', stan, id, stary, t.r);   // koniec okupacji, kronika
      const reszta = Z.terytoriaNarodu(stan, stary);
      if (!reszta.length) { upadek(stan, stary, t.r); continue; }
      if (W.stolica === id) W.stolica = reszta[0];
    }
    if (powstania) przeliczFronty(stan);   // fortyfikacje i zajęte budynki na ziemi, która wróciła do właściciela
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
    hak('runda', stan);   // walka o wpływy w mniejszych krajach
    for (const x of Object.keys(stan.narody)) if (stan.narody[x].zyje) synchronizuj(stan, x);
    sprawdzZwyciestwo(stan);
    stan.runda++;
    // sankcje wygasają (i znikają z martwymi państwami); zdarzenia polityczne pamiętane przez dwie rundy
    stan.sankcje = (stan.sankcje || []).filter(x => x.do >= stan.runda && stan.narody[x.od].zyje && stan.narody[x.cel].zyje);
    stan.zdarzenia = (stan.zdarzenia || []).filter(x => x.r >= stan.runda - 2);
    stan.embarga = (stan.embarga || []).filter(e => e.do >= stan.runda && stan.narody[e.kto].zyje && stan.narody[e.na].zyje);
    stan.tranzyt = (stan.tranzyt || []).filter(b => stan.narody[b.kto].zyje && stan.narody[b.wobec].zyje);
    // afera korupcyjna niewykryta przez ZASADY.sledztwo.afera tur: budynek rozkradziony do gołych ścian – znika
    for (const [x, X] of Object.entries(stan.narody)) {
      if (!X.zyje) continue;
      const stare = X.obiekty.filter(o => typeof o.kor === 'number' && !o.korW && !o.wl && stan.runda - o.kor >= Z.ZASADY.sledztwo.afera);
      for (const o of stare) {
        X.obiekty.splice(X.obiekty.indexOf(o), 1); zdejmijBudynek(X, o.typ, o.s);
        wpis(stan, `💸 ${X.nazwa}: afera korupcyjna w budynku ${Z.BUDYNKI[o.typ].nazwa.toLowerCase()} (${Z.nazwaT(stan, o.t)}) trwała ${Z.ZASADY.sledztwo.afera} tur – budynek rozkradziony i zamknięty.`, 'tajne', [x], x);
      }
      if (stare.length) synchronizuj(stan, x);
    }
    for (const k of stan.kontyngenty || []) if (k.wspolny && k.za > 0 && --k.za <= 0) {
      const P = stan.narody[k.dla];
      if (k.dal.wojsko) { const przed = poziomy(P).wojsko; dodajUlamek(P, 'wojsko', k.dal.wojsko); k.wzial.wojsko = Math.round((poziomy(P).wojsko - przed) * 1000) / 1000; }
      if (k.dal.sprzet) { k.wzial.sprzet = {}; for (const [typ, q] of Object.entries(k.dal.sprzet)) { dodajSprzet(P, typ, q); k.wzial.sprzet[typ] = q; } }
      wpis(stan, `🪖 Wojska z państwa ${stan.narody[k.od].nazwa} docierają na front: ${P.nazwa} (${Z.opisKontyngentu(k.dal, stan)}).`, 'wojna', [k.od, k.dla]);
    }
    stan.wspolne = (stan.wspolne || []).filter(w => stan.narody[w.cel].zyje && (Z.wWojnie(stan, w.a, w.cel) || Z.wWojnie(stan, w.b, w.cel)));
    // rynek surowców: ceny sprzedaży wracają do normy
    for (const s of Object.keys(stan.rynek || {})) { stan.rynek[s] = Math.min(1, Math.round((stan.rynek[s] + Z.ZASADY.rynek.odbicie) * 1000) / 1000); if (stan.rynek[s] >= 1) delete stan.rynek[s]; }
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
      blisko: Z.bliskoWygranej ? Z.bliskoWygranej(stan, n) : 0   // ile % drogi do zwycięstwa (js/zwyciestwo.js)
    })).sort((a, b) => b.blisko - a.blisko || b.potega - a.potega || b.sila - a.sila || (a.id < b.id ? -1 : 1));
  };

  // wnętrze zasad dla plików z walką o wpływy (js/wplywy*.js); hak(nazwa, …) uruchamia to, co te pliki dopisały do Z.haki
  Z.haki = { runda: [], tura: [], poczatek: [], akcja: [], wygaslKontrakt: [], poparcie: [], wojna: [], upadek: [], przewrot: [], satelita: [], dochod: [], mnoznikPodatkow: [], cenaKontraktu: [], kopalnia: [], uderzenie: [], ziemia: [], koncesja: [], kraj: [], apokalipsa: [], zadanie: [], wydobycie: [], propozycja: {} };
  Z.wew = { AKCJE, NAZWY_PROP, los, wybierz, zaokr, ogr, lb, klucz, calk, wpis, zaplac, niestac, doplata, dodajUlamek, dodajSurowiec, dodajSprzet, dodajObiekt, zniszczBudynek, synchronizuj, wazne, zywy, propozycja, wypowiedzWojne, ustanowSatelite, opuscSojusze, odparty, stracSprzet, przeliczFronty, zdarzenie, nieDziala, naTure, zdejmijBudynek, polegli, zmienWlasciciela, rozstrzygnijWojny, perk, zasiej, usunUmowe, zakonczKontrakt, zamknijPlacowki, nalozSankcje };
  global.Mocarstwa = Z;
  if (typeof module !== 'undefined') module.exports = Z;
})(typeof window !== 'undefined' ? window : globalThis);
