// ============================================================================
//  MOCARSTWA – stałe bonusy i zdolności specjalne państw (ten plik edytujesz ręcznie)
//
//  Każde państwo, którym można grać, ma ZAWSZE (w każdej grze):
//    • dwa stałe bonusy  – wpisane w „bonusy”
//    • jedną zdolność    – wpisaną w „zdolnosc”
//
//  BONUSY wpisuje się w KROKACH, nie w żołnierzach czy dolarach. Jeden krok to:
//    wojsko      – 50 tys. żołnierzy          wywiadZ     – 100 agentów (wywiad zagraniczny)
//    wywiadW     – 200 funkcjonariuszy        gospodarka  – 10 mld $ PKB
//    dyplomacja  – 10 placówek                technologia – 10 tys. naukowców
//    stabilnosc  – 5% poparcia
//    korupcja    – 6% budżetu (wada)          wplywy      – 4% gospodarki w obcych rękach (wada)
//  Liczba może być ujemna (np. gospodarka: -1), najniżej −5.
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
//    armia            rozwój wojska tańszy o 30%
//    madeinitaly      firma daje 7 mld $ PKB zamiast 5
//    kaizen           rozwój technologii tańszy o 30%
//    most             umowy handlowe +9% podatków zamiast +6%
//    ruda             co turę +2 000 t rudy żelaza
//    czebole          odkup budynków tańszy o 30%
//    nikiel           co turę +10 kg kobaltu
//    ropa             co turę +1 000 t ropy
//    suez             +50 mln $ co turę, dopóki państwo kontroluje Kanał Sueski
//    oczy             zawsze poznaje sprawcę operacji tajnej przeciw sobie
//    kryzysy          chaos przy niskim poparciu nie niszczy działów
// ============================================================================
(function () {
  const PANSTWA = {
    'Stany Zjednoczone': { bonusy: { wojsko: 1, dyplomacja: 1 },      zdolnosc: 'dolar' },
    'Chiny':             { bonusy: { gospodarka: 1, wywiadW: 1 },      zdolnosc: 'dyscyplina' },
    'Rosja':             { bonusy: { wojsko: 1, wywiadZ: 1 },          zdolnosc: 'gazociagi' },
    'Ukraina':           { bonusy: { wojsko: 1, wywiadZ: 1 },          zdolnosc: 'obrona' },
    'Izrael':            { bonusy: { wywiadZ: 1, technologia: 1 },     zdolnosc: 'mosad' },
    'Iran':              { bonusy: { stabilnosc: 1, wojsko: 1 },       zdolnosc: 'opor' },
    'Pakistan':          { bonusy: { wojsko: 1, wywiadW: 1 },          zdolnosc: 'rezerwisci' },
    'Indie':             { bonusy: { gospodarka: 1, dyplomacja: 1 },   zdolnosc: 'niezaangazowanie' },
    'Wielka Brytania':   { bonusy: { wywiadZ: 1, dyplomacja: 1 },      zdolnosc: 'gielda' },
    'Francja':           { bonusy: { dyplomacja: 1, technologia: 1 },  zdolnosc: 'atom' },
    'Niemcy':            { bonusy: { gospodarka: 1, stabilnosc: 1 },   zdolnosc: 'przemysl' },
    'Polska':            { bonusy: { wojsko: 1, gospodarka: 1 },       zdolnosc: 'armia' },
    'Włochy':            { bonusy: { gospodarka: 1, wywiadW: 1 },      zdolnosc: 'madeinitaly' },
    'Japonia':           { bonusy: { technologia: 1, stabilnosc: 1 },  zdolnosc: 'kaizen' },
    'Turcja':            { bonusy: { wojsko: 1, dyplomacja: 1 },       zdolnosc: 'most' },
    'Brazylia':          { bonusy: { dyplomacja: 1, stabilnosc: 1 },   zdolnosc: 'ruda' },
    'Korea Południowa':  { bonusy: { technologia: 1, wywiadW: 1 },     zdolnosc: 'czebole' },
    'Indonezja':         { bonusy: { gospodarka: 1, stabilnosc: 1 },   zdolnosc: 'nikiel' },
    'Arabia Saudyjska':  { bonusy: { gospodarka: 1, dyplomacja: 1 },   zdolnosc: 'ropa' },
    'Egipt':             { bonusy: { wywiadW: 1, dyplomacja: 1 },      zdolnosc: 'suez' },
    'Australia':         { bonusy: { wywiadZ: 1, stabilnosc: 1 },      zdolnosc: 'oczy' },
    'Argentyna':         { bonusy: { gospodarka: 1, technologia: 1 },  zdolnosc: 'kryzysy' }
  };

  window.BONUSY_STALE = {
    '2026': PANSTWA,
    // 1936: te same bonusy i zdolności; cztery państwa nazywają się wtedy inaczej.
    // Żeby dać któremuś państwu inny zestaw tylko w 1936, wpisz je tutaj tak jak wyżej.
    '1936': Object.assign({}, PANSTWA, {
      'ZSRR': PANSTWA['Rosja'],
      'Imperium Brytyjskie': PANSTWA['Wielka Brytania'],
      'Niemcy (III Rzesza)': PANSTWA['Niemcy'],
      'Cesarstwo Japonii': PANSTWA['Japonia']
    })
  };
})();
