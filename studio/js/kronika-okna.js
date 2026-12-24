// Okna narzędzi edytora kronik (etap 19): szablony, z zestawu, z tekstu, z innej kroniki, kontrola, statystyki, wersje.
// Liczenie jest w kronika-narzedzia.js; tu tylko okna. Element okna trafia do strony studia (okno.js), więc zdarzenia dostaje sam element.

import { zapytaj } from './okno.js';
import { oknoRoznic } from './roznice.js';
import { esc } from './pomocnicze.js';
import { tekstJson, czytajJsonZ, plikiFolderu } from './pliki-studia.js';
import { SZABLONY, krokiZObiektow, wpisyZTekstu, krokiZWpisow, kontrola, statystyki, porownajWersje, htmlWersji, scenyKroniki, kopiaScen, ile } from './kronika-narzedzia.js';

const minuty = s => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);
const element = html => { const d = document.createElement('div'); d.className = 'kn-okno'; d.innerHTML = html; return d; };
const ANULUJ = { tekst: 'Anuluj', wartosc: null };

/**
 * ed – uchwyty edytora: dane(), rokKroku(i), rokTeraz() (rok w miejscu wstawiania), wstawKroki(kroki, { wlasne, zamiast }), pokazKrok(i),
 *   nazwaKroku(k, i), nrSceny(i) (numer na liście), nazwaTypu(t), obiekty(rok) → Promise<Map>, zestaw(id) → Promise<{ id, nazwa, obiekty }>, zestawy() → Promise<[{ id, nazwa }]>,
 *   czasy() → [s], wazne() → [nr], uwagi() → Promise<[…]> (kontrola z plikami), widok(), korzen(), kopie, folder, sciezka(), sciezkaMapy(), przywroc(dane), ustawStan
 */
export function utworzOkna(ed) {
  async function szablon() {
    const t = element(`<p>Szablon wstawia gotowy układ scen. Miejsca do wypełnienia są w nawiasach, np. <b>[wpisz datę]</b> – „Sprawdź kronikę” pokaże, których jeszcze brakuje.</p>
      <div class="kn-karty">${SZABLONY.map(s => `<button type="button" class="kn-karta" data-wartosc="${s.id}"><b>${esc(s.nazwa)}</b><small>${esc(s.opis)}</small></button>`).join('')}</div>`);
    const w = await zapytaj({ tytul: 'Szablon kroniki', tresc: t, przyciski: [ANULUJ] });
    const s = SZABLONY.find(x => x.id === w);
    if (!s) return;
    ed.wstawKroki(s.kroki(ed.widok()), { zamiast: ed.pusta() });
    ed.ustawStan(`Kronika: wstawiono szablon „${s.nazwa}” („Cofnij” przywraca).`);
  }

  async function zZestawu() {
    const lista = await ed.zestawy();
    if (!lista.length) { ed.ustawStan('Kronika: ta mapa nie ma gotowych zestawów.', 'blad'); return; }
    const wybrany = ed.dane().zestaw;
    const t = element(`<p>Studio ułoży sceny ze wszystkich obiektów zestawu po dacie. Potem możesz je przestawiać, usuwać i dopisywać teksty.</p>
      <label>Zestaw <select data-p="zestaw">${lista.map(z => `<option value="${esc(z.id)}"${z.id === wybrany ? ' selected' : ''}>${esc(z.nazwa)}</option>`).join('')}</select></label>
      <label class="ke-check"><input type="checkbox" data-p="brakujace" checked> tylko obiekty, których nie ma jeszcze w tej kronice</label>
      <label class="ke-check"><input type="checkbox" data-p="rozdzialy" checked> rozdział na początku każdego miesiąca</label>
      <p class="kn-wynik wyciszony"></p>`);
    const p = n => t.querySelector(`[data-p="${n}"]`);
    let szkic = null, nr = 0;
    const licz = async () => {
      const moj = ++nr;
      t.querySelector('.kn-wynik').textContent = 'Układam…';
      const z = await ed.zestaw(p('zestaw').value);
      const uzyte = new Set(ed.dane().kroki.map((k, i) => (k.typ === 'obiekt' ? `${ed.rokKroku(i)}|${k.id}` : '')));
      const wpisy = [], brak = [];
      for (const x of z?.obiekty ?? []) {
        if (p('brakujace').checked && uzyte.has(`${x.rok}|${x.id}`)) continue;
        const o = (await ed.obiekty(+x.rok)).get(x.id);
        if (o) wpisy.push({ o, rok: +x.rok }); else brak.push(x.nazwa ?? x.id);
      }
      if (moj !== nr) return;
      szkic = { ...krokiZObiektow(wpisy, { rokTeraz: ed.pusta() ? null : ed.rokTeraz(), rozdzialy: p('rozdzialy').checked }), zestaw: z };
      const n = szkic.kroki.filter(k => k.typ === 'obiekt').length;
      t.querySelector('.kn-wynik').innerHTML = n ? `Szkic: <b>${ile(n, 'scena', 'sceny', 'scen')}</b>${szkic.kroki.length > n ? `, zmiany roku: ${szkic.kroki.length - n}` : ''}.${szkic.bezDaty.length ? `<br>Bez dokładnej daty, więc na końcu swojego roku: ${esc(szkic.bezDaty.join(', '))}.` : ''}${brak.length ? `<br>Nie ma ich na mapie: ${esc(brak.join(', '))}.` : ''}`
        : 'Wszystkie obiekty tego zestawu są już w kronice.';
    };
    t.addEventListener('change', licz);
    const gotowe = licz();
    if (!(await zapytaj({ tytul: 'Szkic z zestawu', tresc: t, przyciski: [ANULUJ, { tekst: 'Wstaw sceny', wartosc: 'tak', glowny: true }] }))) return;
    await gotowe;
    while (t.querySelector('.kn-wynik').textContent === 'Układam…') await new Promise(ok => setTimeout(ok, 50));
    if (!szkic?.kroki.length) return;
    const pusta = ed.pusta();
    if (pusta) { ed.dane().zestaw = szkic.zestaw.id; ed.dane().rok = szkic.rok; if (!ed.dane().tytul || ed.dane().tytul === 'Nowa kronika') ed.dane().tytul = szkic.zestaw.nazwa; }
    ed.wstawKroki(pusta ? [{ typ: 'plansza', styl: 'czolowka', tytul: szkic.zestaw.nazwa }, ...szkic.kroki, { typ: 'plansza', styl: 'napisy', tytul: 'Źródła' }] : szkic.kroki, { zamiast: pusta });
    ed.ustawStan(`Kronika: ułożono ${ile(szkic.kroki.filter(k => k.typ === 'obiekt').length, 'scenę', 'sceny', 'scen')} z zestawu „${szkic.zestaw.nazwa}” („Cofnij” przywraca).`);
  }

  async function zTekstu() {
    const t = element(`<p>Wklej kalendarium: każdy wiersz zaczyna się od daty. Studio zrobi z niego sceny, a wydarzenia, które są już na mapie, wstawi jako obiekty.</p>
      <textarea data-p="tekst" rows="10" placeholder="1 września 1939 – Tu wydarzenie z kalendarium.&#10;3 IX – Tu kolejne wydarzenie. Drugie zdanie trafi do tekstu dymka."></textarea>
      <div class="kn-rzad"><label>Rok, gdy wiersz go nie ma <input type="number" data-p="rok" value="${esc(ed.rokTeraz() ?? '')}"></label>
      <label>Pozostałe wydarzenia jako <select data-p="jako"><option value="napis">dymki na mapie (miejsce wskażesz potem)</option><option value="plansza">plansze na środku ekranu</option></select></label></div>
      <label class="ke-check"><input type="checkbox" data-p="dopasowane" checked> użyj obiektów mapy, gdy wydarzenie już na niej jest</label>
      <div class="kn-wynik"></div>`);
    const p = n => t.querySelector(`[data-p="${n}"]`);
    let wynik = null, nr = 0;
    const licz = async () => {
      const moj = ++nr, rok = parseInt(p('rok').value, 10) || null;
      const wst = wpisyZTekstu(p('tekst').value, rok);
      const obiekty = new Map();
      for (const r of new Set(wst.wpisy.map(w => w.rok))) obiekty.set(r, [...(await ed.obiekty(r)).values()]);
      if (moj !== nr) return;
      wynik = wpisyZTekstu(p('tekst').value, rok, obiekty);
      const zMapy = p('dopasowane').checked;
      t.querySelector('.kn-wynik').innerHTML = !p('tekst').value.trim() ? '' : `<p>Rozpoznano: <b>${ile(wynik.wpisy.length, 'wydarzenie', 'wydarzenia', 'wydarzeń')}</b>${wynik.wpisy.some(w => w.obiekt) && zMapy ? `, w tym z mapy: ${wynik.wpisy.filter(w => w.obiekt).length}` : ''}.${wynik.pominiete.length ? ` Bez daty, pominięte: ${wynik.pominiete.length} („${esc(wynik.pominiete[0].slice(0, 60))}”).` : ''}</p>
        <ul class="kn-lista">${wynik.wpisy.slice(0, 60).map(w => `<li><b>${esc(w.data)}</b> ${w.obiekt && zMapy ? `<span class="kn-zmapy">z mapy: ${esc(w.obiekt.nazwa)}</span>` : esc(w.tekst.slice(0, 110))}</li>`).join('')}${wynik.wpisy.length > 60 ? `<li>…i jeszcze ${wynik.wpisy.length - 60}</li>` : ''}</ul>`;
    };
    let czeka = null;
    t.addEventListener('input', () => { clearTimeout(czeka); czeka = setTimeout(licz, 250); });
    if (!(await zapytaj({ tytul: 'Szkic z tekstu', tresc: t, szerokie: true, przyciski: [ANULUJ, { tekst: 'Wstaw sceny', wartosc: 'tak', glowny: true }] }))) return;
    clearTimeout(czeka);
    await licz();
    if (!wynik?.wpisy.length) { ed.ustawStan('Kronika: w tekście nie ma wierszy zaczynających się od daty.', 'blad'); return; }
    const pusta = ed.pusta();
    if (pusta) ed.dane().rok = wynik.wpisy[0].rok;
    ed.wstawKroki(krokiZWpisow(wynik.wpisy, { jako: p('jako').value, srodek: ed.widok().srodek, rokTeraz: pusta ? wynik.wpisy[0].rok : ed.rokTeraz(), dopasowane: p('dopasowane').checked }), { zamiast: false });
    ed.ustawStan(`Kronika: z tekstu powstało ${ile(wynik.wpisy.length, 'wydarzenie', 'wydarzenia', 'wydarzeń')} („Cofnij” przywraca).`);
  }

  async function zInnej() {
    const pliki = (await plikiFolderu(ed.korzen(), ed.folder, n => n.endsWith('.json'))).map(p => `${ed.folder}/${p.nazwa}`).filter(s => s !== ed.sciezka());
    const kroniki = [];
    for (const s of pliki) { const d = (await czytajJsonZ(ed.korzen(), s).catch(() => null))?.dane; if (Array.isArray(d?.kroki)) kroniki.push({ s, d }); }
    if (!kroniki.length) { ed.ustawStan('Kronika: nie ma innej kroniki, z której można kopiować.', 'blad'); return; }
    const t = element(`<label>Kronika <select data-p="kronika">${kroniki.map((k, i) => `<option value="${i}">${esc(k.d.tytul ?? k.s)}</option>`).join('')}</select></label>
      <label>Szukaj sceny <input type="search" data-p="szukaj" placeholder="tytuł albo tekst"></label>
      <div class="kn-sceny"></div><p class="kn-wynik wyciszony">Zaznacz sceny do skopiowania.</p>`);
    const p = n => t.querySelector(`[data-p="${n}"]`);
    let sceny = [];
    const wybrane = new Set();
    const wybrana = () => kroniki[+p('kronika').value].d;
    const nazwy = async () => {
      const d = wybrana(), mapy = new Map();
      for (const r of new Set(scenyKroniki(d).map(s => s.rok).filter(r => r != null))) mapy.set(r, await ed.obiekty(r));
      sceny = scenyKroniki(d).map(s => ({ ...s, nazwa: s.kroki.map(i => { const k = d.kroki[i]; return k.tytul || (k.typ === 'obiekt' ? (d.wlasne ?? []).find(o => o.id === k.id)?.nazwa ?? mapy.get(s.rok)?.get(k.id)?.nazwa ?? k.id : ed.nazwaTypu(k)); }).join(' + '), tekst: s.kroki.map(i => d.kroki[i].tekst ?? '').join(' ') }));
    };
    const pokaz = () => {
      const q = p('szukaj').value.trim().toLowerCase();
      t.querySelector('.kn-sceny').innerHTML = sceny.filter(s => !q || `${s.nazwa} ${s.tekst}`.toLowerCase().includes(q)).map(s => `<label class="ke-check"><input type="checkbox" data-scena="${s.nr}"${wybrane.has(s.nr) ? ' checked' : ''}> <span><b>${s.nr}.</b> ${esc(s.nazwa)}</span></label>`).join('') || '<p class="sn-pusto">Nic nie znaleziono.</p>';
      t.querySelector('.kn-wynik').textContent = wybrane.size ? `Zaznaczono: ${ile(wybrane.size, 'scena', 'sceny', 'scen')}.` : 'Zaznacz sceny do skopiowania.';
    };
    t.addEventListener('change', async e => {
      if (e.target.dataset.p === 'kronika') { wybrane.clear(); await nazwy(); pokaz(); return; }
      const n = +e.target.dataset.scena;
      if (n) { if (e.target.checked) wybrane.add(n); else wybrane.delete(n); pokaz(); }
    });
    p('szukaj').addEventListener('input', pokaz);
    await nazwy(); pokaz();
    if (!(await zapytaj({ tytul: 'Sceny z innej kroniki', tresc: t, szerokie: true, przyciski: [ANULUJ, { tekst: 'Wstaw zaznaczone', wartosc: 'tak', glowny: true }] })) || !wybrane.size) return;
    const { kroki, wlasne } = kopiaScen(wybrana(), sceny.filter(s => wybrane.has(s.nr)), ed.rokTeraz(), ed.dane().wlasne ?? []);
    ed.wstawKroki(kroki, { wlasne });
    ed.ustawStan(`Kronika: skopiowano ${ile(wybrane.size, 'scenę', 'sceny', 'scen')} z „${wybrana().tytul}” („Cofnij” przywraca).`);
  }

  const htmlUwag = uwagi => {
    const grupy = new Map();
    for (const u of uwagi) { const g = `${u.waga}|${u.co}`; if (!grupy.has(g)) grupy.set(g, []); grupy.get(g).push(u); }
    return `<div class="kn-uwagi">${[...grupy].sort(([a], [b]) => a.localeCompare(b)).map(([g, l]) => `<details${l.length <= 6 || g.startsWith('blad') ? ' open' : ''}><summary class="${g.startsWith('blad') ? 'kn-blad' : 'kn-ostrzezenie'}">${g.startsWith('blad') ? '✕' : '⚠'} ${esc(l[0].co)} <span>${l.length}</span></summary>
      <ul>${l.map(u => `<li>${u.i != null && ed.dane().kroki[u.i] ? `<button type="button" class="link" data-wartosc="krok:${u.i}">scena ${ed.nrSceny(u.i)}: ${esc(ed.nazwaKroku(ed.dane().kroki[u.i], u.i))}</button> – ` : ''}${esc(u.opis)}</li>`).join('')}</ul></details>`).join('')}</div>`;
  };
  const idzDoKroku = w => { const m = /^krok:(\d+)$/.exec(w ?? ''); if (m) ed.pokazKrok(+m[1]); return !!m; };

  async function sprawdz() {
    const u = await ed.uwagi();
    const bledy = u.filter(x => x.waga === 'blad').length;
    const t = element(u.length ? `<p>${bledy ? `Do poprawienia: <b>${bledy}</b>. ` : 'Bez błędów. '}${u.length - bledy ? `Do przejrzenia: <b>${u.length - bledy}</b>.` : ''} Kliknij scenę, a otworzy się w edytorze.</p>${htmlUwag(u)}` : '<p>✓ Wszystko w porządku: zdjęcia mają źródła, pliki są na miejscu, teksty da się przeczytać.</p>');
    idzDoKroku(await zapytaj({ tytul: 'Kontrola kroniki', tresc: t, szerokie: u.length > 0, przyciski: [{ tekst: 'Zamknij', wartosc: null, glowny: true }] }));
  }
  /** Przed publikacją: pyta tylko wtedy, gdy są błędy albo uwagi → true = publikuj dalej. */
  async function przedPublikacja() {
    const u = await ed.uwagi();
    if (!u.length) return true;
    const w = await zapytaj({ tytul: 'Kontrola przed publikacją', tresc: element(`<p>Kronika ma ${ile(u.length, 'uwagę', 'uwagi', 'uwag')}. Możesz je poprawić albo opublikować mimo to.</p>${htmlUwag(u)}`), szerokie: true,
      przyciski: [ANULUJ, { tekst: 'Publikuj mimo to', wartosc: 'tak' }] });
    if (idzDoKroku(w)) return false;
    return w === 'tak';
  }

  async function liczby() {
    const d = ed.dane(), z = d.zestaw ? await ed.zestaw(d.zestaw) : null;
    const s = statystyki(d, { zestaw: z, rokKroku: ed.rokKroku, czasy: ed.czasy(), wazne: ed.wazne() });
    const nazwaSceny = n => { const sc = scenyKroniki(d)[n]; return sc ? `${n + 1}. ${ed.nazwaKroku(d.kroki[sc.kroki[0]], sc.kroki[0])}` : ''; };
    const t = element(`<div class="kn-kafle">
        <div><b>${ed.czasy().length}</b><small>scen</small></div><div><b>${minuty(s.czas)}</b><small>cała kronika</small></div><div><b>${s.srednio.toFixed(1).replace('.', ',')} s</b><small>średnio na scenę</small></div>
        <div><b>${s.wazne}</b><small>w wersji skróconej${s.wazne ? ` (${minuty(s.czasSkrotu)})` : ''}</small></div><div><b>${s.zdjecia}</b><small>zdjęć</small></div></div>
      <p>Najdłuższa scena: <b>${esc(nazwaSceny(s.najdluzsza))}</b> (${minuty(Math.max(0, ...ed.czasy()))}).</p>
      <p>Rodzaje scen: ${s.typy.map(([k, n]) => `${esc(ed.nazwaTypu({ typ: k }))} <b>${n}</b>`).join(' · ')}</p>
      ${z ? `<p>Zestaw <b>${esc(z.nazwa)}</b>: użyto <b>${s.uzyte.length} z ${z.obiekty.length}</b> obiektów.</p>
        ${s.brakuje.length ? `<details open><summary>Brakuje w kronice (${s.brakuje.length})</summary><ul class="kn-lista">${s.brakuje.map(o => `<li>${esc(o.nazwa ?? o.id)} <small>${o.rok}</small></li>`).join('')}</ul></details>` : '<p>✓ Kronika używa wszystkich obiektów zestawu.</p>'}
        ${s.spoza.length ? `<p class="wyciszony">Poza zestawem: ${ile(s.spoza.length, 'obiekt', 'obiekty', 'obiektów')} mapy${s.wlasne ? ` i ${ile(s.wlasne, 'własny punkt', 'własne punkty', 'własnych punktów')} kroniki` : ''}.</p>` : ''}`
      : '<p class="wyciszony">Wybierz „Zestaw na mapie” w zakładce „Publikacja”, a zobaczysz, których jego obiektów brakuje w kronice.</p>'}`);
    const w = await zapytaj({ tytul: 'Statystyki kroniki', tresc: t, przyciski: [z && s.brakuje.length ? { tekst: 'Wstaw brakujące…', wartosc: 'brakujace' } : null, { tekst: 'Zamknij', wartosc: null, glowny: true }] });
    if (w === 'brakujace') zZestawu();
  }

  async function wersje() {
    const s = ed.sciezka();
    const wybor = [{ nazwa: 'w edytorze (teraz)', dane: async () => ed.dane() }];
    if (s) {
      wybor.push({ nazwa: 'zapisana na dysku', dane: async () => (await czytajJsonZ(ed.korzen(), s))?.dane });
      const m = ed.sciezkaMapy();
      if (m && (await czytajJsonZ(ed.korzen(), m).catch(() => null))) wybor.push({ nazwa: 'opublikowana na mapie', dane: async () => ed.zMapy((await czytajJsonZ(ed.korzen(), m)).dane) });
      for (const k of await ed.kopie.lista(s)) wybor.push({ nazwa: `kopia ${k.nazwa.replace(/^(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2}).*$/, '$1, $2:$3')}`, dane: async () => JSON.parse(await (await k.uchwyt.getFile()).text()) });
    }
    if (wybor.length < 2) { ed.ustawStan('Kronika: nie ma jeszcze innej wersji do porównania – najpierw ją zapisz.', 'blad'); return; }
    const opcje = n => wybor.map((w, i) => `<option value="${i}"${i === n ? ' selected' : ''}>${esc(w.nazwa)}</option>`).join('');
    const t = element(`<div class="kn-rzad"><label>Starsza wersja <select data-p="a">${opcje(ed.brudny() ? 1 : Math.min(2, wybor.length - 1))}</select></label><label>Nowsza wersja <select data-p="b">${opcje(0)}</select></label></div><div class="kn-wynik"></div>`);
    let para = [];
    const licz = async () => {
      para = await Promise.all(['a', 'b'].map(x => wybor[+t.querySelector(`[data-p="${x}"]`).value].dane()));
      t.querySelector('.kn-wynik').innerHTML = para[0] && para[1] ? htmlWersji(porownajWersje(para[0], para[1]), (k, i) => ed.nazwaKroku(k, i)) : '<p>Nie udało się wczytać tej wersji.</p>';
    };
    t.addEventListener('change', licz);
    await licz();
    const w = await zapytaj({ tytul: 'Porównanie wersji', tresc: t, szerokie: true, przyciski: [{ tekst: 'Pokaż wiersze pliku', wartosc: 'wiersze' }, { tekst: 'Wróć do starszej wersji', wartosc: 'przywroc' }, { tekst: 'Zamknij', wartosc: null, glowny: true }] });
    if (w === 'wiersze') await oknoRoznic({ tytul: 'Różnice w pliku kroniki', stary: tekstJson(para[0]), nowy: tekstJson(para[1]), przyciski: [{ tekst: 'Zamknij', wartosc: null, glowny: true }] });
    if (w === 'przywroc' && para[0]) { ed.przywroc(structuredClone(para[0])); ed.ustawStan('Kronika: wczytano starszą wersję do edytora („Cofnij” przywraca, „Zapisz” utrwala).'); }
  }

  return { szablon, zZestawu, zTekstu, zInnej, sprawdz, przedPublikacja, liczby, wersje, kontrola };
}
