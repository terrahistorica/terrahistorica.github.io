// Karta postaci: życiorys jednej osoby na około 9 minut. Adres: ?postac=<id>. Treść: dane/postacie/<id>.json (wzór: pilsudski.json), wygląd: postac.css.
//   okresy    paski „Życie w okresach”: od i do to lata z ułamkiem, rodzaj = niewola | walka | praca | wladza | przerwa (walka i praca mają ten sam kolor)
//   decyzje   „Dlaczego?”: pytanie, powod[], cel[], skutek[], szczegol (jedno zdanie) i wydarzenie (id znacznika z mapy)
//   os        daty z życia; "za" = kto to podaje, gdy fakt ma mniej niż trzy źródła; "teczka": [id, tytuł]
//   bilans    { tytul, lewy: [nagłówek, [zdania]], prawy: [nagłówek, [zdania]] } – zwykle „Zasługi i zarzuty”, u zbrodniarzy „Czyny i odpowiedzialność”
//   ludzie    [imię i nazwisko, opis, id wydarzenia albo ""]
//   naMapie   [id, rok, nazwa], naMapieRazem = ile ich jest wszystkich; wpisuje narzedzia/sprawdz-postac.js --zapisz
// Pliku karty nie poprawia się ręcznie: zmiany idą do szkicu narzedzia/szkice-postaci/<id>.json, a kartę składa narzedzia/zloz-postac.js.
//   {2}       przypis do drugiego źródła z listy, tak jak w teczce
// Kartę otwiera czytnik z js/teczka.js.
import { esc } from './dane.js';
import { sklej, zPrzypisami, akapity, sekcja, portret, podpisZdjecia, zrodla } from './tekst.js';

const wykresOkresow = l => {
  const od = Math.floor(l[0].od), doo = Math.ceil(l.at(-1).do), pr = x => (x - od) / (doo - od) * 100;
  return `<div class="p-okresy"><h2>Życie w okresach</h2><ol>${l.map(o => `<li><b>${esc(o.nazwa)}</b><span class="p-tor"><i class="${esc(o.rodzaj)}" style="left:${pr(o.od).toFixed(2)}%;width:${(pr(o.do) - pr(o.od)).toFixed(2)}%"></i></span><span class="p-lata">${esc(o.lata)}</span></li>`).join('')}</ol></div>`;
};
const POWROT = '<a class="t-powrot" href="?zakladka=osoby" data-do-osob>← Osoby</a>';

export function htmlPostaci(p) {
  const link = (id, tekst) => `<a href="?postac=${p.id}&w=${encodeURIComponent(id)}" data-wydarzenie="${esc(id)}">${esc(tekst)}</a>`;
  const mapa = x => x.wydarzenie ? `<p class="p-link">${link(x.wydarzenie, 'Zobacz wydarzenie')}</p>` : x.teczka ? `<p class="p-link"><a href="?teczka=${x.teczka[0]}" data-teczka="${x.teczka[0]}">Teczka: ${esc(x.teczka[1])}</a></p>` : '';
  const lista = l => `<ul>${l.map(t => `<li>${zPrzypisami(t)}</li>`).join('')}</ul>`;
  const czesc = (tytul, l) => `<h4>${tytul}</h4>${akapity(l)}`;
  return `${POWROT}
  <header class="p-glowa">
    <div class="osoba-foto">${portret(p.imie)}</div>
    <div class="p-tytul"><h1 tabindex="-1">${esc(p.imie)}</h1><p class="t-podtytul">${esc(sklej(p.podtytul))}</p>${podpisZdjecia(p.imie) && `<p class="p-foto">${podpisZdjecia(p.imie)}</p>`}</div>
    <dl class="p-metryczka">${p.metryczka.map(([n, t]) => `<div><dt>${esc(n)}</dt><dd>${zPrzypisami(t)}</dd></div>`).join('')}</dl>
  </header>
  <div class="t-akcje p-akcje"><span>${p.minuty} min czytania</span><button type="button" class="przycisk przycisk--cichy" data-drukuj>Drukuj lub zapisz PDF</button><button type="button" class="przycisk przycisk--cichy" data-przypis-teczki><span>Kopiuj przypis</span></button></div>
  <div class="p-wstep"><div class="t-wstep">${akapity(p.wstep)}</div>${wykresOkresow(p.okresy)}</div>
  ${sekcja('p-decyzje', 'Dlaczego?', `<ol>${p.decyzje.map(d => `<li><p class="p-rok">${esc(d.rok)}</p><div><h3>${esc(sklej(d.pytanie))}</h3><div class="p-dwie"><div>${czesc('Powód', d.powod)}${czesc('Cel', d.cel)}</div><div>${czesc('Skutek', d.skutek)}</div></div>${d.szczegol ? `<p class="p-szczegol"><b>Mniej znane.</b> ${zPrzypisami(d.szczegol)}</p>` : ''}${mapa(d)}</div></li>`).join('')}</ol>`)}
  ${sekcja('p-os', 'Najważniejsze daty', `<ol>${p.os.map(o => `<li><p class="t-kiedy">${esc(o.kiedy)}</p><div><p>${zPrzypisami(o.tekst)}${o.za ? ` <span class="p-za">Za: ${esc(sklej(o.za))}.</span>` : ''}</p>${mapa(o)}</div></li>`).join('')}</ol>`)}
  ${sekcja('p-bilans', p.bilans.tytul, `<div class="p-dwie">${[p.bilans.lewy, p.bilans.prawy].map(([n, l]) => `<div><h3>${esc(n)}</h3>${lista(l)}</div>`).join('')}</div>`)}
  ${sekcja('t-ocena p-sporne', 'Co jest sporne', `<dl>${p.sporne.map(x => `<dt>${esc(x.pytanie)}</dt><dd>${akapity(x.odpowiedz)}</dd>`).join('')}</dl>`)}
  ${sekcja('p-ludzie', 'Ludzie wokół', `<ul>${p.ludzie.map(([kto, opis, id]) => `<li><b>${esc(kto)}</b><span>${zPrzypisami(opis)}</span>${id ? link(id, 'Zobacz wydarzenie') : ''}</li>`).join('')}</ul>`)}
  ${p.naMapie?.length ? sekcja('p-mapa', 'Na mapie', `<details><summary>${p.naMapieRazem > p.naMapie.length ? `Pokaż najważniejsze wydarzenia, w których pada to nazwisko (${p.naMapie.length} z ${p.naMapieRazem})` : `Pokaż wydarzenia, w których pada to nazwisko (${p.naMapie.length})`}</summary><ol>${p.naMapie.map(([id, rok, nazwa]) => `<li><span>${rok}</span>${link(id, nazwa)}</li>`).join('')}</ol></details>`) : ''}
  ${zrodla(p.zrodla)}
  ${POWROT}`;
}
