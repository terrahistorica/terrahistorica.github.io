// ============================================================================
//  MOCARSTWA – opisy zasad pokazywane przyciskiem „📄 Dane” i w oknie „Jak grać”
//  Każdy temat to: ikona, tytuł, grupa i treść. Liczby biorą się z ZASAD w logika.js,
//  więc po zmianie zasad opisy poprawiają się same. Tu poprawia się tylko słowa.
//    w(etykieta, wartość) – wiersz; s(tytuł, …wiersze) – sekcja; p(tekst) – akapit
// ============================================================================
(function () {
  'use strict';
  window.OpisyGry = function (M, UI) {
    const R = M.ZASADY, esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const w = (a, b) => `<div class="dane-wiersz"><span>${a}</span><b>${b}</b></div>`;
    const s = (tytul, ...tresc) => `<section class="dane-sekcja"><h3>${tytul}</h3>${tresc.join('')}</section>`;
    const p = t => `<p>${t}</p>`;
    const tab = (glowki, wiersze) => `<table class="tabela"><thead><tr>${glowki.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${wiersze.map(x => `<tr>${x.map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    const pr = x => Math.round(x * 100) + '%', pr1 = x => M.liczba(x * 100, 1) + '%', l = (x, d = 1) => M.liczba(x, d), kasa = M.kasa;
    const tur = n => (n === 1 ? '1 turę' : n >= 2 && n <= 4 ? `${n} tury` : `${n} tur`);
    const krok = d => M.DZIALY[d].jedn.krok, tys = x => (x < 1000 ? `${l(x, 0)} tys.` : `${l(x / 1000, 2)} mln`);
    const sprzet = x => `${x.ile}${x.typy.every(t => M.SPRZET[t].piechota) ? ' tys.' : '×'} ${x.typy.map(t => esc(M.nazwaSprzetu(UI.stan, t))).join(' / ')}`;
    const T = {};

    // ---------------------------------------------------------------- Wpływy (js/wplywy*.js)
    const V = R.wplywy, WP = M.WPLYWY;
    T.wplywy = { g: 'Wpływy', i: '🌐', t: 'Wpływy: podstawy', h: () =>
      s('O co chodzi', p('Mocarstwa rywalizują o mniejsze kraje. W każdym jest 100% wpływów: część należy do mocarstw, a reszta to niezależność kraju. Na początku gry każdy kraj jest w pełni niezależny.'), p('Gdy zdobywasz wpływy, tracą wszyscy pozostali, po trochu z tego, co mają.'))
      + s('Co dają', w('Od 10%', 'nowe działania'), w(`Od ${V.progi.kontrakty}%`, `kontrakty w tym kraju tańsze o ${pr(V.kontrakty[25])}, nowe działania, część podatków kraju`), w(`Od ${V.progi.strefa}% (strefa wpływów)`, `+${l(V.punkty)} co turę do nagrody (przy ${R.zwyciestwo.strefaNagroda} wybierasz nagrodę), kraj liczy się do drogi „Hegemon”, kontrakty tańsze o ${pr(V.kontrakty[50])}, pierwszeństwo do złóż`), w(`Od ${V.progi.danina}%`, `pełna kontrola gospodarki kraju, kontrakty tańsze o ${pr(V.kontrakty[75])}`), w('100%', 'państwo satelickie bez wojny'))
      + s('Działania', w('Na turę', `${V.akcje.baza} i +1 za każde ${V.akcje.zaDyplomacje} poziomy siły dyplomacji, najwyżej ${V.akcje.max}`), w('Cena', 'rośnie z twoimi podatkami i z bogactwem kraju'), w('Duży / wielki program', `${l(V.skala.koszt[2])}× i ${l(V.skala.koszt[3])}× droższy, wpływy ×${l(V.skala.zysk[2])} i ×${l(V.skala.zysk[3])}`), w('Kraj szuka przeciwwagi', `gdy rywal ma co najmniej ${V.przeciwwaga.od}%, twoje wpływy rosną ×${l(V.przeciwwaga.razy)}`), w(`Opór od ${V.opor.od}%`, `wpływy rosną tam ×${l(V.opor.razy)}`))
      + s('Wpływy co turę', w('Ambasada / konsulat', `+${l(V.stale.ambasada)}% / +${l(V.stale.konsulat)}%`), w('Twoja firma / kopalnia', `+${l(V.stale.firma)}% / +${l(V.stale.kopalnia)}%`), w('Umowa handlowa', `+${l(V.stale.umowa)}%`), w('Kultura i media', `+${l(V.stale.kultura)}% za poziom (najwyżej ${V.kulturaMax})`), w('Bazy wojskowe', `+${l(V.stale.baza)}%`), w('Razem', `najwyżej +${l(V.stale.max)}%`), w('Bez stałej obecności', `−${l(V.zanik)}% na turę (nie dotyczy twojej strefy)`))
      + s('Satelita', p(`Kraj zostaje satelitą, dopóki masz w nim co najmniej ${V.progi.strefa}%. Rywale mogą go odbić swoimi działaniami, ale dają im one o ${pr(1 - V.kontrolaPatrona)} mniej. Po buncie albo uwolnieniu zostaje ci najwyżej ${V.poBuncie}%.`))
      + s('Napaść na mniejszy kraj', w('W tym kraju', 'tracisz wszystkie wpływy'), w('U jego sąsiadów', `wpływy −${V.wojna.sasiedzi}%, relacje −${V.wojna.relacje}`), w('Mocarstwo, które ma go w strefie', `relacje −${V.wojna.strefa}, może ci wypowiedzieć wojnę bez straty poparcia`), w('Twoje poparcie', `−${l(5 * V.wojna.poparcie)}% więcej niż zwykle`))
      + s('Mapa', p('Przycisk „Wpływy” na dole mapy koloruje kraje barwą mocarstwa, które w nich prowadzi. Paski dwóch barw oznaczają kraj sporny.')) };
    const Wk = V.wybory, Zk = V.zdarzenia, Nk = V.nacisk;
    T.wplywyKraje = { g: 'Wpływy', i: '👤', t: 'Wpływy: życie krajów', h: () =>
      s('Charakter kraju (stały)', Object.values(WP.CHARAKTERY).map(C => w(`${C.ikona} ${C.nazwa}`, [...Object.entries(C.grupy).map(([g, x]) => `${WP.GRUPY[g].replace(/^\S+ /, '').toLowerCase()} ×${M.liczba(x, 2)}`), ...Object.entries(C.akcje || {}).filter(([a]) => WP.akcje[a]).map(([a, x]) => `${WP.akcje[a].nazwa.toLowerCase()} ×${l(x)}`), C.nacisk ? `nacisk ×${l(C.nacisk)}` : ''].filter(Boolean).join(', '))).join(''))
      + s('Przywódca (zmienia się po wyborach i przewrotach)', Object.values(WP.PRZYWODCY).map(P => w(P.nazwa, P.opis)).join('') + w('Sprzyja ci', 'twoje wpływy ×1,2'))
      + s('Wybory', w('Co ile', `${Wk.co} tur, partie można wspierać przez ostatnie ${Wk.kampania} tury`), w('Głosy', 'obóz miejski i wiejski dzielą się według pieniędzy, które dostały partie; połowa twoich wpływów to dodatkowe głosy'), w('Wygrana', `+${Wk.wygrana}% wpływów i przywódca, który ci sprzyja`))
      + s('Wydarzenia', w('🙏 Prośba', `kto pierwszy pomoże, dostaje +${Zk.prosba}%`), w('🔥 Kryzys', `pomoc i działania wojskowe dają ×${Zk.kryzys}`), w('🚑 Katastrofa', `kolejne mocarstwa dostają +${Zk.katastrofa.join('%, +')}%`), w('Czas', `${Zk.czas} tury; nie zużywają działań`))
      + s('Nacisk i bunt', w('Rośnie', `+${Nk.dzialanie} za działanie mocarstwa, które ma co najmniej 25%, +${Nk.wrogie} za wrogie`), w('Spada', `${Nk.spada} na turę`), w('Bunt', `przy nacisku ${Nk.bunt} i ${Nk.obce}% obcych wpływów: ${pr(Nk.szansa)} szans co turę, prowadzący traci ${pr(Nk.strata)} swoich wpływów`), w('Ruch neutralnych', `${V.ruch.kraje} kraje regionu z naciskiem od ${V.ruch.nacisk}: na ${V.ruch.czas} tur wpływy ×${l(V.ruch.razy)}, a napaść na jeden psuje relacje ze wszystkimi`))
      + s('Pamięć kraju', p(`Od −${V.pamiec.max} do +${V.pamiec.max}. Pomoc ją podnosi, zdrada i napaść obniżają. Każdy punkt to ${pr(V.pamiec.zaPunkt)} wpływów więcej albo mniej. Kraj zapomina 1 punkt na ${V.pamiec.co} tur.`)) };
    const Vk = V.kontrola;
    T.kontrola = { g: 'Wpływy', i: '💼', t: 'Kontrola gospodarki kraju', h: () =>
      s('O co chodzi', p('Im większe masz wpływy w mniejszym kraju, tym więcej możesz z niego brać: część podatków, surowce, a nawet pieniądze ze skarbca. Ustawiasz to suwakami w oknie kraju. Wszystkie kraje naraz widać w oknie wpływów, w zakładce „Dochody”.'))
      + s('Poziomy', tab(['Wpływy', 'Poziom', 'Podatki do', 'Surowce do', 'Podatki bez sprzeciwu'], Vk.poziomy.map(x => [`od ${x.od}%`, x.nazwa, x.pod + '%', x.sur ? x.sur + '%' : 'brak', x.wolno + '%'])))
      + s('Sprzeciw kraju', p('Gdy bierzesz więcej, niż kraj znosi, twoje wpływy w nim co turę spadają.'), w('Podatki', `−${M.liczba(Vk.strata.podatki, 2)}% wpływów za każdy 1% ponad próg`), w('Surowce', `do ${Vk.wolnoSur}% bez sprzeciwu, dalej −${M.liczba(Vk.strata.surowce, 2)}% wpływów za każdy 1%`))
      + s('Transport surowców', w('Sąsiad', 'bez opłat'), w('Dalszy kraj', `drogą morską, przewóz kosztuje ${pr(Vk.przewoz)} ceny surowców`), w('Zablokowany szlak', 'dostawy z dalszych krajów stoją'), w('Eksport kraju', 'mniejszy o to, co wywozisz'))
      + s('Wyprowadzenie pieniędzy', w('Od', `${Vk.wyprowadz.od}% wpływów, raz na ${Vk.wyprowadz.co} tury`), w('Ile', `${pr(Vk.wyprowadz.czesc)} skarbca kraju`), w('Wykrycie', `${pr(Vk.wyprowadz.wykrycie)} szans, mniej z lepszym wywiadem`), w('Po wykryciu', `−${Vk.wyprowadz.strata}% wpływów, relacje −${Vk.wyprowadz.relacje}, pieniądze zostają u ciebie`)) };
    const Vg = V.gospodarka;
    T.wplywyGosp = { g: 'Wpływy', i: '🏦', t: 'Wpływy: gospodarka', h: () =>
      s('Pożyczka', w('Spłata', `po ${Vg.pozyczka.czas} turach, ${pr(Vg.pozyczka.splata)} szans, z odsetkami ${pr(Vg.pozyczka.odsetki)}`), w('Brak spłaty', `przejmujesz kopalnię (gdy kraj ma wolne złoże) albo port i +${Vg.pozyczka.zastaw}%`), w('Wykup długu', `cena ${l(Vg.wykup)}× długu; dług i zastaw przechodzą na ciebie`))
      + s('Stały dochód', w('Rynek zbytu', `podatki +${M.liczba(100 * Vg.zbyt.kraj, 1)}% za każdy kraj w strefie, najwyżej +${pr(Vg.zbyt.max)}`), w('Wspólna waluta', `${pr(Vg.waluta.podatki)} podatków kraju; kończy się poniżej ${Vg.waluta.min}% wpływów`), w('Specjalna strefa', `${pr(Vg.sse.podatki)} podatków kraju i ${M.kasa(Vg.sse.firma)} za każdą twoją firmę`))
      + s('Paliwa', w('Przez', `${Vg.paliwa.czas} tur`), w('Zależność', `twoje wpływy ×${l(Vg.paliwa.moje)}, rywali ×${M.liczba(Vg.paliwa.inni, 2)}`))
      + s('Przetargi', w('Oferty', `ukryte, od ${M.kasa(Vg.przetarg.min)}; przegrani dostają pieniądze z powrotem`), w('Wygrywa', 'najwyższa oferta; twoje wpływy w kraju ją podnoszą (20% wpływów = +10%)'), w('Nagroda', `+${Vg.przetarg.wplywy}% wpływów i firma`))
      + s('Przeciw rywalowi', w('Wojna cenowa', `rywal −${Vg.cenowa.strata}%, ${pr(Vg.cenowa.firma)} szans, że zamknie firmę`), w('Nacjonalizacja', `w następnej turze rywal traci firmy i kopalnie, dostaje ${pr(Vg.nacjonalizacja.zwrot)} ich wartości i ma −${Vg.nacjonalizacja.strata}%`), w('Obrona', 'zagrożone mocarstwo może ją zatrzymać odszkodowaniem'), w('Afera firmy', `zdarza się losowo; rywal może ją nagłośnić: właściciel −${Vg.afera.strata}%, rywal +${Vg.afera.zysk}%`))
      + s('Wyłączność', w('Przez', `${Vg.wylacznosc} tur nikt inny nie podpisze tam nowego kontraktu ani nie kupi kopalni`)) };
    const Vp = V.polityka;
    T.wplywyPol = { g: 'Wpływy', i: '🏛️', t: 'Wpływy: polityka i tajne', h: () =>
      s('Ministrowie (od 25%)', Object.values(WP.MINISTROWIE).map(X => w(`${X.ikona} ${X.nazwa}`, X.opis)).join('') + w('Każdy', `+${l(Vp.minister.stale)}% co turę; odchodzi po zmianie władzy, rywal może go przebić`))
      + s('Referendum (od 50%)', Object.values(WP.REFERENDA).map(X => w(X.nazwa.replace('Referendum: ', ''), X.opis)).join('') + w('Szansa', `${pr(Vp.referendum.szansa)} + ${M.liczba(100 * Vp.referendum.zaWplywy, 1)}% za każdy 1% wpływów, pamięć kraju`) + w('Przegrane', `−${Vp.referendum.strata}% wpływów`))
      + s('Zamach stanu (od 25%)', w('Szansa', `${pr(Vp.zamach.szansa)} + 0,5% za każdy 1% wpływów i 2% za poziom wywiadu, najwyżej ${pr(Vp.zamach.max)}`), w('Udany', `rywale tracą połowę wpływów, ty +${V.przewrot}%`), w('Nieudany', `−${Vp.zamach.strata}% wpływów, gorsze relacje, zła pamięć`))
      + s('Gwarancja bezpieczeństwa', w('Napaść na kraj', `masz ${Vp.gwarancja.czas} tury, żeby wypowiedzieć wojnę napastnikowi (bez straty poparcia)`), w('Dotrzymana', `+${Vp.gwarancja.nagroda}%`), w('Złamana', `−${Vp.gwarancja.strata}% i −${Vp.gwarancja.sasiedzi}% u sąsiadów`))
      + s('Doradcy i studia', w('Doradcy', `+${l(Vp.doradcy.stale)}% co turę przez ${Vp.doradcy.czas} tury; po zmianie władzy ${pr(Vp.doradcy.porwanie)} szans na porwanie`), w('Okup', `w ciągu ${Vp.doradcy.okup} tur albo −${Vp.doradcy.strata}%`), w('Studia', `po ${Vp.studia.czas} turach +${Vp.studia.zysk}%`))
      + s('Licytacja', p(`Kraj sporny może zagrać na dwa fronty: czeka na oferty dwóch najsilniejszych mocarstw i zatrzymuje pieniądze obu. Wyższa oferta +${Vp.licytacja.wygrana}%, niższa −${Vp.licytacja.strata}%, a gdy nikt nic nie da, oboje −${Vp.licytacja.nikt}%.`))
      + s('Wymiana wpływów', p('Dwa mocarstwa wychodzą z dwóch krajów. Partner dostaje połowę wpływów, z których rezygnujesz.'))
      + s('Rząd na uchodźstwie', p(`W kraju ze strefy rywala: przez ${Vp.uchodzstwo.czas} tur ty +${l(Vp.uchodzstwo.moje)}%, on −${l(Vp.uchodzstwo.lider)}% co turę.`))
      + s('Tajne przeciw rywalowi', w('Kampania', `−${Vp.kampania.strata}%, wykrycie ${pr(Vp.kampania.wykrycie)}`), w('Kompromaty', `${pr(Vp.kompromat.szansa)} szans: −${Vp.kompromat.strata}% w najwyżej ${Vp.kompromat.kraje} krajach`)) };
    const Vw = V.wojsko;
    T.wplywyWoj = { g: 'Wpływy', i: '🚨', t: 'Wpływy: wojsko i kryzysy', h: () =>
      s('Kryzys między mocarstwami', p('Żądasz, żeby rywal wyszedł z kraju. Strony na zmianę ustępują albo podbijają stawkę.'), w('Kiedy', `od tury ${Vw.kryzys.od}, obie strony mają co najmniej ${Vw.kryzys.min}% wpływów`), w('Ustąpienie', `−${Vw.kryzys.strata}% wpływów, druga strona +${Vw.kryzys.zysk}%`), w('Podbicie', 'coraz droższe, psuje relacje'), w(`Po ${Vw.kryzys.podbicia} podbiciach`, 'wojna między mocarstwami'), w('Brak odpowiedzi', `po ${Vw.kryzys.czas} turach to ustąpienie`))
      + s('Wojna zastępcza', w('Warunek', `obie strony mają co najmniej ${Vw.zastepcza.min}%`), w('Front', `wsparcie przesuwa go o ${Vw.zastepcza.wsparcie}, najemnicy o ${Vw.zastepcza.najemnicy}; pomaga też przewaga wpływów`), w('Wygrana', `+${Vw.zastepcza.wygrana}% i przychylny przywódca; przegrany traci ${pr(Vw.zastepcza.przegrana)} swoich wpływów`), w(`Po ${Vw.zastepcza.czas} turach`, 'bez zwycięzcy kraj się dzieli'))
      + s('Kraj podzielony', w('Wpływy', `po ${Vw.podzial.udzial}% dla obu stron, rosną ×${l(Vw.podzial.razy)}`), w('Nagroda za strefę', 'liczy się po połowie dla każdej strony'), w('Koniec', `gdy ktoś zdobędzie 50% albo po ${Vw.podzial.czas} turach`))
      + s('Obecność', w('Baza wojskowa', `jedno miejsce w kraju; cudzą wyprzesz od 50% wpływów (właściciel −${Vw.baza.strata}%)`), w('Misja pokojowa', `tylko w kryzysie: +${l(Vw.misja.stale)}% co turę, ${pr(Vw.misja.ryzyko)} szans na straty`), w('Strefa zakazu lotów', `${Vw.zakaz.czas} tury bez działań wojskowych rywali; potrzeba samolotów`), w('Pokaz siły', `wspólna granica albo morze; nacisk +${Vw.pokaz.nacisk}`), w('Najemnicy', `rywal −${Vw.najemnicy.strata}%, wykrycie ${pr(Vw.najemnicy.wykrycie)}`)) };
    const Vs = V.swiat;
    T.wplywySwiat = { g: 'Wpływy', i: '🌍', t: 'Wpływy: świat', h: () =>
      s('Napięcie na świecie', w('Rośnie', `wojna mocarstw +${Vs.napiecie.wojna}, wojna z mniejszym krajem +${Vs.napiecie.wojnaMaly}, kryzysy, wrogie działania`), w('Spada', `co turę o ${Vs.napiecie.spada} i ${pr(Vs.napiecie.czesc)} tego, co jest`), w(`Od ${Vs.napiecie.prog[0]}`, `działania +${Math.round(100 * (Vs.napiecie.ceny[0] - 1))}%, kontrakty +${Math.round(100 * (Vs.napiecie.kontrakty[0] - 1))}%, wojna między mocarstwami kosztuje mniej poparcia`), w(`Od ${Vs.napiecie.prog[1]}`, `działania +${Math.round(100 * (Vs.napiecie.ceny[1] - 1))}%, kontrakty +${Math.round(100 * (Vs.napiecie.kontrakty[1] - 1))}%`))
      + s('Głosowania', w('Co ile', `${Vs.glosowanie.co} tur, głosy przez ${Vs.glosowanie.czas} tury`), w('Siła głosu', '1 i +1 za każdy kraj w strefie'), Object.values(WP.TEMATY).map(X => w(X.nazwa, X.opis)).join(''), w('Uchwała działa', `${Vs.glosowanie.trwa} tur`))
      + s('Przewaga w regionie', w('Warunek', `najwięcej krajów w strefie: co najmniej ${pr(Vs.region.udzial)} regionu i ${Vs.region.min} kraje`), w('Nagroda', `podatki +${pr(Vs.region.podatki)} i +${l(Vs.region.punkty)} punktu co turę`))
      + s('Bloki', w('Założenie', `najwyżej ${Vs.blok.max} na świecie; mocarstwo może być w jednym`), w('Kraje', `przyjmujesz je od 50% wpływów; członkowie ×${M.liczba(Vs.blok.swoi, 2)}, obcy ×${M.liczba(Vs.blok.obcy, 2)}`), w('Napaść na kraj bloku', `wszyscy członkowie dostają powód do wojny, relacje −${Vs.blok.relacje}`))
      + s('Tajna umowa o podziale', w('Treść', `jeden kraj dla ciebie, drugi dla partnera, na ${Vs.podzial.czas} tur`), w('Złamanie', `działanie w kraju partnera: relacje −${Vs.podzial.relacje}, z innymi mocarstwami −${Vs.podzial.opinia}, −${Vs.podzial.strata}% w twoim kraju z umowy`))
      + s('Konferencja światowa', p(`Co ${Vs.konferencja.co} tur licytacja o ${Vs.konferencja.kraje} kraje naraz (zakładka „Przetargi”). Wygrana: +${Vs.konferencja.wplywy}%.`))
      + s('Prestiż', ['wystawa', 'igrzyska', 'kosmos'].map(co => w(M.PRESTIZ[co].nazwa, `+${Vs.prestiz[co].zysk}% w ${Vs.prestiz[co].kraje} krajach${Vs.prestiz[co].technologia ? `, technologia od poziomu ${Vs.prestiz[co].technologia}` : ''}`)).join('') + w('Kto pierwszy', `potem nikt nie zrobi tego przez ${Vs.prestiz.co} tur`)) };
    T.wplywyAkcje = { g: 'Wpływy', i: '🧰', t: 'Wpływy: lista działań', h: () =>
      Object.entries(WP.GRUPY).filter(([g]) => Object.values(WP.akcje).some(A => A.grupa === g)).map(([g, nazwa]) => s(nazwa, tab(['Działanie', 'Od', 'Wpływy', 'Co robi'], Object.values(WP.akcje).filter(A => A.grupa === g).sort((a, b) => (a.prog || 0) - (b.prog || 0)).map(A => [`${A.ikona} <b>${esc(A.nazwa)}</b>`, (A.prog || 0) + '%', typeof A.zysk === 'number' && A.zysk ? `${A.zysk > 0 ? '+' : '−'}${l(Math.abs(A.zysk))}%` : '–', esc(A.opis || '')])))).join('') };

    // ---------------------------------------------------------------- Podstawy
    T.start = { g: 'Podstawy', i: '🏁', t: 'Cel gry i start', h: () =>
      s('Cel', p(`Wygrywa państwo, które pierwsze przejdzie do końca jedną z <b>dróg do zwycięstwa</b>. Wszystkie drogi są zawsze dostępne, a postęp widać pod przyciskiem „Zwycięstwo” u góry. Przy kilku graczach wygrywa też ten, kto przetrwa jako ostatni. Jedna tura to jeden kwartał.`))
      + s('Każde państwo zaczyna tak samo', w('Wojsko', '250 tys. żołnierzy, bez czołgów, samolotów i okrętów'), w('Wywiad', '500 agentów i 1000 funkcjonariuszy kontrwywiadu'), w('Gospodarka', `${R.gospodarka.firmy} firm i ${R.gospodarka.warsztaty} warsztaty`), w('Nauka i dyplomacja', '50 tys. naukowców, 50 placówek dyplomatycznych'), w('Poparcie', '50%, bez afer i obcych siatek'), w('Skarbiec', kasa(R.skarbStart)), w('Port', 'nie ma go nikt – trzeba go zbudować'))
      + s('Czym państwa się różnią', p('Mocarstwa mają dwa stałe bonusy i jedną zdolność specjalną. Widać je przy wyborze państwa i w panelu po lewej. Do tego przed grą losujesz kartę albo wydajesz żetony.'))
      + s('Pokój na start', p(`Przez pierwsze ${tur(R.pokojStart)} nikt nie może wypowiedzieć wojny.`))
      + s('Ochrona na start', p('Przez pierwsze tury nikt nie wypowie ci wojny, choć inne wrogie działania są możliwe. Ochrona kończy się od razu, gdy sam wypowiesz wojnę.'), Object.values(R.poziomy).map(x => w('Poziom ' + x.nazwa.toLowerCase(), tur(x.ochrona).replace('turę', 'tura'))).join('')) };
    T.trudnosc = { g: 'Podstawy', i: '🎚️', t: 'Poziom trudności', h: () => {
      const zm = x => (x === 1 ? 'bez zmian' : (x > 1 ? '+' : '−') + pr(Math.abs(x - 1))), P = Object.values(R.poziomy);
      return s('Poziom trudności', tab(['', ...P.map(x => esc(x.nazwa))], [['Twoje koszty', ...P.map(x => zm(x.ceny))], ['Pieniądze na start', ...P.map(x => zm(x.skarb))], ['Poparcie', ...P.map(x => (x.poparcie ? (x.poparcie > 0 ? '+' : '−') + Math.abs(5 * x.poparcie) + '%' : 'bez zmian'))],
          ['Katastrofy w kraju', ...P.map(x => zm(x.katastrofy))], ['Kryzysy światowe', ...P.map(x => zm(x.kryzysy))], ['Koszty rywali', ...P.map(x => zm(x.rywaleCeny))], ['Ochrona na start', ...P.map(x => tur(x.ochrona))]]))
        + s('Zachowanie rywali', p('To osobny wybór. Decyduje, jak często komputer zaczyna wojny.'), Object.values(R.trudnosc).map(x => w(esc(x.nazwa), esc(x.opis))).join(''))
        + s('Jak gra komputer', p('Mocarstwa komputera same rozbudowują firmy i miasta, budują kopalnie i fabryki, zbroją się i zdobywają wpływy. Poziom trudności decyduje, jak dobrze im to idzie.'), tab(['', ...P.map(x => esc(x.nazwa))], [['Część dochodu na wojsko', ...P.map((x, i) => pr(Object.values(R.komputer)[i].wojsko))], ['Część dochodu na wpływy', ...P.map((x, i) => pr(Object.values(R.komputer)[i].wplywy))], ['Najwięcej inwestycji na turę', ...P.map((x, i) => Object.values(R.komputer)[i].krokow)], ['Technologia wojska', ...P.map((x, i) => `+1 co ${l(Object.values(R.komputer)[i].tech[0])} tur`)], ['Atakuje lidera wyścigu', ...P.map((x, i) => (Object.values(R.komputer)[i].atak ? Object.values(R.komputer)[i].atak < 1 ? 'czasem' : 'często' : 'nie'))]])); } };
    T.wygoda = { g: 'Podstawy', i: '💡', t: 'Doradca, automaty i skróty', h: () =>
      s('Doradca', p('Karta w prawym dolnym rogu. Pokazuje trzy najważniejsze sprawy na tę turę. Kliknięcie otwiera właściwe okno.'))
      + s('Cofanie', p('„↩ Cofnij” wraca do stanu sprzed ostatniego ruchu, do 8 ruchów wstecz w tej samej turze. Nie da się cofnąć ruchu z losowaniem (atak, zwiad, śledztwo, operacja) ani niczego przed nim.'))
      + s('Automaty', w('Odnawiaj kontrakty', `ten sam dostawca i ilość, gdy cena wzrosła najwyżej o ${pr(R.automaty.drozej - 1)}; w innym razie szuka nowego dostawcy`), w('Trzymaj zapas', 'gdy zapasu jest za mało, automat podpisuje najtańszy kontrakt na 4 tury'), w('Kiedy działają', 'na początku twojej tury'))
      + s('Prognoza', p(`Kliknij skarbiec u góry. Zobaczysz pieniądze i surowce na ${R.prognoza.tury} tur, jeśli nic nie zmienisz.`))
      + s('Rozbudowa hurtem', p('Sklep → Moje budynki. Rozbudowuje najtańsze budynki, dopóki starcza pieniędzy i surowców, każdy o jeden poziom.'))
      + s('Samouczek i tryb prosty', w('Kroki', `${M.SAMOUCZEK.length}, najwyżej jeden na turę, każdy +${kasa(R.samouczek.nagroda)}`), w('Dyplomacja', `od tury ${R.prosty.dyplomacja}`), w('Wojsko i wpływy', `od tury ${R.prosty.wojsko} (wojsko wcześniej, gdy trwa wojna)`), w('Ranking', `od tury ${R.prosty.ranking}`), w('Arsenał', `od tury ${R.prosty.arsenal}`), p('Wszystkie przyciski odkryjesz od razu w menu.'))
      + s('Skróty', p('Naciśnij <b>?</b>, aby zobaczyć listę klawiszy.')) };
    T.tura = { g: 'Podstawy', i: '🔄', t: 'Co dzieje się w turze', h: () =>
      s('Na początku twojej tury', w('Wpływy', 'podatki, dochody ze zdolności, cła za przewóz przez twój kraj'), w('Wydobycie i zużycie', 'kopalnie dają surowce, obywatele i wojsko je zużywają'), w('Dostawy', 'docierają zamówione surowce, idą następne dostawy z kontraktów'), w('Budowy i sprzęt', 'kończą się budowy, fabryki oddają gotowy sprzęt'), w('Działy państwa', 'rosną dzięki uczelniom, szkołom i ambasadom'))
      + s('Na końcu tury wszystkich państw', w('Fronty', 'przesuwają się same w stronę silniejszego'), w('Wydarzenia', 'możliwe katastrofy i dobre wydarzenia'))
      + s('Raport tury', p('Otwiera się sam na początku tury. Wrócisz do niego przyciskiem <b>„Raport tury”</b> w prawym dolnym rogu. Na dole raportu jest też historia wcześniejszych wydarzeń.')) };
    T.karty = { g: 'Podstawy', i: '🎴', t: 'Karty i żetony przed grą', h: () => {
      const Z = R.zetony, K = R.karty;
      return s('Wybierasz jedno z dwojga', w('Karta', 'jedna z pięciu zakrytych: 2 mają same plusy, 3 są mieszane'), w('Żetony', `gra losuje ${Z.bonusy} bonusów, a ty rozdzielasz na nie ${Z.ile} żetonów`))
        + s('Karta „same plusy”', p('Bez żadnych minusów. Też może mieć dodatki:'), K.dodatkiPlusy.map((x, i) => w(i ? `${i} ${i === 1 ? 'dodatek' : 'dodatki'}` : 'bez dodatków', pr(x))).join(''))
        + s('Karta mieszana', p(`Ma większe plusy, małe minusy (najwyżej −${K.strata}) i najwyżej ${K.afery} aferę oraz ${K.afery} obcą siatkę. Może mieć do 3 dodatków:`),
          K.dodatki.map((x, i) => w(i ? `${i} ${i === 1 ? 'dodatek' : 'dodatki'}` : 'bez dodatków', pr(x))).join(''),
          tab(['Dodatek', 'Co daje'], Object.values(M.DODATKI_KART).map(D => [`${D.ikona} <b>${esc(D.nazwa)}</b>`, esc(D.opis)])))
        + s('Żetony krok po kroku', w('1. Zestaw', `${Z.bonusy} różnych bonusów z jednej puli: działy państwa i bonusy specjalne razem`), w('2. Inny zestaw', `kosztuje ${Z.przelosowanie} żetonów`), w('3. Stawki', `rozdzielasz ${Z.ile} żetonów – im więcej na bonus, tym większa szansa na duży plus`), w('4. Losowanie', 'każdy bonus losuje się osobno; najgorszy wynik to mały plus'), w('Niewydane żetony', `${kasa(Z.kasa)} za każdy`))
        + s('Szanse według stawki', tab(['Stawka', ...Z.nazwy], [0, 10, 20, 40, 60, 100].map(x => [`<b>${x}</b>`, ...M.szanseZetonow(x).map(y => pr(y))])))
        + s('Ile daje wynik w dziale państwa', tab(['Dział (kroki)', ...Z.nazwy], Object.entries(Z.dzial).map(([k, v]) => [esc(M.DZIALY[k].nazwa), ...v.map(x => '+' + x)])),
          p(`Jeden krok to na przykład 50 tys. żołnierzy, 100 agentów, ${krok('technologia')} tys. naukowców, 5% poparcia albo ${R.gospodarka.firmyZaKrok} firma.`))
        + s('Bonusy specjalne', p('Działają przez całą grę. Dostaniesz je z żetonów, a słabsze wersje kilku z nich także jako dodatek do karty.'),
          tab(['Bonus', 'Co robi', ...Z.nazwy], Object.values(M.PREMIE).filter(P => P.wartosci).map(P => [`${P.ikona} <b>${esc(P.nazwa)}</b>`, esc(P.opis), ...P.wartosci.map(v => (v ? `${v > 0 ? '+' : '−'}${pr(Math.abs(v))}` : '–'))])));
    } };
    T.zwyciestwo = { g: 'Podstawy', i: '🏆', t: 'Drogi do zwycięstwa', h: () => {
      const D = R.zwyciestwo, G = M.DROGI, rok = UI.stan ? [M.epoka(UI.stan)] : ['2026', '1936'], ile = (X, f) => (UI.stan ? f(M.progDrogi(UI.stan, X, X === D.hegemon ? 'hegemon' : X === D.gospodarka ? 'gospodarka' : X === D.przywodca.kworum ? 'kworum' : X === R.drogi.imperium ? 'imperium' : 'monopol')) : rok.map(x => `${f(X[x])} (${x})`).join(', ')), P = D.przywodca, S = D.nauka, Q = R.drogi, B = Q.bankier, C = Q.cien;
      return s('Zasady', p('Wygrywa mocarstwo, które pierwsze przejdzie do końca jedną drogę. Potem możesz grać dalej, ale drugiego zwycięzcy już nie będzie. Po apokalipsie gra zawsze się kończy.'))
        + s('Drogi', w(`${G.hegemon.ikona} ${G.hegemon.nazwa}`, `${ile(D.hegemon, pr)} mniejszych krajów w strefie wpływów albo jako satelity, przez ${tur(D.hegemon.tury)}`),
          w(`${G.gospodarka.ikona} ${G.gospodarka.nazwa}`, `${ile(D.gospodarka, pr1)} PKB świata przez ${tur(D.gospodarka.tury)}`),
          w(`${G.nauka.ikona} ${G.nauka.nazwa}`, 'pięć etapów programu kosmicznego'),
          w(`${G.przywodca.ikona} ${G.przywodca.nazwa}`, 'wygrane wybory światowe'),
          w(`${G.imperium.ikona} ${G.imperium.nazwa}`, `${ile(Q.imperium, String)} punktów imperium przez ${tur(Q.imperium.tury)}`), w(`${G.monopol.ikona} ${G.monopol.nazwa}`, `${pr(Q.monopol.prog)} światowego wydobycia kilku surowców: ${ile(Q.monopol.surowce, String)}, przez ${tur(Q.monopol.tury)}`),
          w(`${G.bankier.ikona} ${G.bankier.nazwa}`, `${pr(Q.bankier.prog)} pozostałych mocarstw spłaca twój kredyt przez ${tur(Q.bankier.tury)}`), w(`${G.cien.ikona} ${G.cien.nazwa}`, `twoi ludzie na poziomie 3 w rządach ${Q.cien.ile} mocarstw przez ${tur(Q.cien.tury)}; droga tajna`),
          w(`${G.blok.ikona} ${G.blok.nazwa}`, `co najmniej ${Q.blok.min} mocarstwa w bloku, dużo krajów w ich strefach i pokój z mocarstwami przez ${tur(Q.blok.tury)}; wygrywają wszyscy członkowie`),
          G.odkrywca ? w(`${G.odkrywca.ikona} ${G.odkrywca.nazwa}`, `placówka w każdym obszarze ekspansji i pierwsze miejsce w co najmniej połowie z nich, przez ${tur(R.ekspansja.odkrywca.tury)}`) : '',
          w(`${G.apokalipsa.ikona} ${G.apokalipsa.nazwa}`, 'zegar zagłady do 100 i 5 tur odliczania; droga tajna'))
        + s('Wielki program', p(`Można zacząć od tury ${S.od}. Każdy etap płaci się w ratach co turę; bez pieniędzy prace stoją.`),
          tab(['Etap', ...(UI.stan ? ['Co powstaje'] : rok), 'Tury', 'Technologia wojska', 'Laboratoria'], S.tury.map((x, i) => [i + 1, ...rok.map(e => esc(M.ETAPY_PROGRAMU[e][i])), x, S.tw[i], S.lab[i]])), p(`Rywale mogą sabotować trwający etap: opóźnienie ${S.sabotaz.tury} tury, najwyżej ${S.sabotaz.max} razy w jednym etapie.`))
        + s('Wybory przywódcy świata', w('Kiedy', `od tury ${P.od}, co ${P.co} tur; kandydować można przez ${P.czas} tury przed głosowaniem`), w('Wygrana', `${pr(P.prog)} oddanych głosów i głosy ${ile(P.kworum, pr)} całego świata; gdy nikt nie ma ${pr(P.prog)}, od razu jest druga tura między dwoma najlepszymi`), w('Mniejszy kraj', `1 głos: dla kandydata, który ma tam ${P.wplyw}% wpływów albo relacje ${P.relMale}`), w('Mocarstwo', `${P.mocarstwo} głosy: relacje co najmniej ${P.relMoc}, sojusz albo wspólny blok`), w('Przeciw', `relacje ${P.przeciw} i gorsze; pozostali się wstrzymują`), w('Obietnice', `+${P.obietnice.relacje} relacji z ${P.obietnice.kraje} niezdecydowanymi krajami, do ${P.obietnice.max} razy`))
        + s('Imperium', w('Mocarstwo', `${Q.imperium.mocarstwo} punkty`), w('Mniejszy kraj', '1 punkt'), w('Co się liczy', `satelity i państwa, w których zajmujesz co najmniej ${pr(Q.imperium.ziemia)} ziem`))
        + s('Monopol', p('Liczy się wydobycie twoje, twoich satelitów i krajów z twojej strefy wpływów. Surowce mogą być dowolne. Złoża krajów pokazuje okno Kontrakty.'))
        + s('Bankier świata', w('Kredyt', `${pr(B.kwota)} dochodu dłużnika; zwraca ${pr(1 + B.odsetki)} w ${B.czas} ratach`), w('Nowe kredyty', `od tury ${B.od}, jeden co ${B.co} tury`), w('Limit', `mocarstwo spłaca naraz najwyżej ${B.max} kredyty`), w('Zgoda', `relacje co najmniej ${B.minRel}; gdy bankier jest blisko wygranej – co najmniej 10`), w('Wcześniejsza spłata', 'dłużnik może oddać całość w każdej chwili'), w('Wojna', 'kasuje kredyt'))
        + s('Rząd cieni', w('Próby', `od tury ${C.od}, ${C.proby === 1 ? 'jedna' : `najwyżej ${C.proby}`} na turę`), w('Szansa', 'twój wywiad przeciw kontrwywiadowi celu; każdy poziom jest trudniejszy'), w('Wpadka', `relacje −${C.relacje}, poziom niżej, ślad; po ${C.slady} śladach wie cały świat`), w('Poziom 3', 'pełny wgląd w państwo'), w('Co turę', `${pr(C.rozpad)} szans, że twój człowiek straci stanowisko`), w('Czystka u siebie', `usuwa po jednym poziomie obcych ludzi, co ${C.czystka.przerwa} tury`))
        + (G.odkrywca ? s('Odkrywca', w('Które obszary', 'wszystkie, które są w tym scenariuszu w oknie „Ekspansja”'), w('Pierwsze miejsce', `największa suma prowadzonych sektorów, co najmniej ${UI.stan ? l(R.ekspansja.odkrywca.min[M.epoka(UI.stan)]) : rok.map(x => `${R.ekspansja.odkrywca.min[x]} (${x})`).join(', ')}, a w małych obszarach co najmniej połowa sektorów; przy remisie nie ma go nikt`), w('Siła sektora', [1, 2, 3].map(i => `poziom ${i}: ${l(R.ekspansja.moc[i], 1)}`).join(', ')), w('Kiedy', `liczy się od tury ${R.ekspansja.odkrywca.od}`), w('Wyprawy polarne', 'wystarczy udana wyprawa'), w('Kosmos', 'liczą się także satelity')) : '')
        + s('Blok', w('Mocarstwa', `co najmniej ${Q.blok.min}`), w('Kraje razem', `jak u Hegemona i o ${pr(Q.blok.dodatek)} więcej za każdego następnego członka`), w('Pokój', 'żaden członek nie walczy z innym mocarstwem'))
        + s('Wyścig', w('Co widać', 'postęp wszystkich mocarstw; tajne drogi dopiero po wykryciu albo od progu alarmu'), w(`Alarm od ${pr(D.alarm)}`, `każde mocarstwo spoza sojuszu i bloku traci do lidera ${D.alarmRelacje} relacji na turę, a komputer mu przeszkadza`)); } };
    T.zadania = { g: 'Podstawy', i: '🎯', t: 'Zadania i nagrody', h: () =>
      s('Zasady', w('Zadania główne', `${R.zadania.glowne} – duża nagroda`), w('Małe zadania', `${R.zadania.male} – zwykła nagroda`), w('Zadania wojskowe', `co najmniej ${R.zadania.wojskowe} z małych`), w('Zaliczanie', 'samo, gdy tylko spełnisz warunek'), w('Strefa wpływów', `co ${R.zwyciestwo.strefaNagroda} punktów strefy – zwykła nagroda`))
      + s('Nagrody', p('Za każde zadanie wybierasz jedną z trzech wylosowanych nagród: pieniądze, surowce, ochotników, naukę, agentów, poparcie, wpływy albo relacje. Czeka, aż ją wybierzesz.'))
      + s('Wymiana', p(`Małe zadanie można wymienić na inne. Pierwsza wymiana kosztuje ${kasa(R.zadania.wymiana)}, każda następna o ${pr(R.zadania.wzrost - 1)} więcej. Nowych zadań nie ma.`)) };
    T.potega = { g: 'Podstawy', i: '⭐', t: 'Potęga i ranking', h: () =>
      s('Punkty potęgi', w('Krok rozwoju działu', '+1 (np. +50 tys. żołnierzy albo +10 mld $ PKB)'), w('Krok korupcji albo obcych siatek agentów', '−1'), w('Komplet własnych ziem', '+10'), w('Duży / mały budynek', `+1 / +0,5 (razem najwyżej ${R.potegaBudynkiMax})`), w('Umowa handlowa', '+2'), w('Państwo satelickie', `+${R.satelita.potega}`))
      + s('Kto wygrywa', p('Potęga tylko pokazuje siłę państwa. Wygrywa się jedną z dróg do zwycięstwa.'))
      + s('Skąd liczby innych państw', p('Tylko z raportów zwiadu. Znak ≈ oznacza, że liczba może się mylić o 10–20%, a „?” – że nie masz raportu.')) };
    T.scenariusze = { g: 'Podstawy', i: '🗺️', t: 'Scenariusze', h: () => { const l = Object.values(window.SCENARIUSZE).sort((a, b) => a.rok - b.rok || (a.id < b.id ? -1 : 1));
      return s('Do wyboru', l.map(x => p(`<b>${esc(x.nazwa)}</b> (mocarstwa: ${x.grywalne.length}, państwa: ${Object.keys(x.narody).length}). ${esc(x.opis)}`)).join(''))
        + s('Start', w('Równy start', 'wszystkie scenariusze poza historycznym 1936'), w('Historyczny 1936', 'prawdziwe sojusze, relacje, siły i wojna'))
        + s('Wydarzenia z datami', p('Scenariusze 1914, 1945 i 1962 oraz historyczny 1936 mają wydarzenia w prawdziwym czasie. Listę znajdziesz w temacie „Wydarzenia z epoki”, gdy gra już trwa.')); } };
    T.oprawa = { g: 'Podstawy', i: '🎬', t: 'Gazeta, film i osiągnięcia', h: () =>
      s('Gazeta świata', p('Wychodzi co turę. Otworzysz ją z raportu tury, z menu albo klawiszem B. Wszystkie wiadomości są prawdziwe, tylko komentarze i ogłoszenia są żartem.'))
      + s('Film z partii', p('Pokazuje na mapie, jak zmieniały się granice, wpływy i wojny, tura po turze. Otworzysz go w „Zwycięstwo → Historia” albo po zakończeniu gry. Spacja zatrzymuje film, Esc go zamyka. W starszych zapisach film zaczyna się od tury, w której gra dostała tę nowość.'))
      + s('Osiągnięcia', p(`Jest ich ${M.OSIAGNIECIA.length}. Zostają w tej przeglądarce i liczą się razem ze wszystkich partii. Nie dają premii w grze.`)) };
    T.dzwiek = { g: 'Podstawy', i: '🔊', t: 'Dźwięk i ruch na mapie', h: () =>
      s('Dźwięk', p('Głośność dźwięków i muzyki ustawisz w menu → „Dźwięk i ruch”. Klawisz V włącza i wyłącza dźwięk. Muzyka zmienia się, gdy twoje państwo jest w wojnie.'))
      + s('Ruch na mapie', w('Statki', 'pływają po otwartych szlakach, zablokowany szlak jest pusty') + w('Kolorowe kropki', 'towar z twoich kontraktów, kolor to surowiec') + w('Pociągi', 'jeżdżą między twoimi miastami, gdy masz kolej') + w('Samoloty i wybuchy', 'miejsca trwających wojen') + p('Ruch to tylko obraz, nie zmienia wyników gry. Wyłącz go, gdy komputer działa wolno.')) };
    T.czas = { g: 'Podstawy', i: '⏱', t: 'Licznik czasu', h: () => s('Jak liczy', p('Zegar na górnym pasku pokazuje czas całej partii i czas tej tury. Łączny czas zobaczysz też na końcu partii.'), w('Kiedy staje', 'po 10 sekundach bez ruchu myszki, klawiszy i dotyku oraz gdy karta jest schowana'), w('Zapis', 'razem z grą')) };
    T.zapis = { g: 'Podstawy', i: '💾', t: 'Zapis gry', h: () => s('Jak to działa', p('Gra zapisuje się sama po każdej turze w tej przeglądarce. Do tego możesz mieć 12 własnych zapisów: Menu → Zapisy gry. Plik zapisu to kopia zapasowa. Możesz nim też przenieść grę na inny komputer.')) };
    T.wydarzenia = { g: 'Podstawy', i: '🌍', t: 'Katastrofy i dobre wydarzenia', h: () =>
      s('Kryzysy światowe', p(`Od 3. tury jest ${pr(R.katastrofy.globalna)} szansy na turę. Naraz trwa jeden kryzys – kliknij jego pasek u góry, aby zobaczyć szczegóły.`), tab(['Kryzys', 'Skutek', 'Trwa'], Object.values(M.KATASTROFY.globalne).map(K => [`<b>${esc(K.nazwa)}</b>`, esc(K.opis), tur(K.tury)])))
      + s('Katastrofy w twoim kraju', p(`Szansa ${pr(R.katastrofy.lokalna)} na turę.`), w('Trzęsienie ziemi', 'niszczy budynek'), w('Huragan', 'zabiera połowę zapasu dwóch surowców'), w('Powódź', '−10% skarbca i −1% poparcia'), w('Tornado', 'niszczy jedną budowę (gdy żadnej nie ma: −5% skarbca)'), w('Susza', '−6% skarbca'), w('Epidemia', '−5% poparcia'))
      + s('Dobre wydarzenia', p(`Szansa ${pr(R.szczescie)} na turę.`), w('Nowe złoże', '+6 000 t surowca'), w('Boom eksportowy', 'dodatkowo 60% podatków z tury'), w('Przełom naukowy', '+4 tys. naukowców'), w('Fala entuzjazmu', '+3% poparcia'), w('Ochotnicy', '+20 tys. żołnierzy')) };
    T.mapa = { g: 'Podstawy', i: '🗺️', t: 'Mapa i przyciski', h: () =>
      s('Mapa', w('Najechanie na symbol', 'nazwa'), w('Kliknięcie symbolu', 'opis i przyciski'), w('Kliknięcie państwa', 'jego panel po lewej'), w('Legenda (lewy dolny róg)', 'spis symboli'), w('Podkład', 'zmienia wygląd mapy'), w('Obiekty', 'chowa i pokazuje wszystkie symbole'), w('Róża wiatrów', 'wraca do twojej stolicy'))
      + s('Miasta i kolej', p('Złote miasta są twoje, czerwone – wroga, zielone – sojusznika. Większy symbol to wyższy poziom miasta. Im lepsza kolej, tym grubsza linia.'))
      + s('Ambasady', w('Turkusowe', 'twoje placówki przy cudzych stolicach'), w('Pomarańczowe', 'cudze placówki przy twojej stolicy'))
      + s('Wojny', p('Skrzyżowane miecze: zielone – państwo wygrywa, żółte – wyrównana, czerwone – przegrywa. Zakreskowana ziemia jest okupowana. Lista wojen jest w panelu po prawej.')) };

    // -------------------------------------------------------------- Gospodarka
    // ---------------------------------------------------------------- Twój kraj (js/kraj.js)
    const Kr = R.kraj, sk = mod => M.opisSkutkow(mod).map(x => x.t).join(', ') || 'bez zmian', grn = gr => Object.entries(gr || {}).map(([g, x]) => `${M.GRUPY[g].nazwa.toLowerCase()} ${x > 0 ? '+' : '−'}${Math.abs(x)}`).join(', ');
    const oba = x => [sk(x.mod), grn(x.gr)].filter(x => x && x !== 'bez zmian').join('; ') || 'bez zmian';
    T.kraj = { g: 'Twój kraj', i: '🏛️', t: 'Ustrój, grupy i przewroty', h: () =>
      s('Ustrój', p('Każde mocarstwo ma swój prawdziwy ustrój, więc państwa trochę się różnią.'), Object.values(M.USTROJE).map(U => w(`${U.ikona} ${U.nazwa}`, oba(U))).join(''))
      + s('Grupy społeczne', p(`Zadowolenie od 0 do 100, na początku ${Kr.grupy.start}. Co turę zmienia się o najwyżej ${Kr.grupy.krok} punktów w stronę, którą pokazuje strzałka.`), Object.entries(M.GRUPY).map(([g, G]) => w(`${G.ikona} ${G.nazwa}`, `powyżej ${Kr.grupy.wysoko}: ${sk(Kr.grupy.skutki[g][1])}; poniżej ${Kr.grupy.nisko}: ${g === 'rob' ? `${pr(Kr.grupy.strajk)} szans na strajk` : sk(Kr.grupy.skutki[g][0])}`)).join(''), w('Spotkanie', `+${Kr.grupy.gest.ile} zadowolenia od razu, jedno na turę`))
      + s('Bunt i zamach (dyktatura, monarchia)', w('Kiedy grozi', `od tury ${Kr.przewrot.od}: poparcie ${50 + 5 * Kr.przewrot.poparcie}% i mniej albo wojsko poniżej ${Kr.grupy.nisko}`), w('Skutki', `−${pr(Kr.przewrot.skarb)} skarbca, odchodzi ${Kr.przewrot.ministrowie} ministrów, ${pr(Kr.przewrot.ustroj)} szans na zmianę ustroju`), w('Potem', `${tur(Kr.przewrot.spokoj)} spokoju`)) };
    T.ustawy = { g: 'Twój kraj', i: '📜', t: 'Ustawy i ministrowie', h: () =>
      s('Zasady', w('Ustaw naraz', Kr.ustawy.max), w('Zmiany', 'jedna na turę'), w('Uchylenie', `najwcześniej po ${tur(Kr.ustawy.min).replace('tury', 'turach').replace(/tur$/, 'turach')}`))
      + s('Ustawy', Object.values(M.USTAWY).map(U => w(`${U.ikona} ${U.nazwa}`, oba(U))).join(''))
      + s('Ministrowie', p(`${Object.keys(M.RESORTY).length} stanowisk. Co ${Kr.ministrowie.co} tur zmieniają się kandydaci. Każdy ma zawód, a czasem też wadę albo zaletę.`), Object.values(M.RESORTY).map(X => w(`${X.ikona} ${X.nazwa}`, Object.values(X.zawody).map(z => `${z.nazwa.toLowerCase()}: ${sk(z.mod)}`).join('<br>'))).join('')) };
    T.budzet = { g: 'Twój kraj', i: '🧾', t: 'Podatki i budżet', h: () =>
      s('Zasady', w('Zmiana', `każda pozycja raz na ${tur(Kr.co)}`))
      + s('Podatki', w('Niskie', oba(Kr.podatki[0])), w('Wysokie', oba(Kr.podatki[2])))
      + [['woj', 'Wojsko'], ['nau', 'Nauka'], ['lud', 'Ludzie']].map(([k, n]) => s(n, w('Mało', oba(Kr.budzet[k][0])), w('Dużo', oba(Kr.budzet[k][2])))).join('') };
    T.wyboryKraj = { g: 'Twój kraj', i: '🗳️', t: 'Wybory i żądania rządu', h: () => {
      const W = Kr.wybory, Q = Kr.zadania;
      return s('Wybory (tylko demokracje)', w('Co ile', `${W.co} tur`), w('Prowadzisz', M.PARTIE.kons.nazwa.toLowerCase().replace('partia konserwatywna', 'partię konserwatywną')), w('Pomaga', `wysokie poparcie, zadowolone grupy, kampania (+${W.kampania.ile} pkt, najwyżej ${W.kampania.max} razy w ostatnich ${W.kampania.tury} turach)`), w('Szkodzi', `niezadowoleni robotnicy i wieś; każda wygrana z rzędu −${W.zmeczenie} pkt`), w('Sondaż', `może się mylić o ${W.blad} pkt`))
        + s('Gdy wygra inna partia', p('Rządzisz dalej, ale nowa partia zmienia kraj i stawia żądania.'), ['cl', 'sl', 'sp'].map(k => w(M.PARTIE[k].nazwa, oba(M.PARTIE[k]))).join(''))
        + s('Żądania', w('Czas', `${tur(Q.czas)}`), w('Spełnione', `poparcie +${l(Q.nagroda * 5)}%`), w('Niespełnione', `strajk: ${pr(Q.budynki)} firm i fabryk stoi ${tur(Q.strajk)}, poparcie ${l(Q.poparcie * 5)}%, a następne żądanie jest trudniejsze`));
    } };
    T.szkoly = { g: 'Twój kraj', i: '🏫', t: 'Szkoły, licea i uczelnie', h: () => {
      const S = Kr.szkoly;
      return s('Budowa', w('Szkoła', 'jedna w każdym mieście'), w('Liceum', 'w mieście, w którym stoi szkoła'), w('Uczelnia', 'jedna w każdym mieście'))
        + s('Każda szkoła / każde liceum na poziomie 2', w('Uczelnie w całym kraju', `+${pr(S.uczelnia.szkola)} / +${pr(S.uczelnia.liceum)} (razem najwyżej +${pr(S.uczelniaMax)})`), w('Poparcie', `+${l(S.poparcie.szkola * 5)}% / +${l(S.poparcie.liceum * 5)}% (razem najwyżej +${l(S.poparcieMax * 5)}%)`), w('PKB co turę', `+${M.liczba(S.pkb.szkola * 100, 2)}% / +${M.liczba(S.pkb.liceum * 100, 2)}% (razem najwyżej +${pr(S.pkbMax)})`), w('Nowi naukowcy', '+400 / +600 na turę'));
    } };

    // ---- Gospodarka świata (js/gospodarka.js) ----
    const Fi = R.finanse, pkt = x => `${x > 0 ? '+' : x < 0 ? '−' : ''}${l(Math.abs(x))} pkt`, zn = x => `${x > 0 ? '+' : '−'}${pr(Math.abs(x))}`;
    T.inflacja = { g: 'Gospodarka', i: '💹', t: 'Inflacja, stopy procentowe i dodruk', h: () => {
      const I = Fi.inflacja;
      return s('Co robi inflacja', w(`Powyżej ${I.bez}%`, 'każdy punkt podnosi wszystkie koszty o 1%'), w(`Powyżej ${I.gniew}%`, `poziom docelowy poparcia −${l(5 / I.poparcie, 1)}% za każdy punkt`), w('Zmiana', `najwyżej o ${l(I.krok)} pkt na turę`))
        + s('Skąd się bierze', w('Zwykła', `${I.baza}%`), w('Wojna', pkt(I.wojna)), w('Gospodarka wojenna', pkt(I.gw)), w('Braki surowców', pkt(I.braki)), w('Drogie surowce na świecie', `ceny wyższe o 10% to ${pkt(I.ceny / 10)}`), w('Brak 10% prądu', pkt(I.prad / 10)), w('Podatki niskie / wysokie', `${pkt(I.podatki[0])} / ${pkt(I.podatki[2])}`), w('Każdy duży / mały wydatek budżetu', `${pkt(I.budzet[2])} / ${pkt(I.budzet[0])}`))
        + s('Stopy procentowe', p(`Zmiana raz na ${tur(I.co)}.`), tab(['Stopy', 'Inflacja', 'Podatki'], ['Niskie', 'Zwykłe', 'Wysokie'].map((n, i) => [`<b>${n}</b>`, I.stopy[i].v ? pkt(I.stopy[i].v) : 'bez zmian', I.stopy[i].podatki ? zn(I.stopy[i].podatki) : 'bez zmian'])))
        + s('Dodruk pieniędzy', w('Dostajesz od razu', `${pr(I.dodruk.kwota)} podatków z jednej tury`), w('Inflacja', `${pkt(I.dodruk.v)}, potem co turę o ${I.dodruk.spadek} pkt mniej`), w('Jak często', `raz na ${tur(I.dodruk.przerwa)}`));
    } };
    T.prad = { g: 'Gospodarka', i: '🔌', t: 'Prąd', h: () => {
      const E = Fi.prad, naz = x => M.BUDYNKI[x].nazwa, gr = {};
      for (const [x, v] of Object.entries(E.bierze)) (gr[v] = gr[v] || []).push(naz(x));
      return s('Zasady', p('Budynki i miasta zużywają prąd. Gdy jest go za mało, wszystkie budynki pracują słabiej: przy braku 20% prądu dają o 20% mniej.'), w('Najmniej', `${pr(E.min)} mocy`), w('Na początku gry', 'każdy ma sieć z zapasem prądu'), w('Miasta', `${l(E.miasto)} GW na 1 mln mieszkańców`), w('Nadwyżka', `prąd z twoich elektrowni, którego kraj nie zużyje, sprzedaje się sam: ${M.kasa(E.eksport.cena)} za 1 GW na turę, najwyżej ${pr(E.eksport.max)} twojego zużycia`))
        + s('Skąd wziąć prąd (poziom 2)', Object.entries(E.daje).map(([x, v]) => w(naz(x), `+${l(v)} GW${M.BUDYNKI[x].odRoku ? `, od ${M.BUDYNKI[x].odRoku} roku` : ''}`)).join(''))
        + s('Zużycie na poziomie 1', Object.entries(gr).sort((a, b) => b[0] - a[0]).map(([v, x]) => w(`${l(+v, 2)} GW`, x.join(', '))).join('')) + s('Wyższy poziom budynku', w('Poziomy 2 / 3 / 4', `zużycie ×${E.poziom.slice(2).map(x => l(x)).join(' / ×')}`));
    } };
    T.zywnosc = { g: 'Gospodarka', i: '🌾', t: 'Żywność i farmy', h: () => {
      const Q = Fi.rola, zy = M.ZYZNOSC[M.daneScen(UI.stan)] || {}, moc = M.scen(UI.stan).grywalne;
      return s('Zasady', w('Zużycie', `${M.ilosc('zywnosc', Q.zuzycie)} na 1 mln mieszkańców miast co turę`), w('Na początku gry', 'rolnictwo wystarcza każdemu, ale miasta rosną'), w('Gdy zabraknie', `poziom docelowy poparcia −${l(-R.stabilnosc.braki * 5)}%`), w('Utracone ziemie', 'dają mniej plonów'))
        + s('Skąd wziąć więcej', w('Farma (poziom 2)', `+${M.ilosc('zywnosc', Q.farma)} na turę × żyzność ziemi; stoi poza miastem`), w('Kontrakt', 'kupujesz od innych krajów'), w('Susza', `plony ×${l(Q.susza)} przez ${tur(Q.suszaTury)}`))
        + s('Żyzność ziemi', tab(['Ziemia', 'Farmy', 'Kraje'], Q.nazwy.map((n, i) => [`<b>${n}</b>`, `×${l(Q.zyznosc[i])}`, i === 2 ? 'pozostałe mocarstwa' : moc.filter(x => zy[x] === i && UI.stan.narody[x]).map(x => esc(UI.stan.narody[x].nazwa)).join(', ') || '–']).reverse()));
    } };
    T.gielda = { g: 'Gospodarka', i: '📈', t: 'Giełda', h: () => {
      const Q = Fi.gielda;
      return s('Co daje', p('Kupujesz udziały w gospodarce innego mocarstwa. Co turę dostajesz część jego zysku, a wartość udziałów rośnie i spada razem z jego PKB.'), w('1% udziałów kosztuje', `${pr(Q.cena)} PKB z jednej tury × kurs`), w('Dywidenda z 1%', `${pr1(Q.dywidenda)} PKB co turę`), w('Kurs', `od ${pr(Q.min)} do ${pr(Q.max)}; spada od wojen i kryzysów`))
        + s('Zasady', w('Prowizja', `${pr(Q.prowizja)} przy kupnie i sprzedaży`), w('Jedno państwo', `najwyżej ${Q.naPanstwo}% udziałów, ${Q.naTure}% na turę`), w('Wszyscy razem', `najwyżej ${Q.razem}% jednego państwa`), w('Wojna z tym państwem', 'udziały zamrożone, bez dywidend'), w('Upadek państwa', 'udziały przepadają'), w('Sankcje', 'nie kupisz udziałów'));
    } };

    T.dzialy = { g: 'Gospodarka', i: '🏛️', t: 'Działy państwa', h: () =>
      s('Działy rosną same, nie za pieniądze', tab(['Dział', 'Co daje', 'Jak rośnie'], Object.entries(M.DZIALY).map(([, D]) => [`${D.ikona} <b>${esc(D.nazwa)}</b>`, esc(D.opis), esc(D.jak || '')]))) };
    T.podatki = { g: 'Gospodarka', i: '💵', t: 'PKB i podatki', h: () => {
      const G = R.placowki.gospodarz;
      return s('PKB', p('PKB to suma tego, co dają działające budynki: firmy, warsztaty, fabryki i firmy zagraniczne. Chcesz bogatszego państwa – buduj i rozbudowuj. Budynki na utraconej ziemi przestają pracować dla ciebie.'),
          w('Kolej', `do +${pr(Math.max(...R.kolej.pkb))} PKB`), w('Port', `do +${pr(Math.max(...R.port.pkb))} PKB`), w('Przetwórstwo', `+${pr(R.zloza.przetworstwo.pkb)} z firm, gdy co najmniej ${pr(R.zloza.przetworstwo.prog)} zużycia pokrywają kontrakty`))
        + s('Podatki to około 1% PKB na turę, a do tego', w('Każde 5% poparcia ponad 50%', `+${pr(R.podatkiStab)} (poniżej 50% tyle samo mniej)`), w(`Każde ${krok('technologia')} tys. naukowców ponad 50 tys.`, `+${pr(R.podatkiTech)}`), w('Umowa handlowa', `+${pr(R.podatkiUmowa)}`), w('Przyjazne państwo', `+${pr(R.przyjazn.podatki)} (liczy się najwyżej ${R.przyjazn.max})`), w('Cudza ambasada / konsulat u ciebie', `+${pr1(G.ambasada.podatki)} / +${pr1(G.konsulat.podatki)} (razem do +${pr(G.podatkiMax)})`))
        + s('Co je obniża', w('Afera korupcyjna', `−${pr(R.podatkiKorupcja)}`), w('Obca siatka agentów', `−${pr(R.podatkiWplywy)}`), w('Sankcje', `−${pr(R.sankcje.podatki)} za każde mocarstwo (najwyżej −${pr(R.sankcje.max)})`), w('Recesja / pandemia', '−15% / −10%'), w('Trybut dla patrona', `−${pr(R.satelita.trybut)}`));
    } };
    T.stabilnosc = { g: 'Gospodarka', i: '⚖️', t: 'Stabilność (poparcie)', h: () => {
      const S = R.stabilnosc, k = krok('stabilnosc'), v = x => `${x > 0 ? '+' : '−'}${l(Math.abs(x) * k)}%`;
      return s('Jak działa', p(`Poparcia nie kupisz. Co turę zbliża się o najwyżej ${l(S.dryf * k)}% do poziomu docelowego, który wynika z sytuacji kraju. Rozkład widać w Sklep → Państwo.`))
        + s('Podnosi poziom docelowy', w('Szpital na poziomie 2', v(S.szpital)), w('Wzrost PKB', `do ${v(S.wzrostMax)}`), w('Sukcesy na froncie', `do ${v(S.wynikMax)}`))
        + s('Obniża poziom docelowy', w('Każda trwająca wojna', v(S.wojna)), w('Porażki na froncie', `do ${v(S.wynikMin)}`), w('Każda utracona ziemia', `${v(S.ziemia)} (najwyżej ${v(S.ziemieMax)})`), w('Każda afera / obca siatka', `${v(S.korupcja)} / ${v(S.wplywy)}`), w('Braki paliw dla obywateli', v(S.braki)), w('Gospodarka wojenna', v(R.gospodarkaWojenna.poparcie)), w('Zależność od patrona', v(S.satelita)), w('Opozycja opłacana z zagranicy', v(S.opozycja)), w('Dług', v(S.dlug)))
        + s('Skutki', w('Podatki', `każde 5% poparcia to ${pr(R.podatkiStab)} podatków`), w('Poparcie 30% i mniej', 'chaos: działy państwa zaczynają słabnąć'), w('Siła wojska i przyrost ludności', 'rosną razem z poparciem'));
    } };
    T.sledztwa = { g: 'Gospodarka', i: '🔍', t: 'Śledztwa: korupcja i obce siatki', h: () => {
      const S = R.sledztwo, K = R.korupcja;
      return s('Czego szukasz', w('💸 Afera korupcyjna', `−${pr(R.podatkiKorupcja)} podatków i koszty +${pr(R.doplataKorupcja)}; niewykryta przez ${S.afera} tur niszczy budynek`), w('🎭 Obca siatka agentów', `−${pr(R.podatkiWplywy)} podatków; sponsor zabiera ${pr(S.siatka)} podatków z budynku`), p('Sprawy kryją się w twoich budynkach, ale nie wiesz w których.'))
        + s('Śledztwo', w('Jak zlecić', 'kliknij miasto na mapie, w widoku miasta albo w Sklep → Państwo'), w('Obejmuje', 'jedno miasto i budynki w zasięgu jego dojazdu'), w('Koszt', kasa(S.koszt)), w('Szansa na każdą sprawę', `${pr(S.szansa)} i +${pr(S.zaWywiadW)} za każde ${krok('wywiadW')} funkcjonariuszy ponad 1000`), w('Ile na turę', `1 i +1 za każde ${S.co * krok('wywiadW')} funkcjonariuszy ponad 1000`), w('Siatka silnego sponsora', 'trudniejsza do wykrycia'))
        + s('Po wykryciu', w('Afera', `wymiana kadry za około ${pr(K.kadra)} wartości budynku; budynek pracuje dalej`), w('Siatka', `wydalenie agentów za darmo, relacje ze sponsorem −${S.wydalenie}`))
        + s('Skąd biorą się afery', p(`Co turę jest od ${pr(K.min)} do ${pr(K.max)} szansy na nową. Rośnie z liczbą budynków, maleje przy silnym kontrwywiadzie i wysokim poparciu.`));
    } };
    T.nauka = { g: 'Gospodarka', i: '🔬', t: 'Nauka i technologia wojska', h: () => {
      const N = R.nauka, Q = R.naukowcy;
      return s('Naukowcy', w(`Każde ${krok('technologia')} tys.`, `+${pr(R.podatkiTech)} podatków i lepsze operacje tajne`), w('Od 100 tys.', 'budowa trwa turę krócej'), w('Limit', `100 tys. (albo tyle, ile na starcie) i +${l(N.lab * krok('technologia'))} tys. za laboratorium na poziomie 2`), w('Skąd', 'uczelnie, centra badawcze, laboratoria, naukowcy z zagranicy, kradzież technologii, układy'))
        + s('Technologia wojska', w('Każdy poziom', `+${pr(R.zbrojenia.technologia)} siły wszystkich wojsk i lepsze operacje`), w('Najnowszy sprzęt', 'wymaga poziomu; bez niego zostaje import'), w('Jak rośnie', `laboratorium na poziomie 2 daje +${l(N.tw, 2)} na turę za ${N.kobalt * 10} kg kobaltu`))
        + s('Laboratorium', w('Koszt nowego', `${kasa(M.BUDYNKI.laboratorium.koszt * R.rozbudowa.poziomy[1])}, metale rzadkie i kobalt`), w('Najwięcej', `${M.BUDYNKI.laboratorium.max} w państwie`))
        + s('Dofinansowanie uczelni i szkół', Object.values(N.pakiety).map(P => w(esc(P.nazwa), `+${pr(P.premia)} przez ${tur(N.tury)} za ${kasa(P.koszt)}`)).join(''))
        + s('Naukowcy z zagranicy (Dyplomacja)', w('Koszt', kasa(Q.koszt)), w('Zysk', `od ${l(Q.zysk * krok('technologia'))} tys. naukowców, więcej od lepszych`), w('Relacje', `−${Q.relacje}`), w('To samo państwo', `raz na ${tur(Q.przerwa)}`));
    } };
    const Ba = R.badania;
    T.technologie = { g: 'Nauka', i: '🔬', t: 'Drzewko technologii i licencje', h: () => s('Jak działa', p('Cztery gałęzie po sześć technologii. Badasz jedną naraz, a każda następna w gałęzi wymaga poprzedniej.'), w('Punkty na turę', `${Ba.podstawa} i ${Ba.za10} za każde 10 tys. naukowców; premie do nauki je zwiększają`), w('Koszt', `od ${Ba.koszt[0]} do ${Ba.koszt[5]} punktów`), w('Znana innym', `−${pr(Ba.znana)} za każde mocarstwo, które ją zna (najwyżej −${pr(Ba.znanaMax)})`), w('Bez zadania', `zbierze się najwyżej ${Ba.zapas} punktów`), w('Udana kradzież technologii', `+${Ba.kradziez} punktów, gdy cel zna coś, czego nie znasz`))
      + s('Licencje', w('Od kogo', `od mocarstwa, które zna technologię; relacje od ${Ba.licencja.relacje}`), w('Cena', `od ${kasa(Ba.koszt[0] * Ba.licencja.cena)}; dostajesz ją od razu`), w('Relacje', `+${Ba.licencja.zysk}`))
      + Object.values(M.drzewko(UI.stan)).map(X => s(`${X.ikona} ${X.nazwa}`, X.l.map(x => w(esc(x.nazwa), esc(M.opisTech(x)))).join(''))).join('') };
    T.oczy = { g: 'Nauka', get i() { return M.oczyTyp(UI.stan).ikona; }, get t() { return M.oczyTyp(UI.stan).nazwa; }, h: () => { const T1 = M.oczyTyp(UI.stan), Q = R.oczy;
      return s('Co daje', p('Przez cały czas widzisz pełne dane jednego państwa: wojsko, budynki, pieniądze i badania.'), w('Wojna z tym państwem', `+${pr(Q.sila)} siły na froncie`), w('Czas pracy', tur(T1.tury)), w('Naraz', `${Q.max}, z ostatnią technologią wywiadu ${Q.max + 1}`), w('Cel', 'zmienisz raz na turę'))
        + s('Obrona', p(`Po czwartej technologii wywiadu widzisz, kto cię obserwuje. Zniszczenie obcego zwiadu kosztuje ${kasa(Q.zaklocKoszt)} i ${Q.zaklocRelacje} punktów relacji.`)); } };
    T.klimat = { g: 'Nauka', i: '🌡️', t: 'Klimat', gdy: () => !UI.stan || M.klimatDziala(UI.stan), h: () => { const Q = R.klimat, naz = { elektrownia: 'Elektrownia', huta: 'Huta', rafineria: 'Rafineria', firma: 'Firma', zaklPancerne: 'Fabryka zbrojeniowa', kopalnia: 'Kopalnia', recykling: 'Zakład recyklingu' };
      return s('Ocieplenie', p('Co turę świat ociepla się tym szybciej, im większa jest emisja wszystkich państw.'), w(`Powyżej ${l(Q.prog)} °C, każde 0,5 °C`, `plony −${pr(Q.plony / 2)}, katastrofy +${pr(Q.katastrofy / 2)}`))
        + s('Skąd emisja', Object.entries(naz).map(([k, n]) => w(n, `${Q.emisja[k] > 0 ? '+' : '−'}${l(Math.abs(Q.emisja[k]), 2)}`)).join(''), w('Miasta', 'zużycie węgla, ropy i gazu'))
        + s('Porozumienie klimatyczne', w('W kraju', M.opisSkutkow(Q.czlonek).map(x => x.t).join(', ')), w('Relacje z członkami', `+${Q.relacje} przy wejściu, −${Q.wyjscie} przy wyjściu`), w('Trzej najwięksi truciciele spoza niego', `−${Q.truciciel} relacji z członkami co ${tur(Q.coIle)}`))
        + s('Fundusz klimatyczny', w('Koszt', kasa(Q.fundusz.koszt)), w('Skutek', `+${l(Q.fundusz.wplywy)}% wpływów w ${Q.fundusz.kraje} krajach, w których masz ich najwięcej`), w('Jak często', `raz na ${tur(Q.fundusz.przerwa)}`)); } };
    // ---------------------------------------------------------------- Ekspansja (js/ekspansja.js)
    const Ek = R.ekspansja, jestEks = () => !UI.stan || !!UI.stan.eks;
    T.ekspansja = { g: 'Ekspansja', i: '🧭', t: 'Ekspansja: wyprawy i placówki', gdy: jestEks, h: () =>
      s('O co chodzi', p('Świat poza lądem też jest do wzięcia. Każdy obszar dzieli się na sektory. W sektorze stawiasz placówkę i rozwijasz ją w trzech krokach.'), p('Korzyści zbiera tylko ten, kto ma w sektorze najwyższy poziom. Przy równych poziomach prowadzi ten, kto osiągnął go wcześniej.'))
      + s('Placówki', tab(['Poziom', 'Cena podstawowa', 'Budowa', 'Korzyści'], [1, 2, 3].map(i => [`<b>${i}</b>`, kasa(Ek.koszt[i]), tur(Ek.tury[i]), pr(Ek.moc[i])])), w('Zwrot kosztów', `placówka poziomu 2 zwraca się po około ${tur(Ek.zwrot).replace(/tury?$/, 'turach')} działania albo szybciej`), w('Każda twoja placówka', `następne prace droższe o ${pr(Ek.wzrost)}`), w('W jednym sektorze', `najwyżej ${Ek.miejsc} mocarstwa, na wyspie jedno`))
      + s('Wyprawy', p('Dalekie sektory trzeba najpierw zbadać.'), w('Cena i czas', `${kasa(Ek.wyprawa.koszt)}, ${tur(Ek.wyprawa.tury)}`), w('Ryzyko, że zaginie', `zwykle ${pr(Ek.wyprawa.wypadek)}`), w('Dogodne miejsce', `${pr(Ek.wyprawa.zloze)} szans: pierwsza placówka o ${pr(Ek.wyprawa.rabat)} taniej`), w('Pierwszy odkrywca', `buduje tu zawsze o ${pr(Ek.wyprawa.odkrywca)} taniej`))
      + s('Ile działań naraz', w('Na początku', Ek.naraz), w('Trzecie', `technologia „${UI.stan ? esc(M.techEkspansji(UI.stan).nazwa) : 'Głębokie odwierty'}” albo stacja badawcza poziomu 2`))
      + s('Gdy państwo upada', p('Bazy na wyspach przejmuje zwycięzca. Pozostałe placówki znikają.')) };
    T.wyspy = { g: 'Ekspansja', i: '⚓', t: 'Wyspy i kontrola akwenów', gdy: jestEks, h: () => { const A = Ek.akwen;
      return s('Kto rządzi akwenem', p('Mocarstwo, które ma na wyspach akwenu najwyższą sumę poziomów baz. Remis oznacza, że nie rządzi nikt.'), w('Wyspa', 'jedna baza, liczy się jej poziom'), w('Bezludna wyspa', `do 3 mocarstw, poziom liczy się za ${pr(A.bezludna)}, cena o ponad połowę niższa`), w('Właściciel ziemi', 'baza na wyspie nie zmienia granic'))
        + s('Co daje kontrola', w('Twoje dostawy morskie', `tańsze o ${pr(A.taniej)}, gdy twój szlak biegnie przez ten akwen`), w('Dostawy innych', `droższe o ${pr(A.drozej)} (sojusznicy nie płacą)`), w('Cło', `podatki +${pr1(A.clo)} za każde obce mocarstwo na szlakach akwenu, najwyżej +${pr(A.cloMax)}`), w('Wojna z państwem w zasięgu', `siła na froncie +${pr(A.front)}, daleki wróg liczy się jak sąsiad przez morze`), w('Mniejsze kraje w zasięgu', `wpływy +${l(A.wplywy)}% na turę`), w('Zwiad państw w zasięgu', `szansa +${pr(A.zwiad)}`), w('Blokady i statki na szlaku', `szansa +${pr(A.szlak)}, dla innych −${pr(A.szlak / 2)}`))
        + s('Akweny i szlaki', Object.values(M.AKWENY).map(X => w(X.nazwa, X.szlaki.map(z => esc(M.SZLAKI[z].nazwa.replace(/^Szlak /, ''))).join(', '))).join('')); } };
    const latE = lat => () => jestEks() && (!UI.stan || M.obszary(UI.stan).includes(lat));
    T.bieguny = { g: 'Ekspansja', i: '🧭', t: 'Wyprawy polarne', gdy: latE('bieguny'), h: () => s('Zasada', p('W tych miejscach nie buduje się placówek. Liczy się tylko wyprawa.'), w('Pierwszy odkrywca', 'dostaje korzyść z karty na stałe'), w('Każdy następny', 'pół kroku nauki, jednorazowo')) };
    T.arktyka = { g: 'Ekspansja', i: '🧊', t: 'Arktyka: lód, lodołamacze, Szlak Północny', gdy: latE('arktyka'), h: () => { const A = Ek.arktyka;
      return s('Lód', p('Część sektorów leży pod lodem. Wejdziesz tam, gdy poziom lodołamaczy razem ze stopniem topnienia wystarczy.'), w('Stopnie topnienia', A.topi.map(x => l(x, 2) + ' °C').join(', ')), w('Każdy stopień', `sektory tańsze o ${pr(A.topiCena)}`), w('Lodołamacze', `3 poziomy, następny co ${tur(A.lod.przerwa)}, każdy zmniejsza ryzyko wypraw o ${pr(A.lod.ryzyko)}`))
        + s('Zniżka przybrzeżna', w('Kto ma', `państwa z arktycznym brzegiem i mocarstwa z wpływami od ${A.brzegWplywy}% w kraju arktycznym`), w('Ile', `−${pr(A.brzeg)} ceny sektorów`))
        + s('Szlak Północny', w('Otwiera go', `pierwszy stopień topnienia albo lodołamacze poziomu ${A.szlak.lodolamacze} u rządzącego`), w('Rządzi', `największa suma poziomów placówek przy szlaku, co najmniej ${A.szlak.suma}`), w('Zysk rządzącego', `podatki +${pr1(A.szlak.podatki)}, za każdy stopień topnienia +${pr1(A.szlak.topnienie)}`), w('Wszyscy z lodołamaczami', `kontrakty tańsze o ${pr(A.szlak.kontrakty)}`))
        + s('Wycieki ropy', w('Ryzyko', 'rośnie z poziomem placówki, tylko sektory ropy i gazu'), w('Skutki', `kara, relacje z krajami Arktyki −${A.wyciek.relacje}, sektor stoi ${tur(A.wyciek.tury)}`))
        + s('Stacje ostrzegania', w('Tarcza antyrakietowa', `szansa +${pr(A.radar.tarcza)} za stację, najwyżej +${pr(A.radar.max)} (trzeba mieć tarczę)`), w('Zwiad', `+${pr(A.radar.zwiad)} za stację`)); } };
    T.grenlandia = { g: 'Ekspansja', i: '🏔️', t: 'Grenlandia', gdy: latE('grenlandia'), h: () => { const G = Ek.grenlandia;
      return s('Osobny kraj', p('Grenlandia to mały kraj, o który walczy się wpływami jak o każdy inny. Na początku opiekuje się nią Dania i broni jej w razie napaści.'))
        + s('Sektory', w('Potrzebne wpływy', G.wplywy.slice(1).map((x, i) => `poziom ${i + 1}: ${x}%`).join(', ')), w('Gdy kraj należy do innego mocarstwa', `ceny ×${l(G.obcy)}`), w('Topnienie lodu', 'obniża ceny jak w Arktyce'))
        + s('Zadowolenie mieszkańców', w('Każda nowa kopalnia lub baza', `−${G.placowka}`), w('Szkoły i mieszkania', `+${G.inwestycja.nas} i +${G.inwestycja.wplywy}% wpływów`), w('Co turę', `samo wraca w stronę ${G.cel}`), w(`Poniżej ${G.protest}`, 'protesty: wpływy wszystkich spadają, sektory dają połowę i kosztują 30% więcej'))
        + s('Drogi do przejęcia opieki', w('Oferta kupna', `od ${G.kupno.wplywy}% wpływów; szansę dają relacje z Danią i wpływy; odmowa kosztuje 10% ceny`), w('Referendum', `od ${G.referendum.wplywy}% wpływów i zadowolenia ${G.referendum.nas}; po wygranej Grenlandia jest niepodległa`), w('Umowa o stowarzyszeniu', `tylko z niepodległą Grenlandią, od ${G.stow.wplywy}% wpływów i zadowolenia ${G.stow.nas}`)); } };
    T.oceany = { g: 'Ekspansja', i: '🌊', t: 'Oceany: łowiska, kable, dno, patrole, piraci', gdy: latE('oceany'), h: () => { const O = Ek.oceany;
      return s('Łowiska', p('Łowią wszyscy, którzy mają tu flotę. Prowadzący dostaje całość, pozostali część.'), w('Pozostali', pr(O.lowisko.inni)), w('Ryby odnawiają się', `+${O.lowisko.odnowa}% na turę`), w('Każdy poziom floty', `−${l(O.lowisko.presja, 1)}% na turę`), w('Oszczędne połowy', `połów ${pr(O.lowisko.oszMoc)}, nacisk na ryby ${pr(O.lowisko.oszPresja)}`))
        + s('Kable podmorskie', w('Prowadzący', 'większe podatki i łatwiejszy zwiad'), w('Przecięcie', `szansa ${pr(O.kabel.szansa)}, kabel nie działa ${tur(O.kabel.tury)}`), w('Wykrycie sprawcy', `${pr(O.kabel.wykrycie)}, relacje −${O.kabel.relacje}`))
        + s('Sztuczne wyspy', p('Liczą się w kontroli akwenu jak zwykłe bazy.'), w('Każda rozbudowa', `relacje z sąsiadami −${O.sztuczna.relacje}`))
        + s('Patrol floty', w('Siła w akwenie', O.patrol.progi.map((x, i) => `od ${x} okrętów +${l(O.patrol.sila[i + 1], 1)}`).join(', ')), w('Gdzie', 'jeden akwen naraz'))
        + s('Piraci', w('Szlak przez ich akwen', `dostawy droższe o ${pr(O.piraci.drozej)}`), w('Kiedy znikają', `po ${tur(O.piraci.czas)} albo gdy ktoś ich rozbije`), w('Akwen z rządzącym', 'piraci pojawiają się dużo rzadziej'))
        + s('Incydenty', p(`Gdy w jednym sektorze stoją dwa mocarstwa o relacjach poniżej ${O.incydent.relacje}, czasem wybucha spór bez żadnego żądania.`))
        + s('Traktaty', p('Zakazy przyjmuje głosowanie światowe. Placówki objęte zakazem nic nie dają i nie można ich rozbudować.'), w('Łamanie po cichu', `placówki działają dalej, ale co turę ryzykujesz wykrycie: ${pr(O.traktat.wykrycie)} za każdą`), w('Po wykryciu', `kara, relacje ze wszystkimi −${O.traktat.relacje}, jedna placówka o poziom niżej`)); } };
    T.kosmos = { g: 'Ekspansja', i: '🚀', t: 'Kosmos: satelity, stacje, Księżyc', gdy: latE('kosmos'), h: () => { const K = Ek.kosmos;
      return s('Klucz do kosmosu', p('Kolejne części kosmosu otwierają etapy wielkiego programu.'), w(`Etap ${K.etap.satelity}`, 'satelity'), w(`Etap ${K.etap.stacja}`, 'stacje orbitalne'), w(`Etap ${K.etap.ksiezyc}`, 'Księżyc, a po bazie poziomu 2 także Mars'), p('Droga do zwycięstwa „Wielki program” działa bez zmian.'))
        + s('Satelity', w('Miejsca na orbicie', 'wspólne dla wszystkich mocarstw'), w('Jednego rodzaju', `najwyżej ${K.sat.max}`), w('Starty', 'jeden na turę'), w('Każdy następny', `droższy o ${pr(K.sat.wzrost)}`))
        + s('Śmieci na orbicie', w('Zestrzelony satelita', `+${K.smieci.strzal}% śmieci`), w('Co turę', `−${l(K.smieci.spadek, 1)}%`), w('Skutki', 'starty częściej się nie udają, a satelity wszystkich państw czasem przepadają'))
        + s('Zestrzelenie', w('Szansa', pr(K.strzal.szansa)), w('W czasie pokoju', `relacje −${K.strzal.relacje}, a rywal ma powód do wojny`), w('Zakaz broni w kosmosie', 'gdy przyjmie go głosowanie światowe, nikt nie strzela'))
        + s('Stacje orbitalne', p('Na każdej orbicie stoi jedna stacja. Sojusznicy i państwa o dobrych relacjach mogą do niej dołączyć.'), w('Dołączający', `dostaje ${pr(K.stacja.partner)} korzyści i płaci właścicielowi`), w('Właściciel', `+${pr(K.stacja.premia)} korzyści za każdego partnera, najwyżej ${K.stacja.max}`))
        + s('Wyścig kosmiczny', p('Pierwszy satelita, pierwsza stacja, pierwsza baza na Księżycu i pierwsza wyprawa na Marsa: jednorazowo pieniądze, poparcie i nauka.')); } };
    T.antarktyda = { g: 'Ekspansja', i: '🐧', t: 'Antarktyda i traktat', gdy: latE('antarktyda'), h: () => { const A = Ek.antarktyda;
      return s('Stacje badawcze', p('Każdy sektor trzeba najpierw zbadać. Potem stawiasz stację, która daje naukę. Ziemia nie należy do nikogo i państw tu nie ma.'), w('Jeden sektor', `najwyżej ${Ek.miejsc} mocarstwa`), w('Stacja poziomu 2', 'trzecie działanie ekspansji naraz'))
        + s('Traktat', p('Dopóki trwa, wolno tylko badać. Nie ma sporów o sektory ani desantów, a surowce zostają pod lodem.'), w('Siła na początku', A.start + '%'), w('Obrona traktatu', `+${A.wzmocnij.ile} i lepsze relacje z państwami, które mają stacje`), w('Nacisk na zniesienie', `−${A.podwaz.ile} i gorsze relacje z nimi`), w('Jedno i drugie', `raz na ${tur(A.przerwa)}`), w('Topnienie lodu', `−${l(A.topnienie, 1)} na turę za każdy stopień`), w(`Stacje co najmniej ${A.nauka.od} państw`, `+${l(A.nauka.ile, 1)} na turę`), w('Głosowanie światowe', 'przyjęte zniesienie kończy traktat od razu'))
        + s('Wydobycie po cichu', w('Ile', `${pr(A.cicho)} surowców z twoich sektorów`), w('Ryzyko', `${pr(Ek.oceany.traktat.wykrycie)} na turę za każdą stację`), w('Po wykryciu', `kara, gorsze relacje, stacja o poziom niżej, siła traktatu −${A.zlamanie}`))
        + s('Po upadku traktatu', p('Prowadzący w sektorze wydobywa surowce spod lodu. Spory i desanty są możliwe. Traktat już nie wróci.')); } };
    T.budowy = { g: 'Ekspansja', i: '🏗️', t: 'Tamy i elektrownie na pustyniach', gdy: latE('budowy'), h: () => { const B = Ek.budowy, D = B.tama;
      return s('Budowa w innym kraju', p('Tama i elektrownia stoją na ziemi mniejszego kraju, dlatego najpierw potrzebujesz tam wpływów.'), w('Potrzebne wpływy', B.wplywy.slice(1).map((x, i) => `poziom ${i + 1}: ${x}%`).join(', ')), w('Co dają', 'prąd dla twoich miast i fabryk oraz wyższe podatki'))
        + s('Tamy', w('Jedna rzeka', 'jedna tama, więc tylko jedno mocarstwo'), w('Kraj, w którym stoi', `wpływy +${l(D.gospodarz, 1)}% na turę`), w('Kraje w dole rzeki', `przy każdej rozbudowie relacje −${D.relacje}, a co turę wpływy −${l(D.dol, 1)}%`), w('Umowa o wodzie', `kończy spór i daje relacje +${D.relacjeU}, ale tama daje o ${pr(1 - D.czesc)} mniej`), w('Mocarstwo w dole rzeki', 'może żądać wycofania, nawet gdy nie ma własnej tamy'))
        + s('Pustynie', w('Jedna pustynia', 'do 3 mocarstw, korzyści zbiera prowadzący'), w('Klimat', 'mniejsza emisja')); } };
    T.cyber = { g: 'Ekspansja', i: '💻', t: 'Cyberprzestrzeń', gdy: latE('cyber'), h: () => { const C = Ek.cyber, A = C.atak;
      return s('Sieci w regionach', p('Prowadzący w sieci zyskuje wpływy we wszystkich mniejszych krajach regionu.'), w('Wpływy na turę', [1, 2, 3].map(i => `poziom ${i}: +${l(C.siec * Ek.moc[i], 2)}%`).join(', ')))
        + s('Centra danych', p('Dają naukę i podatki, ale zużywają prąd. W każdym miejscu mieści się jedno.'))
        + s('Cyberatak', w('Szansa', pr(A.szansa)), w('Skutek', `cudzy sektor nic nie daje przez ${tur(A.tury)}`), w('Wykrycie sprawcy', `${pr(A.wykrycie)}, relacje −${A.relacje}`), w('Jak często', `raz na ${tur(A.przerwa)}`)); } };
    T.spory = { g: 'Ekspansja', i: '🚩', t: 'Zdobywanie cudzych placówek', gdy: jestEks, h: () => { const Q = Ek.zadanie;
      return s('W czasie pokoju: spór', w('Kiedy', `od tury ${Q.od}, gdy masz placówkę w tym samym akwenie albo obszarze (przy tamie także jako kraj w dole rzeki)`), w('Rywal ustępuje', 'na wyspie oddaje ci miejsce, w innym sektorze traci jeden poziom'), w('Rywal podbija stawkę', `odpowiadasz w ciągu ${tur(Q.czas)}; brak odpowiedzi to ustąpienie`), w(`Po ${Q.podbicia} podbiciach`, `impas: sektor przez ${tur(Q.impas)} nikomu nic nie daje, a ty masz powód do wojny`), w('Relacje', `−${Q.relacje} przy żądaniu i przy każdym podbiciu`), p('Komputer nie zaczyna wojny z powodu sporu.'))
        + s('Za pieniądze', w('Baza na wyspie', `cena to ${l(Ek.odkup.mnoznik)}× koszt jej budowy; w akwenie, którym rządzi sprzedający, więcej`), w('Kto się zgodzi', `państwo o relacjach co najmniej +${Ek.odkup.relacje}`))
        + s('W czasie wojny: desant', w('Jak często', 'raz na turę'), w('Szansa', 'twoje siły morskie przeciw jego siłom i poziomowi placówki'), w('Udany desant', 'baza na wyspie jest twoja (poziom niżej), inna placówka znika')); } };
    T.budynki = { g: 'Gospodarka', i: '🏗️', t: 'Budowa, rozbudowa i sprzedaż budynków', h: () => {
      const B = R.rozbudowa, S = R.sabotaz;
      return s('Poziomy każdego budynku', tab(['Poziom', 'Wartość (cena)', 'Zyski', 'Zyski na wydaną złotówkę'], B.poziomy.slice(1).map((x, i) => [`<b>${i + 1}</b>`, pr(x), `<b class="zielony">${pr(B.zyski[i + 1])}</b>`, `×${l(B.zyski[i + 1] / x, 2)}`])),
          p(`Im wyższy poziom, tym większy zysk z każdych wydanych pieniędzy. Rozbudowa kosztuje ${pr(B.cena)} różnicy wartości, działa od razu, jeden poziom na turę na budynek.`))
        + s('Budowa', w('Buduj', 'taniej, 1–2 tury (atomowa dłużej), zużywa surowce'), w('Odkup od inwestorów', 'drożej, 1 tura, bez surowców'), w('Surowiec kopalni', 'wybierasz na liście, przed kliknięciem „Buduj”'), w('Miasto', 'wybierasz po kliknięciu „Buduj”'), w('Kopalnia', 'staje sama w pobliżu wybranego miasta'), w('Ludzie', 'budynek potrzebuje pracowników ze swojego miasta – bez nich stoi'))
        + s('Port', p(`Tylko w mieście nad morzem od poziomu ${M.BUDYNKI.port.minMiasto}. Nikt nie ma portu na starcie. Bez portu nie zbudujesz stoczni ani floty.`))
        + s('Sabotaż i sprzedaż', w('Sabotaż', `budynek staje i traci 1, 2 albo 3 poziomy (${S.poziomy.map(pr).join(' / ')}); poniżej poziomu 1 znika`), w('Odbudowa', `${pr(S.odbudowa)} wartości, gotowe w następnej turze`), w('Sprzedaż', `zwraca ${pr(S.sprzedaz)} włożonych pieniędzy`));
    } };
    T.miasta = { g: 'Gospodarka', i: '🏙️', t: 'Miasta', h: () => {
      const C = R.miasta;
      return s('Poziomy', tab(['Poziom', 'Ludność do', 'Miejsca', 'PKB budynków', 'Nowość na tym poziomie', 'Rozbudowa'], C.lud.slice(1).map((x, i) => [`<b>${i + 1}</b>`, tys(x), C.miejsca[i + 1], C.pkb[i + 1] ? `<span class="zielony">+${pr(C.pkb[i + 1])}</span>` : '–', i + 1 === M.BUDYNKI.port.minMiasto ? 'port (nad morzem)' : C.dzielnice[i + 1] ? `${C.dzielnice[i + 1].nazwa}: ${C.dzielnice[i + 1].opis}` : '–', C.rozbudowa[i + 1] ? `${kasa(C.rozbudowa[i + 1])} i ${C.zelazo[i + 1]} 000 t rudy` : '–'])),
          p('Premie działają w każdym mieście osobno i sumują się. Premia PKB dotyczy budynków stojących w tym mieście.'))
        + s('Gdzie stoją budynki', w('W mieście', 'firmy, warsztaty, szpitale, szkoły i uczelnie, laboratoria, wywiad, magazyny, osiedla, recykling, port'), w('Poza miastem', `kopalnie, farmy, wiatraki i panele, fabryki broni, huty, rafinerie, składy, elektrownie atomowe – do ${C.dojazd}° od miasta, stamtąd dojeżdżają ludzie`), w('Na wybrzeżu', 'stocznia wojenna, przy mieście nad morzem'), w('Do wyboru', 'elektrownia'), w('Obozy', 'koszary – nie zatrudniają mieszkańców'))
        + s('Nowe miasto', w('Koszt', `${kasa(C.nowe.koszt)} i ${C.nowe.sur.zelazo} 000 t rudy żelaza`), w('Budowa', tur(C.nowe.tury)), w('Najwięcej', `${C.nowe.max} miast`));
    } };
    T.ludnosc = { g: 'Gospodarka', i: '👪', t: 'Ludność i praca', h: () => {
      const C = R.miasta, B = C.bezrobocie, P = R.pracownicy, O = M.BUDYNKI, k = krok('stabilnosc'), prz = (nazwa, x) => w(nazwa, `<span class="${x > 0 ? 'zielony' : 'czerwony'}">${x > 0 ? '+' : '−'}${pr1(Math.abs(x))} na turę</span>`);
      return s('Po co ci ludzie', w('Praca', `firma potrzebuje ${P.firma} tys., fabryka około ${P.fabryka} tys., warsztat ${P.warsztat} tys. Bez ludzi budynek stoi`), w('Zakupy', `każde 100 tys. mieszkańców to +${l(C.pkbLudnosci)} mld $ PKB`), w('Wojsko', 'rekruci i polegli ubywają z ludności'), w('Paliwa', `na 1 mln mieszkańców ${M.ilosc('ropa', R.zuzycieObywateli.ropa)} każdego paliwa na turę`))
        + s('Za dużo ludzi też szkodzi', w('Bezrobocie', `gdy pracy nie ma ponad ${pr(B.prog)} mieszkańców, poparcie spada (najwyżej o ${l(-B.max * k)}%), a ludność rośnie wolniej`), w('Przeludnienie', `każde pełne miasto: poparcie −${l(-C.pelneKara * k)}%`))
        + s('Co zmienia ludność', prz('Zwykły przyrost', C.przyrost), prz('Szpital (poziom 2)', C.szpital), prz('Osiedle mieszkaniowe (poziom 2)', C.osiedle.przyrost), prz('Metro (miasto od poziomu 6)', C.dzielnice[6].przyrost), prz('Elektrownia w mieście (dym)', C.dym), prz('Wojna', C.wojna), prz('Braki paliw', C.braki), w('Poparcie', 'wysokie przyspiesza, niskie zwalnia'), p('Elektrownię możesz postawić poza miastem – wtedy dym nie szkodzi.'))
        + s('Budynki dla mieszkańców', w(O.osiedle.nazwa, `+${C.osiedle.lud} tys. miejsc (poziom 2), najwyżej ${O.osiedle.maxMiasto} w mieście`), w(O.automat.nazwa, `budynki miasta potrzebują o ${pr(C.automat)} mniej ludzi (poziom 2), miasto od poziomu ${O.automat.minMiasto}`))
        + s('Brakuje rąk do pracy?', w('🏘️ Przedmieścia', `+${C.przedmiescia.lud} tys. miejsc i od razu +${C.przedmiescia.odRazu} tys. ludzi za ${kasa(C.przedmiescia.koszt)}; każde następne w tym mieście ×${l(C.przedmiescia.wzrost)}, najwyżej ${C.przedmiescia.max}, jedno na turę, nie zajmują placu`), w('🧳 Pracownicy z zagranicy', `do ${C.sprowadz.ile} tys. na turę, ${kasa(C.sprowadz.koszt)} za 10 tys.; po sprowadzeniu miliona dwa razy drożej`), w('🤖 Robotyzacja kraju', `${C.robotyzacja.koszt.length - 1} poziomów, każdy −${pr(C.robotyzacja.czesc)} potrzebnych pracowników we wszystkich budynkach; od ${kasa(C.robotyzacja.koszt[1])} i metale rzadkie`), w('🥇 Fachowcy za złoto', `+${M.ZA_ZLOTO.fachowcy.ludzie} tys. ludzi (Sklep → Surowce)`), w('Robotyzacja i centra razem', `najwyżej −${pr(C.automatMax)}`))
        + s('Polityka ludnościowa', Object.values(M.POLITYKI).map(x => w(`${x.ikona} ${esc(x.nazwa)}`, esc(x.opis))).join(''), w('Zmiana', `najwyżej co ${tur(M.POLITYKA_TURY)}`))
        + s('Przesiedlenie', p(`Przenosisz ludzi bez pracy między swoimi miastami: do ${C.przesiedlenie.ile} tys. na turę, ${kasa(C.przesiedlenie.koszt)} za każde 10 tys.`));
    } };
    T.fuzja = { g: 'Gospodarka', i: '🤝', t: 'Fuzja firm', h: () => {
      const F = R.fuzja;
      return s('Jak działa', p('Łączysz dwie firmy z jednego miasta w jedną. Na początku zarabia tyle, co obie razem, a potem z każdą turą coraz więcej.'),
          w('Wzrost', `<span class="zielony">+${pr(F.wzrost)} co turę</span>, najwyżej ×${F.max}`), w('Koszt', `${kasa(F.koszt)} za każdy 1 mld $ PKB obu firm`), w('Zwrot', 'po około 7 turach – szybciej, gdy masz wysokie podatki'), w('Dodatkowo', `zwalnia jedno miejsce w mieście i zatrudnia ${F.pracownicy} tys. ludzi zamiast ${2 * M.pracownicy('firma')} tys.`))
        + s('Zysk razem z upływem czasu', tab(['Tury po fuzji', 'Zysk'], [0, 5, 10, 20, 30, 40].map(x => [x, `×${l(Math.min(F.max, 1 + F.wzrost * x), 2)}`])))
        + s('Warunki', p('Obie firmy muszą działać i stać w tym samym mieście. Firmy po fuzji nie połączysz drugi raz, ale możesz ją dalej rozbudowywać. Gdy stoi (sabotaż, brak ludzi), przestaje rosnąć.'));
    } };
    T.kolej = { g: 'Gospodarka', i: '🚆', t: 'Kolej, porty i mobilizacja', h: () => {
      const K = R.kolej, P = R.port;
      return s('Kolej', tab(['Poziom', 'PKB z budynków', 'Podwójna dostawa od sąsiada', 'Mobilizacja'], [1, 2, 3, 4].map(i => [`<b>${i}</b>`, `+${pr(K.pkb[i])}`, pr(K.dostawa[i]), `siła ×${l(K.mobilizacja[i], 2)}`])))
        + s('Port', tab(['Poziom', 'PKB z budynków', 'Podwójna dostawa morska', 'Limit kontraktów'], [1, 2, 3, 4].map(i => [`<b>${i}</b>`, `+${pr(P.pkb[i])}`, pr(P.dostawa[i]), `+${Math.floor(R.kontrakty.port * R.rozbudowa.zyski[i] + 1e-9)}`])), p(`Liczy się najlepszy działający port. Podwójna dostawa poprawia relacje z dostawcą o ${P.relacje}. Port jest potrzebny do budowy floty.`))
        + s('Mobilizacja', p(`Zwiększa siłę wojska do końca tury. Kosztuje ${R.mobilizacja.sur.zelazo} 000 t rudy i ${R.mobilizacja.sur.ropa} 000 t ropy. Bez kolei nie ma mobilizacji. Przycisk: Sklep → Zbrojenia → Koszary.`));
    } };
    T.gospodarkaWojenna = { g: 'Gospodarka', i: '⚙️', t: 'Gospodarka wojenna', h: () => {
      const G = R.gospodarkaWojenna;
      return s('Zbrojenia same się opłacają (zawsze)', w('Fabryka bez zamówień', '+2 mld $ PKB (poziom 2)'), w('Fabryka z zamówieniami', `+${G.pkbPraca} mld $ PKB`), w('Fabryka z zamówieniami w czasie wojny', `+${G.pkbWojna} mld $ PKB`), w('Sprzedaż sprzętu za granicę', `dostajesz całą zapłatę i jeszcze ${pr(G.eksport)}`))
        + s('Tryb wojenny (przycisk w Sklep → Zbrojenia)', w('Produkcja fabryk zbrojeniowych', `<span class="zielony">+${pr(G.produkcja)}</span>`), w('Ceny sprzętu z własnych fabryk', `<span class="zielony">−${pr(G.rabat)}</span>`), w('PKB firm', `<span class="czerwony">−${pr(G.firmy)}</span>`), w('Poziom docelowy poparcia', `<span class="czerwony">−${Math.abs(G.poparcie) * krok('stabilnosc')}%</span>`), w('Zmiana trybu', `najwcześniej po ${G.tury} turach`))
        + s('Kiedy warto', p('Gdy masz kilka zajętych fabryk i mało firm albo gdy szybko potrzebujesz sprzętu. Przy wielu firmach tryb wojenny kosztuje więcej, niż daje.'));
    } };
    T.firmyZagraniczne = { g: 'Gospodarka', i: '🌐', t: 'Firmy zagraniczne', h: () => {
      const I = R.inwestycje;
      return s('Poziomy', tab(['Poziom', 'Tobie (PKB)', 'Gospodarzowi (PKB)', 'Koszt'], I.zyski.slice(1).map((x, i) => [`<b>${i + 1}</b>`, `+${l(I.pkb * x)} mld $`, `+${l(I.pkbGospodarza * x)} mld $`, i ? `ulepszenie ${kasa(I.koszt * I.ulepszenie[i + 1])}` : `nowa ${kasa(I.koszt)}`])))
        + s('Nowa firma', w('Relacje', `co najmniej ${I.relacje}`), w('Budowa', tur(I.tury)), w('Najwięcej', `${I.max} firm, po ${I.naPanstwo} w jednym państwie`), w('Każda następna', 'droższa o 15%'), w('Relacje z gospodarzem', '+6'))
        + s('Wykup istniejącej firmy', w('Cena', `${l(I.krotnosc)}× tego, co w nią włożono`), w('Relacje', `co najmniej ${I.wykupRelacje}`), w('Działa', 'od razu, jako twoja firma zagraniczna'), w('Państwu zostaje', `co najmniej ${I.zostaje} firm`), w('Od drugiego gracza', 'tylko za jego zgodą'))
        + s('Zamknięcie i ryzyko', w('Zamykasz swoją', `wraca ${pr(I.zwrot)} pieniędzy, relacje −5`), w('Zamykasz cudzą u siebie', `relacje −${I.zamkniecie}, tracisz jej wkład w PKB`), w('Gospodarz przejmuje firmę', `gdy wybuchnie wojna albo relacje spadną do ${I.nacjonalizacja}`));
    } };

    // ---------------------------------------------------------------- Surowce
    T.kontrakty = { g: 'Surowce', i: '📦', t: 'Kontrakty surowcowe', h: () => {
      const K = R.kontrakty;
      return s('Jak działają', p('Wybierasz dostawcę, ilość na turę i czas. Cena jest stała przez cały kontrakt. Pierwsza dostawa wyrusza od razu, każda dociera turę później. Podaż dostawcy jest wspólna – kto pierwszy podpisze, ten ma.'), w('Komputer nie wykupi wszystkiego', `${pr(K.komputer.wolne)} podaży zostaje dla graczy, a jeden komputer bierze najwyżej ${pr(K.komputer.udzial)}`), w('Mocarstwo jako dostawca', `sprzedaje za ${pr(K.mocarstwo.min)}–${pr(K.mocarstwo.max)} ceny świata`))
        + s('Rabat za długość', Object.entries(K.czas).map(([t, m]) => w(`${t} tur`, m < 1 ? `<span class="zielony">−${pr(1 - m)}</span>` : 'zwykła cena')).join(''))
        + s('Co zmienia cenę', w('Losowe wahania co turę', `±${pr(K.wahania)} u każdego dostawcy`), w(`Relacje ${K.przyjazne} i więcej`, `−${pr(K.rabatPrzyjazny)}`), w(`Relacje poniżej ${K.chlodne}`, `+${pr(K.doplataChlodna)}`), w(`Relacje poniżej ${K.minRelacje}`, 'dostawca odmawia'), w('Umowa handlowa', `−${pr(K.rabatUmowy)}`), w('Sojusz', `−${pr(R.sojusz.kontrakty)}`), w('Twoja ambasada / konsulat u dostawcy', `−${pr(R.placowki.ambasada.rabat)} / −${pr(R.placowki.konsulat.rabat)}`), w('Jego ambasada / konsulat u ciebie', `−${pr(R.placowki.ambasada.rabat)} / −${pr(R.placowki.konsulat.rabat)}`), w('Twoje ubogie złoże', `−${pr(R.zloza.importUbogie)}`), w('Twój satelita', `−${pr(K.rabatSatelity)}`))
        + s(`Cło ${pr(K.clo)}`, p('Płacisz je do każdej dostawy między państwami. Gdy towar jedzie lądem przez inne kraje, one dzielą się tym cłem. Gdy ty leżysz na trasie, cło trafia do ciebie.'))
        + s('Ile kontraktów naraz', w('Na start', K.limit), w(`Każde ${K.dyplomacja * krok('dyplomacja')} placówek ponad 50`, '+1'), w('Port na poziomie 2', `+${K.port}`), w('Umowa handlowa', `+${K.umowa}`))
        + s('Kłopoty', w('Blokada szlaku', 'dostawy morskie stoją (nie płacisz, ale czas biegnie)'), w('Dostawca prowadzi wojnę', `przysyła ${pr(K.wojnaDostawcy)}`), w('Brak pieniędzy', `dostawa przepada, ${K.brakMax} takie tury z rzędu zrywają kontrakt`), w('Zerwanie', `kara: wartość ${K.kara} dostaw, relacje −${K.relacjeZerwania}`), w('Wojna między wami', 'kończy kontrakt bez kary'));
    } };
    T.przemyt = { g: 'Surowce', i: '🕶️', t: 'Czarny rynek (przemyt)', h: () => {
      const C = R.kontrakty.czarny;
      return s('Czym się różni od zwykłego kontraktu', w('Cena', `<span class="czerwony">+${pr(C.cena - 1)}</span>`), w('Tempo', `<span class="zielony">${C.naTure} dostawy na turę</span>`), w('Cło', '<span class="zielony">nie ma</span>'), w('Blokady, sankcje, embargo i złe relacje', '<span class="zielony">nie przeszkadzają</span>'), w(`Małe dostawy (do ${M.ilosc('ropa', C.odReki)} albo ${M.ilosc('uran', C.odReki)})`, '<span class="zielony">docierają od razu</span>'), w('Większe dostawy', 'docierają w następnej turze'), w('Ile naraz', `${C.max} – poza zwykłym limitem kontraktów`))
        + s('Ryzyko wykrycia', w('Szansa na turę', `${pr(C.wykrycie)}, −${pr(C.zaWywiad)} za każde ${krok('wywiadZ')} agentów ponad 500 (najmniej ${pr(C.min)})`), w('Skutek', `obu państwom relacje z resztą świata −${C.relacje}, przemyt się kończy`))
        + s('Czego się nie da', p('Nie kupisz przemytu od drugiego gracza, od wroga w czasie wojny ani od państwa, które zakazało sprzedaży tobie.'));
    } };
    T.eksport = { g: 'Surowce', i: '🚢', t: 'Eksport surowców', h: () =>
      s('Jak sprzedawać', p(`Ustaw, ile surowca na turę wystawiasz (najwyżej ${M.ilosc('wegiel', R.kontrakty.eksportMax)} albo ${M.ilosc('uran', R.kontrakty.eksportMax)}) i komu nie sprzedajesz. Kupcy sami podpisują kontrakty, a ty dostajesz całą zapłatę. Kontrakt daje ${pr(R.kontrakty.mocarstwo.min)}–${pr(R.kontrakty.mocarstwo.max)} ceny, sprzedaż od ręki w Sklepie tylko ${pr(R.sprzedaz)}.`), w('Mniejsze kraje', `same kupują część wystawionego towaru, za ${pr(R.kontrakty.krajowy.odMocarstw)} ceny`))
      + s('Dobrze wiedzieć', w('Towar', 'idzie z twoich magazynów'), w('Dwa razy brak towaru', 'kontrakt wygasa, relacje spadają'), w('Wstrzymanie dostaw', `kupiec nie płaci, relacje −${R.wstrzymanie.relacje}`), w('Zerwanie', `kara: wartość ${R.kontrakty.kara} dostaw, relacje −${R.kontrakty.relacjeZerwania}`))
      + s('Tabela zysków', p('Zysk to przychód z eksportu minus koszt tego samego surowca, który dokupujesz w swoich kontraktach. „Zwykła sprzedaż” pokazuje, ile dałby ten towar sprzedany od ręki w Sklepie.')) };
    T.rynek = { g: 'Surowce', i: '💱', t: 'Sprzedaż surowców', h: () => {
      const Q = R.rynek;
      return s('Sprzedaż od ręki', w('Porcja', `${M.ilosc('wegiel', Q.porcja)} albo ${M.ilosc('uran', Q.porcja)}`), w('Najwięcej', `${Q.naTure} porcji jednego surowca na turę`), w('Cena', `${pr(R.sprzedaz)} ceny bazowej (złoto 70%)`), w('Każda porcja', `obniża cenę na całym świecie o ${pr(Q.spadek)} (najniżej do ${pr(Q.min)})`), w('Co turę', `cena wraca o ${pr(Q.odbicie)}`))
        + s('Złoto', p('Bank złota, rezerwa i zakupy za złoto mają osobną stronę w „Dane”.'));
    } };
    T.cenySwiata = { g: 'Surowce', i: '🌍', t: 'Światowe ceny surowców', h: () => {
      const C = Fi.ceny;
      return s('Zasady', p('Im więcej świat zużywa i zamawia surowca, a im mniej go wydobywa, tym jest droższy. Cena działa na nowe kontrakty i na sprzedaż.'), w('Zakres', `od ${pr(C.min)} do ${pr(C.max)} zwykłej ceny`), w('Zmiana', `zwykle najwyżej ${pr(C.krok)} na turę`), w('Nagłe skoki', `${pr(C.wstrzas)} szans na turę: jeden surowiec drożeje albo tanieje o ${pr(C.wstrzasIle[0])}–${pr(C.wstrzasIle[1])} na ${tur(C.wstrzasTury)}`), w('Podpisane kontrakty', 'zachowują swoją cenę'));
    } };
    T.towary = { g: 'Surowce', i: '🏭', t: 'Stal i paliwo', h: () => {
      const P = Fi.przerob, li = o => Object.entries(o).map(([x, q]) => `${M.SUROWCE[x].nazwa.toLowerCase()} ${M.ilosc(x, q)}`).join(' + '), z = R.zbrojenia.stal;
      return s('Skąd je wziąć', w('Huta (poziom 2)', `${li(P.huta.z)} → ${li(P.huta.na)} na turę`), w('Rafineria (poziom 2)', `${li(P.rafineria.z)} → ${li(P.rafineria.na)} na turę`), w('Kontrakt', 'kupujesz gotowy towar od innych krajów'))
        + s('Do czego', w('Stal', `czołgi, wozy i okręty (${z.fabryki.map(x => M.BUDYNKI[x].nazwa.toLowerCase()).join(', ')})`), w('Paliwo', 'wojsko w czasie wojny, ataki i operacje'), w('Wojna bez paliwa', `wojsko pali ${l(Fi.ropaZaPaliwo)}× więcej zwykłej ropy`));
    } };
    T.zloto = { g: 'Surowce', i: '🥇', t: 'Złoto: bank, rezerwa i zakupy', h: () => {
      const B = R.bank, C = M.ZDOLNOSCI.banki;
      return s('🏛️ Rezerwa złota', p('Złoto w banku jest pokryciem twojej waluty. Im więcej go masz w stosunku do gospodarki, tym wyższe podatki.'), w('Najwięcej', `<span class="zielony">+${pr1(B.rezerwa.podatki)} podatków</span> (Szwajcaria +${pr1(B.rezerwa.podatki * C.rezerwa)})`), w('Pełna rezerwa', `złoto w banku (razem z premią) warte ${l(B.rezerwa.tury)}× tyle, co podatki z jednej tury (1% PKB)`), w('Większa gospodarka', 'potrzebuje więcej złota'))
        + s('🏦 Bank złota', w('Złoto w banku', `drożeje o ${pr1(B.procent)} na turę (Szwajcaria ${pr1(C.bankProcent)}), najwyżej +${pr(B.max)}`), w('Premia', 'tylko przy sprzedaży prosto z banku; wypłata do magazynu ją zeruje'))
        + s('Zakupy za złoto', Object.values(M.ZA_ZLOTO).map(P => w(`${P.ikona} ${esc(P.nazwa)}`, `${esc(P.opis)} – ${M.ilosc('zloto', P.ile)}`)).join(''), w('Jak często', 'każdą rzecz raz na turę'), w('Cena', 'po każdym zakupie tej samej rzeczy rośnie o 25% ceny początkowej'), w('Skąd złoto', 'najpierw z magazynu, potem z banku'))
        + s('Większe zyski ze złota', p(`Bonus „${esc(M.PREMIE.zloto.nazwa)}” podnosi cenę złota i jego wzrost w banku nawet o ${pr(M.PREMIE.zloto.wartosci[4])}.`));
    } };
    T.zloza = { g: 'Surowce', i: '⛏️', t: 'Złoża i kopalnie', h: () => {
      const Q = R.zloza;
      return s('Stopnie złoża', tab(['Złoże', 'Wydobycie kopalni', 'Cena kopalni'], Q.nazwy.map((x, i) => [`<b>${esc(x)}</b>`, `×${l(Q.mnoznik[i], 2)}`, pr(Q.cenaKopalni[i])])), p(`Brak złoża liczy się jak ubogie. Na ubogim kopalnia jest słabsza, ale kontrakty na ten surowiec są tańsze o ${pr(Q.importUbogie)}.`))
        + s('Kraj bez złóż', w('Więcej kontraktów', `+1 miejsce za każde ${Q.wyrownanie.na} ubogie złoża z czterech: węgiel, gaz, ropa, żelazo`), w('♻️ Zakład recyklingu', `na poziomie 2 co turę po ${M.ilosc('zelazo', Q.recykling.sur.zelazo)} rudy, węgla, gazu i ropy oraz ${M.ilosc('rzadkie', Q.recykling.sur.rzadkie)} metali rzadkich; surowca z ubogiego złoża ×${l(Q.recykling.ubogie)}`), w('Kopalnie za granicą', `limit ${Q.zagranica.maxUbogi} zamiast ${Q.zagranica.max}`))
        + s('⛏️ Kopalnie za granicą', p('Kupujesz kopalnię w mniejszym kraju, który ma złoże. Surowiec płynie do ciebie co turę bez kontraktu i bez twoich pracowników.'), w('Gdzie', 'Kontrakty → Złoża państw; tylko kraje, które nie są mocarstwami'), w('Koszt', `${Q.zagranica.krotnosc}× wartość wydobycia jednej tury, każda następna +${pr(Q.zagranica.wzrost)}`), w('Budowa', tur(Q.zagranica.tury)), w('Relacje', `co najmniej ${Q.zagranica.relacje}`), w('W jednym kraju', `najwyżej ${Q.zagranica.naPanstwo} twoje`), w('Wojna z tym krajem', '<span class="czerwony">kopalnia przepada</span>'), w('Ktoś podbije ten kraj', 'kopalnię przejmuje zdobywca'), w('Sprzedaż', `wraca ${pr(R.inwestycje.zwrot)} pieniędzy`))
        + s('Wyczerpywanie', p(`Po wydobyciu mniej więcej ${Q.wyczerpanie}-krotności zwykłej ilości złoże spada o stopień. Ubogie już nie spada. Licznik „do wyczerpania” jest w Sklep → Surowce.`))
        + s('Podbój', p('Zdobycie ziemi eksportera daje ci złoże jego surowca i połowę jego eksportu co turę.'))
        + s('Przetwórstwo', p(`Gdy co najmniej ${pr(Q.przetworstwo.prog)} zużywanych surowców przychodzi z kontraktów, twoje firmy dają +${pr(Q.przetworstwo.pkb)} PKB.`));
    } };
    T.utrzymanie = { g: 'Surowce', i: '🔥', t: 'Zużycie surowców', h: () =>
      s('Obywatele', w('Na 1 mln mieszkańców co turę', `po ${M.ilosc('wegiel', R.zuzycieObywateli.wegiel)} węgla, gazu i ropy`), w('Żywność', `${M.ilosc('zywnosc', Fi.rola.zuzycie)} na 1 mln mieszkańców`), w('Elektrownie', 'zmniejszają zużycie węgla, gazu i ropy'), w('Gdy zabraknie', `poziom docelowy poparcia spada o ${l(-R.stabilnosc.braki * 5)}%`))
      + s('Wojsko', w('Piechota', 'ruda żelaza i trochę ropy'), w('Sprzęt', 'ropa – ile pali, widać w „Dane” przy sprzęcie'), w('W czasie wojny', `${R.zuzycieWojna}× więcej, a zamiast ropy paliwo`), w('Gdy zabraknie', 'wojsko walczy z połową siły')) };
    T.szlaki = { g: 'Surowce', i: '⚓', t: 'Szlaki morskie, cieśniny i tranzyt', h: () =>
      s('Szlaki morskie', p('Każde państwo korzysta ze szlaku najbliższego swojej stolicy. Tamtędy płyną jego dostawy i handel.'), w('Blokada szlaku', `${tur(R.szlaki.blokadaTury)}: dostawy morskie stoją, a umowy handlowe dają połowę`), w('Relacje', `−${R.szlaki.relacje} z każdym, kto korzysta ze szlaku`), w('Przejęcie statków', `zabiera najcenniejszy transport; okradzione państwo jest potem bezpieczne przez ${tur(R.szlaki.konwoj)}`))
      + s('Cieśniny i kanały', p('Kto kontroluje cieśninę, może ją zamknąć przed wybranym państwem.'), w('Skutek', `jej surowce droższe o ${pr(R.blokadaCena - 1)} i idą turę dłużej`), w('Relacje z zablokowanym', '−30'), w('Cudza cieśnina', `namów właściciela w negocjacjach (na ${R.blokadaTury} tur)`))
      + s('Tranzyt koleją', p(`Dostawa między krajami bez wspólnej granicy może jechać lądem przez ${R.tranzyt.kraje} państwa. Kraj na trasie może ją blokować: +${pr(R.tranzyt.cena)} ceny, tura dłużej, relacje −${R.tranzyt.relacje}.`)) };

    // -------------------------------------------------------------- Dyplomacja
    T.relacje = { g: 'Dyplomacja', i: '💛', t: 'Relacje i pomoc', h: () =>
      s('Przyjaciele', p(`Przyjazne państwo ma z tobą relacje +${R.przyjazn.prog} albo lepsze.`), w('Podatki', `+${pr(R.przyjazn.podatki)} za każde (najwyżej ${R.przyjazn.max})`), w('Spokój', 'nie użyje przeciw tobie operacji wojskowych'), w(`Umowa handlowa przy relacjach +${R.przyjazn.umowaProg}`, `warta ${l(R.przyjazn.umowaMnoznik)} raza więcej`))
      + s('Jak poprawić relacje', w('Ambasada / konsulat', `+${R.placowki.ambasada.relacje} / +${R.placowki.konsulat.relacje} co turę`), w('Firma zagraniczna', '+6'), w('Kontrakt surowcowy', `+${R.kontrakty.relacje}`), w('Pakt o nieagresji', `+${R.pakt.start} od razu i +${R.pakt.relacje} co turę`), w('Pomoc (pieniądze, surowce)', 'tym więcej, im większa wobec jego gospodarki')) };
    T.sojusze = { g: 'Dyplomacja', i: '🛡️', t: 'Sojusze', h: () => {
      const S = R.sojusz, P = R.pomocSojusznika;
      return s('Co daje sojusz', w('Wspólne manewry', `+${pr(S.manewry)} siły wojsk za sojusznika (najwyżej +${pr(S.manewry * S.manewryMax)})`), w('Ochrona przed wywiadem', `obce operacje tajne trudniejsze o ${pr(S.wywiad)} za sojusznika`), w('Kontrakty', `−${pr(S.kontrakty)}`), w('Raporty zwiadu', 'wymieniacie się nimi (można wyłączyć)'), w('Technologia', 'słabszy powoli dogania silniejszego'))
        + s('Gdy ktoś napadnie sojusznika', w('Sojusznicy graniczący z napastnikiem', 'wypowiadają mu wojnę'), w('Pozostali', `pomagają bez wojny: do ${P.max} najsilniejszych, liczy się ${pr(P.sila)} ich siły`))
        + s('🆘 Prośba o pomoc', w('Jak często', `raz na ${tur(R.prosba.tury)}`), w('Co dostajesz', 'pieniądze i brakujący surowiec'), w('W czasie wojny', `też kontyngent na ${tur(P.kontyngent.tury)}: ${Math.round(P.kontyngent.kroki * krok('wojsko'))} tys. żołnierzy i ${pr(P.kontyngent.sprzet)} sprzętu`))
        + s('🤝 Wspólny atak', p(`Sojusznik wypowiada wojnę razem z tobą i wysyła ${pr(R.wspolny.czesc)} piechoty i sprzętu lądowego (po ${R.wspolny.tury} turach, ${R.wspolny.daleko} bez wspólnej granicy). Zdobyte miasta dzielicie, pokonany może być waszym wspólnym satelitą.`))
        + s('Zerwanie', p('Relacje −30.'));
    } };
    T.charaktery = { g: 'Dyplomacja', i: '🎭', t: 'Przywódcy i dawne krzywdy', h: () => { const Q = R.rywale.krzywdy, G = Q.zgoda;
      return s('Charakter przywódcy', p('Każde mocarstwo komputera ma stały charakter, losowany na początku gry. Poznasz go dzięki placówce, sojuszowi albo zwiadowi dyplomatycznemu.'), Object.values(M.OSOBOWOSCI).map(x => w(`${x.ikona} ${x.nazwa}`, x.opis)).join(''))
        + s('Krzywdy (0–100)', w('Wypowiedzenie wojny', `+${Q.wojna}`), w('Zabrana ziemia', `+${Q.ziemia} za każdy teren`), w('Przyjęte ultimatum', `+${Q.ultimatum}`), w('Uderzenie bronią masowego rażenia', `+${Q.uderzenie}`), w('Zrobienie z kraju satelity albo przewrót', `+${Q.satelita}`), w('Upływ czasu', `−${l(Q.spadek)} na turę`), w('Skutek', 'co 5 punktów to 1 punkt relacji mniej przy każdej propozycji'))
        + s('🔥 Odwieczny wróg', w('Od', `${Q.wrog} punktów krzywdy`), w('Relacje', `najwyżej ${Q.sufit < 0 ? '−' : ''}${Math.abs(Q.sufit)}`), w('Front', `obie strony +${pr(Q.sila)} siły`))
        + s('🕊️ Pojednanie', w('Koszt', kasa(G.koszt)), w('Skutek', `krzywdy obu stron −${G.ile}, relacje +${G.relacje}`), w('Warunek', `relacje co najmniej −${Math.abs(G.min)}, raz na ${tur(G.przerwa)}`)); } };
    T.wiadomosci = { g: 'Dyplomacja', i: '✉️', t: 'Wiadomości od rywali', h: () => { const Q = R.rywale.wiadomosci;
      return s('Odpowiedzi', w('Uprzejma', `relacje +${Q.mila}`), w('Stanowcza', `relacje −${-Q.ostra}, poparcie +${l(Q.poparcie * 5)}%`), w('Brak odpowiedzi', 'bez skutków')) + s('Kto pisze', p(`Najwyżej ${Q.naTure} wiadomości na turę: od sąsiadów, przyjaciół i wrogów. Treść zależy od tego, co się między wami dzieje, i od charakteru przywódcy.`)); } };
    T.koalicja = { g: 'Dyplomacja', i: '🤝', t: 'Koalicja przeciw liderowi', h: () => { const Q = R.rywale.koalicja;
      return s('Kiedy powstaje', w('Lider ma', `co najmniej ${pr(Q.prog)} którejś drogi do zwycięstwa`), w('Chętnych', `co najmniej ${Q.min} mocarstwa`), w('Kończy się', `gdy lider spadnie poniżej ${pr(Q.koniec)} albo po ${tur(Q.tury)}`))
        + s('Co daje', w('Członkowie między sobą', `relacje +${Q.relacje} na turę`), w('Członkowie z liderem', `relacje −${Q.lider} na turę`), w('Wojna z liderem', `członkowie mają +${pr(Q.sila)} siły na froncie`))
        + s('Gdy jest przeciw tobie', w('Przekupienie jednego państwa', kasa(Q.przekup)), w('Jak często', 'jedno państwo na turę'), w('Skutek', `państwo odchodzi na ${tur(Q.przerwa)}, relacje +10`)); } };
    T.decyzje = { g: 'Twój kraj', i: '⚖️', t: 'Trudne decyzje', h: () => { const Q = R.rywale.dylematy;
      return s('Zasady', p(`Co ${tur(Q.co)} w kraju dzieje się coś, co wymaga wyboru. Przy każdej możliwości widać od razu wszystkie skutki.`), w('Czas', 'do końca tury'), w('Bez wyboru', 'dzieje się ostatnia możliwość z listy'), w('Kwoty', 'zależą od twoich podatków')); } };
    T.wydarzeniaEpoki = { g: 'Dyplomacja', i: '📰', t: 'Wydarzenia z epoki', gdy: () => !UI.stan || M.wydarzeniaEpoki(UI.stan).length > 0, h: () => { const l0 = M.wydarzeniaEpoki(UI.stan), dat = l0.filter(x => x.rok), los = l0.filter(x => !x.rok);
      return (dat.length ? s('Z datą', p('Te wydarzenia przychodzą w prawdziwych datach.'), dat.map(x => w(`${['I', 'II', 'III', 'IV'][x.kw - 1]} kw. ${x.rok}`, `${x.t}: ${x.o}`)).join('')) : '') + (los.length ? s('Losowe', p(`Najwyżej jedno na ${tur(R.rywale.epoka.co)}.`), los.map(x => w(`${x.ikona} ${x.t}`, x.o)).join('')) : ''); } };
    T.umowy = { g: 'Dyplomacja', i: '📜', t: 'Umowy handlowe i pakty', h: () =>
      s('Umowa handlowa', w('Podatki', `+${pr(R.podatkiUmowa)} dla obu stron`), w('Kontrakty', `+${R.kontrakty.umowa} miejsce i −${pr(R.kontrakty.rabatUmowy)} u tego partnera`), w('Staż', `co ${tur(R.staz.co)} podatki +${pr(R.staz.podatki)} (najwyżej +${pr(R.staz.podatki * R.staz.max)}) i relacje +${R.staz.relacje}`), w('Ile umów', `${R.umowyBaza} i +1 za każde ${2 * krok('dyplomacja')} placówek ponad 50`), w('Blokada twojego szlaku', 'dochód z umów o połowę mniejszy'), w('Zerwanie', 'relacje −15'))
      + s('🕊 Pakt o nieagresji', w('Trwa', `${R.pakt.tury} tur`), w('Relacje', `+${R.pakt.start} od razu, +${R.pakt.relacje} co turę`), w('Złamanie paktu', `−${R.pakt.stabilnosc * 5}% poparcia i −${R.pakt.opinia} relacji z każdym mocarstwem`), w('Komputer', 'nie łamie paktów')) };
    T.placowki = { g: 'Dyplomacja', i: '🏛️', t: 'Ambasady i konsulaty', h: () => {
      const P = R.placowki, A = P.ambasada, K = P.konsulat, GA = P.gospodarz.ambasada, GK = P.gospodarz.konsulat, d = krok('dyplomacja');
      return s('Co ma właściciel', tab(['', 'Konsulat', 'Ambasada'], [['Cena podstawowa', kasa(K.koszt), kasa(A.koszt)], ['Siła dyplomacji', `+${l(K.dyplomacja * d)} placówek`, `+${l(A.dyplomacja * d)} placówek`], [`Relacje co turę (do +${P.relacjeMax})`, `+${K.relacje}`, `+${A.relacje}`], ['Kontrakty u gospodarza', `−${pr(K.rabat)}`, `−${pr(A.rabat)}`], ['Negocjacje', `jak +${K.negocjacje} relacji`, `jak +${A.negocjacje} relacji`], ['Szansa zwiadu u gospodarza', `+${pr(GK.zwiad)}`, `+${pr(GA.zwiad)}`], ['Koszt wywiadu u gospodarza', `−${pr(GK.wywiad)}`, `−${pr(GA.wywiad)}`]]))
        + s('Co ma państwo, w którym stoi', tab(['', 'Konsulat', 'Ambasada'], [['Podatki', `+${pr1(GK.podatki)}`, `+${pr1(GA.podatki)}`], ['Siła dyplomacji', `+${l(GK.dyplomacja * d)} placówki`, `+${l(GA.dyplomacja * d)} placówki`], ['Kontrakty u właściciela', `−${pr(K.rabat)}`, `−${pr(A.rabat)}`], ['Ryzyko', 'łatwiejszy zwiad i tańszy wywiad', 'łatwiejszy zwiad i tańszy wywiad']]), p(`Podatki z cudzych placówek rosną razem najwyżej o ${pr(P.gospodarz.podatkiMax)}.`))
        + s('Zasady', w('Każda następna placówka', `droższa o ${pr(P.wzrost)}`), w('Relacje', `co najmniej ${P.minRelacje}`), w('Zamykasz swoją', `wraca ${pr(P.zwrot)} ceny, relacje −5`), w('Zamykasz cudzą u siebie', `relacje −${P.wyrzucenie.ambasada} (ambasada) albo −${P.wyrzucenie.konsulat} (konsulat)`), w('Wojna', 'zamyka placówki obu stron'));
    } };
    T.negocjacje = { g: 'Dyplomacja', i: '⚖️', t: 'Negocjacje i targowanie', h: () => {
      const G = R.targi, U = R.udogodnienia;
      return s('Jak państwo ocenia ofertę', p('Porównuje, ile dostaje, z tym, ile chce. Po odrzuceniu oferty zobaczysz obie kwoty. Im lepsze relacje, twoja ambasada i silniejsza dyplomacja, tym mniej trzeba dopłacić.'))
        + s('Odrzucone oferty', w(`Pierwsze ${G.gratis}`, '<span class="zielony">nic nie kosztują, żądania się nie zmieniają</span>'), w(`Od ${G.gratis + 1}. oferty`, `<span class="czerwony">relacje −${G.relacje} i żądania +${pr(G.drozej)} za każdą</span>`), w('Państwo zapomina', `po ${G.pamiec} turach albo po zawarciu układu`))
        + s('🗣️ Targuj się', w('Kiedy', 'po odrzuconej ofercie'), w('Ile razy', `najwyżej ${G.proby} próby`), w('Szansa', `około ${pr(G.szansa)}; rośnie z dyplomacją i relacjami`), w('Udana próba', `żądania −${pr(G.min)} do −${pr(G.max)} (razem najwyżej −${pr(G.limit)})`), w('Nieudana próba', 'nic się nie zmienia'))
        + s('Udogodnienia, które możesz dołożyć', w('🪖 Wysłanie wojsk', `${Math.round(U.wojska.kroki * krok('wojsko'))} tys. żołnierzy i ${pr(U.wojska.sprzet)} sprzętu na ${tur(U.wojska.tury)}, potem wracają`), w('🤝 Obietnica inwestycji', `masz ${tur(U.obietnica.tury)} na otwarcie tam firmy; niespełniona: relacje −${U.obietnica.kara}, a z mocarstwami −${U.obietnica.opinia}`), w('🔬 Technologia', `on zyskuje ${l(U.technologia.zysk * krok('technologia'))} tys. naukowców, ty tracisz ${l(U.technologia.strata * krok('technologia'))} tys.`), w('🏢 Firma', 'oddajesz albo dostajesz firmę wybranego poziomu'), w('📜 Przywileje handlowe', `${pr(R.przywilejProcent)} podatków przez ${R.przywilejTury} tur`), w('⛔ Embargo', `brak handlu ze wskazanym państwem przez ${R.embargo.tury} tur`), w('⚓ Blokada cieśniny', `przez ${R.blokadaTury} tur`), w('📦 Kontrakt surowcowy', 'także gdy dostawca nie ma wolnej oferty na rynku'));
    } };
    T.satelity = { g: 'Dyplomacja', i: '⛓️', t: 'Państwa satelickie', h: () => {
      const S = R.satelita, K = R.kontyngent, N = R.niezaleznosc;
      return s('Zasady', w('Jak powstaje', 'zapis w traktacie pokojowym albo twój wybór po wygranej wojnie'), w('Satelita', `na początku oddaje ${pr(S.trybut)} podatków, nie zawiera sojuszy, nie wypowiada wojen`), w('Patron', `+${S.potega} potęgi za każdego`), w('Koniec', 'bunt (wojna z patronem), powstanie, uwolnienie, wykup albo przewrót'))
        + s('⛓ Rozkazy patrona', p('Przycisk „Rozkazy” w Dyplomacji albo w panelu kraju.'), w('Podatki i surowce', `suwaki od 0 do 100%, co ${R.zaleznosc.krok}%`), w('Izolacja', 'kraj handluje i rozmawia tylko z tobą, nie może wykupić niezależności'), w('Zniszcz opozycję', `opór ${R.zaleznosc.opozycja.opor}, raz na ${R.zaleznosc.opozycja.co} tury`), w('Dyktatura', `opór rośnie wolniej (×${l(R.zaleznosc.opor.dlawi)}), a wpływy zdobywasz łatwiej; kraj nie może wykupić niezależności`), w('Oddaj wojsko', `bierzesz ${pr(R.zaleznosc.wojsko.sprzet)} jego sprzętu, opór +${R.zaleznosc.wojsko.opor}`))
        + s('Co za to grozi', w('Opór', `od ${R.zaleznosc.powstanie.od} grozi powstanie, im wyżej, tym większa szansa`), w('Gniew świata', 'za duży wyzysk, izolację i dyktaturę psują się relacje; skłócone mocarstwa mogą nałożyć sankcje'), w('Bieda', `kraj wyzyskiwany ponad ${pr(R.zaleznosc.bieda.od)} biednieje i z czasem daje mniej (do −${pr(R.zaleznosc.bieda.max)})`), w('Bez oporu', `podatki do ${pr(R.zaleznosc.bezOporu)}`))
        + s('🪖 Kontyngent', p(`Patron i satelita mogą się poprosić o ${Math.round(K.kroki * krok('wojsko'))} tys. żołnierzy i ${pr(K.sprzet)} sprzętu na ${K.tury} tur, a także o pieniądze i surowiec. Relacje −${K.relacje}.`))
        + s('🕊 Wykup niezależności', p(`Satelita oddaje patronowi na stałe ${pr(N.wykup)} firm i fabryk.`));
    } };
    T.ultimatum = { g: 'Dyplomacja', i: '✉️', t: 'Ultimatum', h: () => {
      const K = R.koncesje;
      return s('Warunki', w('Przewaga', `twoja siła co najmniej ×${l(K.przewaga)} wobec jego obrony`), w('Jak często', `jedno na turę, to samo państwo raz na ${K.przerwa} tur`), w('Samo postawienie', `relacje −${K.relacje}, z jego przyjaciółmi −${K.opinia}`))
        + s('Szansa, że ustąpi', w('Rośnie', 'z przewagą, twoją dyplomacją i wspólną granicą'), w('Maleje', 'gdy ma wysokie poparcie albo ty już prowadzisz wojnę'), w('Twój satelita', 'ustępuje dużo łatwiej'))
        + s('Gdy ustąpi', p(`Koncesja działa ${K.tury} tur. Pozostałe państwa patrzą na to źle: relacje −${K.przyjete}.`))
        + s('Gdy odmówi', p(`Relacje −${K.odmowa}, jego poparcie lekko rośnie, a ty przez ${tur(K.casus)} możesz wypowiedzieć wojnę bez utraty poparcia.`));
    } };
    T.sankcje = { g: 'Dyplomacja', i: '🚫', t: 'Sankcje i embargo', h: () =>
      s('Sankcje (tylko mocarstwa)', w('Trwają', `${R.sankcje.tury} tur`), w('Podatki celu', `−${pr(R.sankcje.podatki)} za każde mocarstwo (razem najwyżej −${pr(R.sankcje.max)})`), w('Kontrakty i umowa między wami', 'kończą się'), w('Relacje', `−${R.sankcje.relacje}; zniesienie +${R.sankcje.znies}`), w('Sojusznik', 'możesz go poprosić o dołączenie'))
      + s('Embargo', p(`Państwo przez ${R.embargo.tury} tur nie handluje ze wskazanym krajem. Wymusisz je ultimatum albo wynegocjujesz.`))
      + s('Obejście', p('Przemyt działa mimo sankcji i embarga – z ryzykiem wykrycia.')) };

    // ------------------------------------------------------------------ Wojna
    const wagi = f => Object.entries(R.front[f]).sort((a, b) => b[1] - a[1]).map(([k, x]) => `${M.RODZAJE_WOJSK[k].nazwa.toLowerCase()} ×${l(x, 2)}`).join(', ');
    T.wojna = { g: 'Wojna', i: '⚔️', t: 'Wojna i front', h: () => {
      const P = R.pozycyjna;
      return s('Front', w('Skala', 'od −100 do +100; na końcu tury przesuwa się sam w stronę silniejszego'), w('+100 przy wspólnej granicy', 'zdobywasz terytorium, front wraca do 0'), w('Miasta na tej ziemi', 'dopóki się bronią, front stoi na 99; każda udana operacja na froncie zajmuje wtedy jedno miasto, szturm też'), w('+100 bez wspólnej granicy albo o ostatnie terytorium', `wróg kapituluje i oddaje ${pr(R.wojna.kontrybucja)} skarbca, a ty wybierasz: wcielasz kraj albo robisz z niego satelitę`), w('Okupacja', 'front +40 to 40% spornej ziemi; budynki za linią frontu pracują dla okupanta'))
        + s('Co liczy się do siły', w('Front lądowy', wagi('lad')), w('Front morski', wagi('morze')), w('Obrońca', `+${pr(R.wojna.obronca - 1)}`), w('Technologia wojska', `+${pr(R.zbrojenia.technologia)} za poziom`), w('Sojusznicy w tej samej wojnie', `${pr(R.wojna.sojusznik)} ich siły`), w('Sojusznicy pomagający bez wojny', `${pr(R.pomocSojusznika.sila)} ich siły`), w('Wyszkolenie i doświadczenie', `do +${pr(R.dowodzenie.wyszkolenie.max)} i do +${pr(R.dowodzenie.doswiadczenie.max)}`), w('Brak surowców dla wojska', 'połowa siły'), w('Sprzęt mocny / słaby przeciw', 'liczy się to, co ma wróg'))
        + s('Postawa (raz na turę)', w('Natarcie', `+${pr(P.natarcie - 1)} siły, co turę giną ${Math.round(P.straty * krok('wojsko'))} tys. żołnierzy`), w('Równowaga', 'bez zmian'), w('Obrona', `+${pr(P.obrona - 1)} siły, ale nie idziesz naprzód`), w('Wyczerpanie', `im głębiej na terenie wroga, tym słabsze natarcie (do −${pr(P.wyczerpanie)})`))
        + s('Działania wojenne', p('Każde raz na turę przeciw jednemu wrogowi.'), tab(['Działanie', 'Co robi'], Object.values(M.ATAKI).map(A => [`${A.ikona} <b>${esc(A.nazwa)}</b>`, esc(A.opis)])))
        + s('Pokój', p(`Granice zostają jak na froncie. Komputer zgodzi się zostać twoim satelitą dopiero po klęskach: front około −50, utrata ziemi albo dużo słabsze wojsko. Zdobyte terytorium daje jego budynki i ${pr(R.lupy.skarb)} skarbca.`));
    } };
    const Do = R.dowodzenie;
    T.kierunki = { g: 'Wojna', i: '🧭', t: 'Kierunki, zaopatrzenie i pogoda', h: () => {
      const K = Do.kierunki, Q = Do.zaopatrzenie;
      return s('Trzy kierunki frontu', p('Każdy front ma trzy kierunki. Dzielisz na nie wojska, a wynik wojny to ich średnia.'), w('Podział wojsk', `od ${K.min}% do ${K.max}% na kierunek; na początku po równo`), w('Przełamanie (+100)', `wojska przechodzą na pozostałe kierunki i mają tam +${pr(K.przelamanie)} siły`), w('Uderzenia', 'ofensywa i inne działania mogą iść na cały front albo na jeden kierunek (tam działają 3 razy mocniej)'), w('Podział wojsk wroga', 'widać po zwiadzie wojskowym'))
        + s('Zaopatrzenie frontu', w('Każde brakujące 10%', `−${pr1(Q.sila / 10)} siły na tym froncie`), w('Najmniej', `${Q.min}%`), w('Front za morzem / daleko', `${Q.morze}% / ${Q.daleko}%`), w('Każda zajęta ziemia', `${Q.ziemia}% (najwyżej ${Q.ziemiaMax}%)`), w('Partyzanci', 'do −15%'), w('Nalot wroga', `${Q.nalot}% na ${tur(Q.nalotTury)}`))
        + s('Co pomaga', w('Kolej', `+${Q.kolej}% za poziom`), w('Ciężarówki i samoloty transportowe', `do +${Q.ciezarowki}%`), w('Baza w pobliżu', `+${Q.baza}%`), w('Generał logistyk', 'od +20%'), w('Konwoje', `+${Q.konwoj}% na ${tur(Q.konwojTury)}`))
        + s('Pogoda', p('Zależy od pory roku i miejsca. Prognozę widać turę wcześniej. Znawca terenu zmniejsza kary o połowę.'), tab(['Pogoda', 'Natarcie i ruch frontu', 'Samoloty', 'Flota'], Object.values(M.POGODA).map(x => [`${x.ikona} <b>${esc(x.nazwa)}</b>${x.zaop ? ` (zaopatrzenie ${x.zaop}%)` : ''}`, x.natarcie ? `−${pr(x.natarcie)}` : '–', x.lot ? `−${pr(x.lot)}` : '–', x.morze ? `−${pr(x.morze)}` : '–'])));
    } };
    T.dowodzenie = { g: 'Wojna', i: '🎯', t: 'Ćwiczenia i doświadczenie wojska', h: () => {
      const W1 = Do.wyszkolenie, W2 = Do.doswiadczenie;
      return s('Ćwiczenia', w('Pełne wyszkolenie', `+${pr(W1.max)} siły wojska`), w('Kiedy', 'raz na turę, w czasie pokoju'), w('Bez ćwiczeń', `wyszkolenie spada o ${l(W1.spadek)} na turę`), w('Szkoły i licea', 'przyspieszają szkolenie i utrzymują jego poziom'))
        + tab(['Ćwiczenia', 'Wyszkolenie', 'Dodatkowo'], [['<b>Małe</b>', `+${Do.cwiczenia.male.ile}`, '–'], ['<b>Wielkie manewry</b>', `+${Do.cwiczenia.duze.ile}`, `nieprzyjaźni sąsiedzi: relacje −${Do.cwiczenia.duze.sasiedzi}`], ['<b>Z sojusznikiem</b>', `+${Do.cwiczenia.wspolne.ile}`, `sojusznik też się szkoli; relacje +${Do.cwiczenia.wspolne.relacje}`]])
        + s('Doświadczenie', w('Weterani (100)', `+${pr(W2.max)} siły wojska`), w('Każda tura wojny', `+${l(W2.wojna)} za front (najwyżej ${W2.wojny})`), w('Udane działanie wojenne', `+${W2.sukces}`), w('Pokój', `−${l(W2.spadek)} na turę`), w('Nowi rekruci', 'obniżają średnią'));
    } };
    T.generalowie = { g: 'Wojna', i: '🎖️', t: 'Generałowie', h: () => {
      const G = Do.generalowie;
      return s('Zasady', w('Naraz', `najwyżej ${G.max}, na jednym froncie ${G.naWojne}`), w('Kandydaci', `${G.kandydaci} nowych co ${tur(G.co)}`), w('Awans', `po ${G.prog[1]} i ${G.prog[2]} turach walki; premia ×${l(G.mnoznik[2])} i ×${l(G.mnoznik[3])}`), w('Rana', `${pr(G.rana)} szansy na turę walki; przerwa ${tur(G.ranny)}`))
        + s('Specjalności', tab(['Generał', 'Poziom 1', 'Na co działa'], Object.entries(M.GENERALOWIE).map(([id, x]) => [`${window.GraMapa.znak('generalowie', id, 22)} <b>${esc(x.nazwa)}</b>`, `+${x.sztuki ? x.v + ' pkt' : x.pkt ? x.v + '%' : pr(x.v)}`, esc(x.opis)])));
    } };
    T.okupacja = { g: 'Wojna', i: '⛓️', t: 'Okupacja i partyzanci', h: () => {
      const O = Do.okupacja;
      return s('Opór na zajętej ziemi', w('Na początku', `${O.start} ze 100`), w('Budynki', `przy oporze 100 pracują z mocą ${pr(1 - O.praca)}`), w('Partyzanci', `szansa do ${pr(O.partyzanci)} na turę: giną żołnierze i pieniądze`), w('Powstanie', `opór od ${O.powstanie} bez załogi: ${pr(O.powstanieSzansa)} szansy, że ziemia wróci do dawnego państwa`), w('Opór 0', 'okupacja się kończy, ziemia pracuje normalnie'))
        + s('Rządy i załoga', tab(['Wybór', 'Opór na turę', 'Koszt'], O.rzady.map(x => [`<b>${esc(x.nazwa)}</b>`, x.opor, x.relacje ? `relacje ze wszystkimi ${x.relacje}, niższe poparcie` : '–']).concat(O.zaloga.map(x => [`<b>${esc(x.nazwa)}</b>`, x.opor > 0 ? '+' + x.opor : x.opor, x.sila ? `${pr(x.sila)} siły wojska` : '–']))));
    } };
    T.bazy = { g: 'Wojna', i: '🏕️', t: 'Bazy wojskowe za granicą', h: () => {
      const B = Do.bazy;
      return s('Co daje baza', w('Wojna z sąsiadem tego kraju', `+${pr(B.sila)} siły za bazę (najwyżej ${B.max}), zaopatrzenie +${Do.zaopatrzenie.baza}%`), w('Natarcie z bazy', 'atakujesz lądem sąsiadów tego kraju, choć nie masz z nimi granicy'), w('Mały kraj', 'baza daje też stały wpływ'), w('Na mapie', 'złota – twoja, czerwona – wroga, szara – innego państwa'), w('Przegrany front przy bazie', 'tracisz bazę, a nie własną ziemię'))
        + s('Jak ją postawić', w('Mały kraj', 'okno „Wpływy”, od 25% wpływów'), w('Mocarstwo-sojusznik', `musi się zgodzić (relacje od ${B.relacje}); płacisz mu ${kasa(B.koszt)}`), w('Ultimatum', 'ustępstwa wojskowe dają też bazę'), w('Konferencja pokojowa', 'baza jest jednym z warunków'))
        + s('Obca baza u ciebie', w('Bazę sojusznika', 'usuniesz w każdej chwili'), w('Bazę narzuconą', `usuniesz po ${B.usun} turach; relacje −${B.uraz}, a jej właściciel może wypowiedzieć wojnę bez utraty poparcia`));
    } };
    T.konferencja = { g: 'Wojna', i: '🕊️', t: 'Konferencja pokojowa', h: () => {
      const K = Do.konferencja;
      return s('Jak działa', w('Wkład w wojnę', 'punkty za każdy punkt frontu na twoją korzyść i +' + K.ziemia + ' za zdobyte terytorium'), w('Żądanie', `od ${K.min} punktów, gdy front to co najmniej +${K.front} albo masz jego ziemię`), w('Zgoda wroga', 'gdy wyraźnie przegrywa; wojna od razu się kończy'), w('Sojusznicy', 'każdy walczący dostaje własne punkty i wybiera swoje warunki'), w('Czas na wybór', tur(K.czas + 1)))
        + s('Warunki', tab(['Warunek', 'Co daje', 'Cena'], Object.values(M.WARUNKI).map(x => [`${x.ikona} <b>${esc(x.nazwa)}</b>`, esc(M.opisWarunku(x)), `${x.cena} pkt`])), w('Kolejna ziemia', 'o 40% ceny drożej'), w('Małe państwo jako zależne', 'połowa ceny'));
    } };
    T.zasieg = { g: 'Wojna', i: '🧭', t: 'Zasięg i transport morski', h: () => {
      const Q = R.transport, cz = (A, daleko) => {
        if (A.lad) return '<span class="czerwony">niemożliwe</span>';
        const x = [];
        if (A.transport) { const o = Math.max(1, Math.ceil(A.wym.ile / Q.pojazdy)) * (daleko ? Q.daleko : 1); x.push({ typy: ['america'], ile: o }); if (daleko) x.push({ typy: ['burke', 'constellation'], ile: o * Q.eskorta }); }
        for (const y of (A.morze || []).concat(daleko ? A.daleko || [] : [])) x.push(y);
        const b = A.wybrzeze ? 'cel musi mieć wybrzeże' : '';
        return x.length ? x.map(sprzet).join(' + ') + (b ? `; ${b}` : '') : b || 'bez dodatkowego sprzętu';
      };
      const lista = Object.values(M.ATAKI).concat(Object.values(M.SPECJALNE)).filter(A => A.lad || A.transport || A.morze || A.daleko || A.wybrzeze);
      return s('Gdzie leży cel', w('Granica lądowa', 'wszystko działa bez ograniczeń'), w('Za morzem', 'państwo jest sąsiadem przez morze'), w('Daleko', 'państwa w ogóle ze sobą nie sąsiadują'))
        + s('Czołgi nie przepłyną oceanu same', p(`Jeden okręt desantowy przewozi ${Q.pojazdy} pojazdów. Na drugi koniec świata trzeba ${Q.daleko}× więcej okrętów i ${Q.eskorta === 1 ? 'jednego niszczyciela albo fregaty' : Q.eskorta + ' niszczycieli albo fregat'} na każdy z nich.`))
        + s('Co jest potrzebne dodatkowo', tab(['Działanie', 'Za morzem', 'Daleko'], lista.map(A => [`${A.ikona} <b>${esc(A.nazwa)}</b>`, cz(A, false), cz(A, true)])))
        + s('Front przez morze', p(`Bez okrętów desantowych możesz się tylko bronić. Pełne tempo natarcia: ${Q.front.morze} okręt desantowy za morzem, ${Q.front.daleko} przy dalekim celu. Liczą się też okręty sojuszników walczących z tym samym wrogiem.`));
    } };
    T.sprzet = { g: 'Wojna', i: '🏭', t: 'Fabryki i zamawianie sprzętu', h: () => {
      const Z = R.zbrojenia;
      return s('Własna fabryka', w('Produkcja', 'co turę sprzęt za kwotę równą mocy fabryki; gotowe sztuki od razu trafiają do armii'), w('Płatność', 'od razu, pieniądze i surowce'), w('Wyższy poziom fabryki', `szybciej i taniej (do −${pr(Math.max(...Z.rabaty))})`), w('Fabryka z zamówieniami', `daje więcej PKB: +${R.gospodarkaWojenna.pkbPraca} zamiast +2 mld $`), w('Anulowanie', 'wraca połowa ceny niewyprodukowanych sztuk'))
        + s('Zakup za granicą', w('Cena', `+${pr(Z.import - 1)} i ${pr(R.kontrakty.clo)} cła`), w('Relacje', `co najmniej ${Z.importRelacje} albo sojusz`), w('Kiedy', 'nie masz fabryki albo brakuje ci technologii wojska'))
        + s('Sprzedaż innym', p(`Zaznacz „Sprzedawaj sprzęt z tej fabryki”. Pieniądze dostajesz od razu z premią ${pr(R.gospodarkaWojenna.eksport)}, ale zamówienie zajmuje twoją fabrykę.`))
        + s('Koszary', p('Powołują żołnierzy. To obozy poza miastami – nie zatrudniają mieszkańców, ale każdy rekrut ubywa z ludności.'));
    } };
    T.fortyfikacje = { g: 'Wojna', i: '🧱', t: 'Fortyfikacje', h: () => {
      const U = R.umocnienia;
      return s('Rodzaje', tab(['Fortyfikacja', 'Obrona', 'Budowa', 'Kształt'], Object.entries(M.UMOCNIENIA).map(([k, x]) => [`<b>${esc(x.nazwa)}</b>`, `+${pr(x.obrona)}`, tur(x.tury), U.linie[k] ? `linia do ${l(U.linie[k])}°` : `koło ${l(U.kola[k])}°`])))
        + s('Zasady', w('Gdzie', 'na własnej ziemi albo na zajętej części ziemi wroga'), w('Kiedy działają', `gdy front podejdzie na ${pr(U.zasieg)} szerokości terytorium`), w('Razem', `najwyżej +${pr(U.max)} obrony`), w('Na jednym terytorium', `najwyżej ${U.naTerytorium}`), w('Linia', 'dwa kliknięcia na mapie: początek i koniec'), w('Znikają', 'gdy front przejdzie przez cały kształt; ostrzał artyleryjski może je zburzyć'));
    } };
    T.atom = { g: 'Wojna', i: '☢️', t: 'Atom: elektrownia i głowice', h: () => {
      const A = R.atom, G = A.glowica;
      return s('Elektrownia atomowa', w('Oszczędza (poziom 2)', `${M.ilosc('wegiel', A.wegiel)} węgla, ${M.ilosc('gaz', A.gaz)} gazu i ${pr(A.ropa)} ropy wojska`), w('Zużywa', `${M.ilosc('uran', A.uran)} uranu na turę; bez uranu stoi`), w('Ryzyko awarii', `około ${pr1(A.awaria.szansa)} na turę, po sabotażu ${pr(A.awaria.sabotaz)}`), w('Skutek awarii', 'elektrownia przepada, kraj i sąsiedzi tracą ludność, spada poparcie'))
        + s('Głowica jądrowa', w('Potrzebna', `elektrownia atomowa na poziomie ${G.poziom}`), w('Koszt', `${kasa(G.koszt)} i ${M.ilosc('uran', G.sur.uran)} uranu`), w('Budowa', tur(G.tury)), w('Każda', `+${pr(R.glowicaObrona)} siły w obronie`), w(`Przy ${G.nietykalny} głowicach`, 'nikt nie zdobędzie twojej ziemi ani nie zrobi z ciebie satelity'), w('Najwięcej', G.max), w('Obrona', `liczy się najwyżej ${G.nietykalny} głowic`))
        + s('Świat patrzy', p('Komputer może odpowiedzieć sankcjami na elektrownię atomową i na każdą głowicę.'))
        + (UI.stan && M.atomOd(UI.stan) === null ? '' : s('Dawne epoki', p(`Atom wymaga technologii wojska na poziomie ${UI.stan ? M.atomOd(UI.stan) : A.tech1936}.`)));
    } };
    T.bronie = { g: 'Wojna', i: '☣️', t: 'Broń masowego rażenia', h: () => {
      const B = R.bronie, kary = co => { const S = B.skutki[co]; return `relacje ze wszystkimi −${S.relacje}, poparcie −${l(S.poparcie * 5)}%, wpływy w krajach −${S.wplywy}%, napięcie +${S.napiecie}`; };
      return s('Produkcja', w('Chemiczna', `laboratorium na poziomie ${B.chem.lab}`), w('Biologiczna', `laboratorium na poziomie ${B.bio.lab} i technologia wojska ${B.bio.tw}`), w('Głowica', 'elektrownia atomowa na poziomie ' + R.atom.glowica.poziom), w('Najwięcej', `${B.chem.max} chemicznych, ${B.bio.max} biologicznych, ${R.atom.glowica.max} głowic`), w('Ceny', 'rosną z twoim dochodem'))
        + s('Zasięg', w('Bez rakiet', 'tylko sąsiad na lądzie'), w('Poziom 1', 'sąsiad przez morze'), w('Poziom 2', `do ${B.rakiety.region}° od stolicy`), w('Poziom 3', 'cały świat'), w('Technologia wojska', B.rakiety.tw.slice(1).join(', ')))
        + s('Użycie', w('Kiedy', `tylko w czasie wojny, najwyżej ${B.uderzenia} uderzenia na turę`), w('Chemiczna', kary('chem')), w('Biologiczna', kary('bio')), w('Głowica', kary('atom') + ', każde mocarstwo dostaje powód do wojny'), w('Odwet', `napadnięty ma ${B.odwet.tury} tury na odpowiedź za połowę tych strat`), w('Miasto po głowicy', `traci do ${pr(B.skutki.atom.miasto)} ludności i ${pr(B.skutki.atom.budynki)} budynków; jest skażone przez ${B.skutki.atom.tury} tur, można je odbudować`))
        + s('Epidemia', w('Skutek', `co turę −${pr1(B.epidemia.ludnosc)} ludności i −${pr(B.epidemia.podatki)} podatków przez ${B.epidemia.tury} tury`), w('Rozchodzi się', 'na sąsiadów, może wrócić do sprawcy'), w('Drugi raz', 'ta sama epidemia nie wraca do kraju, w którym już była'))
        + s('Obrona (3 poziomy)', Object.entries(M.OBRONA).map(([co, X]) => w(window.GraMapa.znak('obrona', co, 20) + ' ' + X.nazwa, X.opis + ' na poziom')).join(''))
        + s('Traktaty', w('Zakaz broni', `głosowanie światowe; przyłapany traci ${pr(B.traktat.podatki)} podatków przez ${B.traktat.tury} tur; szansa wykrycia ${pr(B.traktat.wykrycie)} na turę, przy inspekcjach zawsze`), w('Inspekcje', 'arsenały wszystkich mocarstw są jawne'))
        + s('Groźba', w('Żądania', `${pr(B.szantaz.kasa)} skarbca, wpływy w kraju (dostajesz połowę) albo pokój`), w('Szansa', 'rośnie z twoim arsenałem i wojskiem, maleje z jego głowicami, tarczą i twoimi blefami'), w('Odmowa', `masz ${B.szantaz.blef} tury i powód do wojny; bez ataku groźba okazuje się blefem`), w('Przerwa', `${B.szantaz.przerwa} tur wobec tego samego państwa`)); } };
    T.apokalipsa = { g: 'Wojna', i: '⏳', t: 'Apokalipsa', h: () => {
      const A = R.apokalipsa, W2 = A.wagi;
      return s('Jak wygrać', p(`Zacznij projekt (od tury ${A.od}) i zbuduj cały arsenał. Zegar rośnie najwyżej o ${A.tempo} na turę. Przy 100 rusza odliczanie: ${A.odliczanie.tury} tur. Jeśli zegar nie spadnie poniżej ${A.odliczanie.min}, wygrywasz, a gra się kończy.`))
        + s('Co daje zegar', Object.entries(M.CZESCI_ZEGARA).map(([k, nazwa]) => w(nazwa, `${W2[k][0]} szt. = ${W2[k][1]} punktów`)).join(''))
        + s('Świat', w('Wykrycie', `możliwe od ${A.progi.wykrycie}, a od ${A.progi.sankcje} pewne`), w(`Od ${A.progi.sankcje}`, `podatki −${pr(A.swiat.podatki)}, handel zerwany (zostaje czarny rynek), koniec sojuszy; głowice nie chronią już ziemi`), w(`Od ${A.progi.koalicja}`, `koalicja: do ${A.swiat.wojny[0]} mocarstw na turę wypowiada wojnę (razem do ${A.swiat.naraz[0]})`), w('Odliczanie', `do ${A.swiat.wojny[1]} mocarstw na turę (razem do ${A.swiat.naraz[1]})`))
        + s('Kłopoty w kraju', w('Poparcie co turę', A.kraj.poparcie.map(x => '−' + l(x * 5) + '%').join(', ') + ' (do 50, do 75 i wyżej)'), w('Od 50', 'uciekają naukowcy'), w('Losowo', 'przeciek albo wypadek w laboratorium'), w('Najniższe poparcie', `${pr(A.kraj.zamach)} szans na zamach stanu co turę`))
        + s('Jak zatrzymać innych', w('Szukaj', 'wywiad ujawnia tajny projekt'), w('Sabotaż', `niszczy ${A.rozbroj.sabotaz.sztuk} ładunek`), w('Nalot', `w czasie wojny, niszczy ${A.rozbroj.nalot.sztuk}`), w('Front', `każde utracone terytorium zabiera ${pr(A.ziemia)} arsenału`), w('Przewrót, zamach, upadek', 'kończą projekt od razu'))
        + s('Klęska', p(`Zegar spada poniżej ${A.kleska.zegar} (po tym, jak miał ${A.kleska.bylo}) albo rząd upada. Sprawca traci arsenał i ${pr(A.kleska.skarb)} skarbca, a przez ${A.kleska.tury} tur ma podatki −${pr(A.kleska.podatki)}.`))
        + s('Zbawca świata', p(`Najbardziej zasłużone mocarstwo (co najmniej ${A.zbawca.min} punkty zasług) dostaje pieniądze i +${A.zbawca.wplywy}% wpływów w ${A.zbawca.kraje} krajach.`)); } };
    T.oblezenia = { g: 'Wojna', i: '🏰', t: 'Oblężenia i szturmy miast', h: () => {
      const O = R.miasta.oblezenie, S = R.miasta.szturm;
      return s('Okrążenie', p('Terytorium pada dopiero wtedy, gdy padną wszystkie jego miasta. Miasto za linią frontu jest okrążone.'), w('Front na 99', 'każda udana operacja na froncie zajmuje jedno miasto, najsłabiej bronione'), w('Zapasy', `miasto zużywa ${M.ilosc('ropa', O.paliwo)} każdego paliwa na 1 mln mieszkańców na turę`), w('Bez zapasów', `co turę −${pr(O.glod)} ludności i −${pr(O.oslabienie)} obrony`), w('Kapitulacja', `po utracie ${pr(O.kapitulacja)} ludności`))
        + s('Szturm', w('Koszt', kasa(S.koszt)), w('Potrzeba', `${S.piechota} tys. piechoty i ${S.haubice} haubic`), w('Szansa', 'twoja siła przeciw obronie wroga, umocnieniom miasta i głodowi'), w('Udany', `miasto twoje, ginie ${S.zwyciestwo} tys. żołnierzy i ${pr(S.ludnosc)} mieszkańców`), w('Nieudany', `ginie ${S.porazka} tys. żołnierzy`))
        + s('Umocnienia miasta', p(`Każdy z ${R.miasta.umocnienia.koszt.length - 1} poziomów daje +${pr(R.miasta.umocnienia.obrona)} obrony przy szturmie. Nie chronią przed głodem.`));
    } };
    T.specjalne = { g: 'Wojna', i: '🎖️', t: 'Operacje specjalne wojsk', h: () =>
      s('Zasady', w('Jak często', 'każdy rodzaj wojsk – jedna na turę'), w('Szansa', 'przewaga w tym rodzaju wojsk i technologii nad celem (15–90%)'), w('Porażka', 'może kosztować część użytego sprzętu'), w('Jawność', 'operacje przeciw innym psują relacje i mogą skończyć się wojną'))
      + s('Lista', tab(['Operacja', 'Rodzaj wojsk', 'Co robi'], Object.values(M.SPECJALNE).map(S => [`${S.ikona} <b>${esc(S.nazwa)}</b>`, esc((M.RODZAJE_WOJSK[S.rodzaj] || {}).nazwa || ''), esc(S.opis)]))) };
    T.ochrona = { g: 'Wojna', i: '🛡️', t: 'Ochrona prewencyjna', h: () => {
      const O = R.ochrona;
      return s('Jak działa', p('Tarcza daje szansę na odparcie ataku: operacji tajnej, operacji specjalnej albo działania wojennego. Napastnik płaci i ponosi straty, a ty dowiadujesz się, kto to był.'))
        + s('Szansa na odparcie', w('Podstawa', pr(O.szansa)), w(`Każde ${krok('wywiadW')} funkcjonariuszy ponad 1000`, `+${pr(O.zaWywiadW)}`), w('Najwięcej', pr(O.maxSzansa)))
        + s('Szczegóły', w('Cena', `${kasa(O.koszt)}, każda następna +${pr(O.wzrost)}`), w('Trwa', `${tur(O.tury)} albo do odparcia jednego ataku`), w('Naraz', `najwyżej ${O.max} (każdy atak sprawdza jedną)`), w('Nieudana obrona', 'atak przechodzi, tarcza zostaje'), w('Kto ją widzi', 'nikt, chyba że zrobi zwiad lotniczy'));
    } };

    // ---------------------------------------------------------------- Wywiad
    T.zwiady = { g: 'Wywiad', i: '🕵️', t: 'Zwiady i ukryte dane', h: () => {
      const Z = R.zwiady;
      return s('Co widać bez zwiadu', p('Terytorium, miasta (ludność ±20%), relacje, sojusze, wojny, umowy, satelitów i postęp do zwycięstwa (bez tajnych dróg). Sojuszników, satelitów i patrona widzisz w całości.'))
        + s('Rodzaje zwiadu', tab(['Zwiad', 'Cena podstawowa', 'Co pokaże'], Object.entries(M.ZWIADY).map(([k, x]) => [`${x.ikona} <b>${esc(x.nazwa)}</b>`, kasa(Z.ceny[k]), esc(x.opis)])))
        + s('Szansa i limit', w('Szansa', `${pr(Z.szansa)} i +${pr(Z.zaPoziom)} za każdy poziom przewagi twojego wywiadu (${pr(Z.min)}–${pr(Z.max)})`), w('Ambasada / konsulat u celu', `+${pr(R.placowki.gospodarz.ambasada.zwiad)} / +${pr(R.placowki.gospodarz.konsulat.zwiad)}`), w('Na turę', `${Z.limit} i +1 za każde ${Z.agentow} agentów`), w('Dokładność', `błąd ${pr(Z.blad[0])}–${pr(Z.blad[1])}`), w('Wpadka', `relacje −${Z.relacje}`))
        + rabat();
    } };
    const rabat = () => s('Zniżki dla dobrego wywiadu', w('Każdy poziom przewagi twojego wywiadu nad jego kontrwywiadem', `−${pr(R.rabatWywiadu.zaPoziom)}`), w('Ambasada / konsulat u celu', `−${pr(R.placowki.gospodarz.ambasada.wywiad)} / −${pr(R.placowki.gospodarz.konsulat.wywiad)}`), w('Razem', `najwyżej −${pr(R.rabatWywiadu.max)}`), p('Zniżka działa na zwiady, operacje tajne, fałszywą flagę i finansowanie opozycji w tym państwie.'));
    T.operacje = { g: 'Wywiad', i: '🎭', t: 'Operacje tajne', h: () =>
      s('Zasady', w('Szansa', 'twoi agenci przeciw kontrwywiadowi celu'), w('W zwykłej cenie', `1 na turę i +1 za każde ${3 * krok('wywiadZ')} agentów ponad 500`), w('Każda kolejna', `droższa o ${pr(R.operacjaDoplata)} (najwyżej ${R.operacjiMax} na turę)`), w('Fałszywa flaga', `${kasa(R.tajne.flaga)}: przy wykryciu z szansą ${pr(R.tajne.flagaSzansa)} winę dostaje wskazane państwo`))
      + s('Wykrycie', w('Po udanej operacji', '10% i +6% za poziom przewagi jego kontrwywiadu (najwyżej 60%)'), w('Po nieudanej', '50% i +5% za poziom jego kontrwywiadu (najwyżej 90%)'), w('Skutek', 'relacje z celem −40, z jego sojusznikami −15'))
      + rabat()
      + s('Lista', tab(['Operacja', 'Cena podstawowa', 'Co robi'], Object.values(M.OPERACJE).map(O => [`${O.ikona} <b>${esc(O.nazwa)}</b>`, kasa(O.koszt), esc(O.opis)]))) };
    T.opozycja = { g: 'Wywiad', i: '🔥', t: 'Finansowanie opozycji', h: () => {
      const O = R.opozycja;
      return s('Jak działa', w('Koszt', `${kasa(O.koszt)} co turę (taniej przy dobrym wywiadzie)`), w('Skutek', `poparcie celu spada co turę o około ${l(5 * O.efekt)}%`), w('Naraz', `najwyżej ${O.max} państwa`))
        + s('Przewrót', p(`Gdy poparcie spadnie do ${50 + 5 * O.przewrotOd}%, co turę jest ${pr(O.przewrot)} szansy na przewrót. Nowy rząd zrywa sojusze, kończy wojnę z tobą i ma z tobą relacje +${O.poPrzewrocie}.`))
        + s('Wykrycie', p(`Około ${pr(O.wykrycie)} na turę, zależnie od jego kontrwywiadu. Siatka wpada, relacje −${O.relacje}, a rząd odzyskuje część poparcia.`));
    } };
    return T;
  };
})();
