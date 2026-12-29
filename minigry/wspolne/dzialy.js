// Spis nowych działów (minigry i pracownie). Gdy dział jest gotowy, dopisz adres i liczbę spraw – pojawi się w Kartotece.
(function (g) {
  'use strict';
  const GRUPY = [['L', 'Łamigłówki i śledztwa', 'Szukaj, łącz, wykluczaj.'], ['S', 'Symulacje historyczne', 'Wejdź w rolę i zobacz skutki.'], ['P', 'Pracownie', 'Rozbierz historię na części.']];
  const DZIALY = [
    { id: 'czarny-gabinet', kolor: '#86dccd', tlo: '#081a1c', gr: 'L', nazwa: 'Czarny gabinet', opis: 'Łam przechwycone wiadomości: od szyfru Cezara po Enigmę.', przycisk: 'Złam szyfr', adres: 'czarny-gabinet/index.html', spraw: 20 },
    { id: 'kto-gdzie-kiedy', kolor: '#a8cdf0', tlo: '#0b1624', gr: 'L', nazwa: 'Kto, gdzie, kiedy', opis: 'Połącz wskazówki, wyklucz niemożliwe i znajdź jedyną odpowiedź.', przycisk: 'Rozwiąż zagadkę', adres: 'kto-gdzie-kiedy/index.html', spraw: 56 },
    { id: 'siedem-pieczeci', kolor: '#f0a294', tlo: '#1f0f10', gr: 'L', nazwa: 'Siedem pieczęci', opis: 'Siedem podpowiedzi ukrytych na mapach i w aktach. Złóż je w jedno hasło.', przycisk: 'Złam pieczęć', adres: 'siedem-pieczeci/index.html', spraw: 3 },
    { id: 'sprawa-otwarta', kolor: '#cdb2ea', tlo: '#16111f', gr: 'L', nazwa: 'Sprawa otwarta', opis: 'Przejrzyj akta, porównaj zeznania i ustal, co naprawdę się stało.', przycisk: 'Otwórz akta' },
    { id: 'pilna-depesza', kolor: '#f2c26c', tlo: '#1b140b', gr: 'S', nazwa: 'Pilna depesza', opis: 'Na biurko trafia wiadomość. Masz kilka minut, niepełne dane i jeden podpis.', przycisk: 'Otwórz depeszę', adres: 'pilna-depesza/index.html', spraw: 12 },
    { id: 'gabinet-kryzysowy', kolor: '#9dbfdb', tlo: '#0c1520', gr: 'S', nazwa: 'Gabinet kryzysowy', opis: 'Doradcy się kłócą, czas ucieka, a ostatnie słowo należy do Ciebie.', przycisk: 'Wejdź do gabinetu' },
    { id: 'stol-rokowan', kolor: '#eaad86', tlo: '#1c120c', gr: 'S', nazwa: 'Stół rokowań', opis: 'Wynegocjuj traktat. Każde ustępstwo ma cenę, a każda strona ma sekret.', przycisk: 'Usiądź do stołu' },
    { id: 'wysoki-sadzie', kolor: '#dcc37c', tlo: '#18130a', gr: 'S', nazwa: 'Wysoki Sądzie', opis: 'Zbadaj dowody, przesłuchaj świadków i wydaj wyrok w głośnym procesie.', przycisk: 'Rozpocznij rozprawę' },
    { id: 'mit-pod-lupa', kolor: '#b6d4b0', tlo: '#0f1812', gr: 'P', nazwa: 'Mit pod lupą', opis: 'Skąd wziął się mit, kto na nim zyskał i co mówią źródła.', przycisk: 'Sprawdź mit' },
    { id: 'anatomia-propagandy', kolor: '#ec9a9a', tlo: '#1d0f11', gr: 'P', nazwa: 'Anatomia propagandy', opis: 'Rozłóż plakat i hasło na części. Zobacz, jak miały działać na ludzi.', przycisk: 'Zajrzyj za kulisy' },
    { id: 'zaplecze-frontu', kolor: '#ced18f', tlo: '#15160c', gr: 'P', nazwa: 'Zaplecze frontu', opis: 'Policz wagony, paliwo i chleb. Zobacz, dlaczego stawały ofensywy.', przycisk: 'Zaopatrz armię' },
    { id: 'zbrojownia-3d', kolor: '#cdd4de', tlo: '#11151b', gr: 'P', nazwa: 'Zbrojownia 3D', opis: 'Obejrzyj z każdej strony sprzęt, który zmienił przebieg wojen.', przycisk: 'Wejdź do hali' }
  ];
  g.TH_DZIALY = { GRUPY, DZIALY };
})(window);
