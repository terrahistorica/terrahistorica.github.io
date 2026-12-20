// ============================================================================
//  MOCARSTWA – stałe bonusy i zdolności specjalne państw (ten plik edytujesz ręcznie)
//
//  Każde państwo, którym można grać, ma ZAWSZE (w każdej grze):
//    • dwa stałe bonusy  – wpisane w „bonusy”
//    • jedną zdolność    – wpisaną w „zdolnosc”
//
//  BONUSY wpisuje się w KROKACH, nie w żołnierzach czy dolarach. Jeden krok to:
//    wojsko      – 50 tys. żołnierzy          wywiadZ     – 100 agentów (wywiad zagraniczny)
//    wywiadW     – 200 funkcjonariuszy        gospodarka  – 2 firmy więcej na start
//    dyplomacja  – 10 placówek                technologia – 10 tys. naukowców
//    stabilnosc  – 5% poparcia
//    korupcja    – 1 afera w budynku (wada)   wplywy      – 1 obca siatka agentów w budynku (wada)
//  Liczba może być ujemna (np. gospodarka: -1), najniżej −5, i ułamkowa
//  (np. gospodarka: 0.5 = 1 firma więcej na start – od wersji 16 gospodarka to same
//  firmy i fabryki: każde państwo zaczyna z 8 firmami i 2 warsztatami, a krok = 2 firmy).
//
//  ZDOLNOŚCI – nazwy do wpisania (co robią i ich liczby: js/logika.js, lista ZDOLNOSCI):
//    dolar            kontrakty surowcowe tańsze o 10%
//    dyscyplina       korupcja zawsze 0%
//    gazociagi        co turę +1 000 t gazu
//    obrona           jako obrońca +50% siły zamiast +20%
//    mosad            co turę +20 agentów wywiadu zagranicznego
//    opor             obce blokady cieśnin nie działają
//    rezerwisci       mobilizacja nie kosztuje surowców
//    niezaangazowanie 2 dodatkowe umowy handlowe
//    gielda           sprzedaż surowców za 85% ceny
//    atom             start z gotową elektrownią
//    przemysl         budowa o 1 turę krócej
//    armia            rekrutacja i sprzęt lądowy tańsze o 30%
//    madeinitaly      firma daje 7 mld $ PKB zamiast 5
//    kaizen           uczelnie i centra badawcze kształcą o 30% więcej naukowców
//    most             umowy handlowe +12% podatków zamiast +8%
//    ruda             co turę +2 000 t rudy żelaza
//    czebole          odkup budynków tańszy o 30%
//    nikiel           co turę +10 kg kobaltu
//    ropa             co turę +1 000 t ropy
//    suez             +50 mln $ co turę, dopóki państwo kontroluje Kanał Sueski
//    oczy             zawsze poznaje sprawcę operacji tajnej przeciw sobie
//    kryzysy          chaos przy niskim poparciu nie niszczy działów
//    platyna          co turę +10 kg złota
//    saskatchewan     co turę +10 kg uranu
//    przekazy         +40 mln $ co turę (przekazy emigrantów)
//    turystyka        podatki +10%, gdy państwo nie toczy wojny
//    banki            złoto w banku drożeje o 15% na turę zamiast 7,5%
//    fundusz          firmy zagraniczne tańsze o 30%
//    wieden           ambasady i konsulaty tańsze o 30%
//    praca            firmy, warsztaty i fabryki tańsze o 25%
// ============================================================================
(function () {
  const PANSTWA = {
    'Stany Zjednoczone': { bonusy: { wojsko: 1, dyplomacja: 1 },      zdolnosc: 'dolar' },
    'Chiny':             { bonusy: { gospodarka: 0.5, wywiadW: 1 },      zdolnosc: 'dyscyplina' },
    'Rosja':             { bonusy: { wojsko: 1, wywiadZ: 1 },          zdolnosc: 'gazociagi' },
    'Ukraina':           { bonusy: { wojsko: 1, wywiadZ: 1 },          zdolnosc: 'obrona' },
    'Izrael':            { bonusy: { wywiadZ: 1, technologia: 1 },     zdolnosc: 'mosad' },
    'Iran':              { bonusy: { stabilnosc: 1, wojsko: 1 },       zdolnosc: 'opor' },
    'Pakistan':          { bonusy: { wojsko: 1, wywiadW: 1 },          zdolnosc: 'rezerwisci' },
    'Indie':             { bonusy: { gospodarka: 0.5, dyplomacja: 1 },   zdolnosc: 'niezaangazowanie' },
    'Wielka Brytania':   { bonusy: { wywiadZ: 1, dyplomacja: 1 },      zdolnosc: 'gielda' },
    'Francja':           { bonusy: { dyplomacja: 1, technologia: 1 },  zdolnosc: 'atom' },
    'Niemcy':            { bonusy: { gospodarka: 0.5, stabilnosc: 1 },   zdolnosc: 'przemysl' },
    'Polska':            { bonusy: { wojsko: 1, gospodarka: 0.5 },       zdolnosc: 'armia' },
    'Włochy':            { bonusy: { gospodarka: 0.5, wywiadW: 1 },      zdolnosc: 'madeinitaly' },
    'Japonia':           { bonusy: { technologia: 1, stabilnosc: 1 },  zdolnosc: 'kaizen' },
    'Turcja':            { bonusy: { wojsko: 1, dyplomacja: 1 },       zdolnosc: 'most' },
    'Brazylia':          { bonusy: { dyplomacja: 1, stabilnosc: 1 },   zdolnosc: 'ruda' },
    'Korea Południowa':  { bonusy: { technologia: 1, wywiadW: 1 },     zdolnosc: 'czebole' },
    'Indonezja':         { bonusy: { gospodarka: 0.5, stabilnosc: 1 },   zdolnosc: 'nikiel' },
    'Arabia Saudyjska':  { bonusy: { gospodarka: 0.5, dyplomacja: 1 },   zdolnosc: 'ropa' },
    'Egipt':             { bonusy: { wywiadW: 1, dyplomacja: 1 },      zdolnosc: 'suez' },
    'Australia':         { bonusy: { wywiadZ: 1, stabilnosc: 1 },      zdolnosc: 'oczy' },
    'Argentyna':         { bonusy: { gospodarka: 0.5, technologia: 1 },  zdolnosc: 'kryzysy' },
    'Republika Południowej Afryki': { bonusy: { gospodarka: 0.5, wojsko: 1 }, zdolnosc: 'platyna' },
    'Kanada':            { bonusy: { dyplomacja: 1, technologia: 1 },  zdolnosc: 'saskatchewan' },
    'Meksyk':            { bonusy: { gospodarka: 0.5, wywiadW: 1 },      zdolnosc: 'przekazy' },
    'Hiszpania':         { bonusy: { dyplomacja: 1, stabilnosc: 1 },   zdolnosc: 'turystyka' },
    'Szwajcaria':        { bonusy: { stabilnosc: 1, technologia: 1 },  zdolnosc: 'banki' },
    'Zjednoczone Emiraty Arabskie': { bonusy: { gospodarka: 0.5, dyplomacja: 1 }, zdolnosc: 'fundusz' },
    'Austria':           { bonusy: { dyplomacja: 1, wywiadZ: 1 },      zdolnosc: 'wieden' },
    'Wietnam':           { bonusy: { wojsko: 1, stabilnosc: 1 },       zdolnosc: 'praca' }
  };

  window.BONUSY_STALE = {
    '2026': PANSTWA,
    // 1936: te same bonusy i zdolności; pięć państw nazywa się wtedy inaczej (ZEA i Wietnamu jeszcze nie ma).
    // Żeby dać któremuś państwu inny zestaw tylko w 1936, wpisz je tutaj tak jak wyżej.
    '1936': Object.assign({}, PANSTWA, {
      'ZSRR': PANSTWA['Rosja'],
      'Imperium Brytyjskie': PANSTWA['Wielka Brytania'],
      'Niemcy (III Rzesza)': PANSTWA['Niemcy'],
      'Cesarstwo Japonii': PANSTWA['Japonia'],
      'Związek Południowej Afryki': PANSTWA['Republika Południowej Afryki']
    })
  };
})();
