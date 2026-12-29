// Czytnik: strona jednej teczki albo pełnego opracowania, postęp czytania, druk, przypis i część „Czytaj dalej”.
// Treść teczki: dane/teczki/<id>.json, obrazy i mapki: teczki/<id>/ (mapki rysuje narzedzia/mapki-teczek.js).
import { esc, liczba, spis, przypisDoPracy } from './dane.js';
import { pobierz, folder, sklej, zPrzypisami, akapity, rycina, tabela, sekcja, ludzie, ocena, zrodla, zrodloHtml, oknoOsoby, wczytajZdjecia } from './tekst.js';
import { metryczki, wpisTekstu, czasTekstu } from './spis-teczek.js';
import { htmlOpracowania, ozywOpracowanie } from './opracowanie.js';
import { htmlPostaci } from './postac.js';
import { wstawQuiz } from './quiz.js';
import { gwiazdka, kopiuj, postep, zapiszPostep } from './pamiec.js';
import { zCzasuTeczki } from './powiazane.js';
import { wiersz } from './lista.js';

const znakLudzik = '<svg class="ludzik" viewBox="0 0 10 22" aria-hidden="true"><circle cx="5" cy="3.2" r="2.9"/><path d="M1 8.6C1 7.5 1.9 7 3 7h4c1.100 0 2 .5 2 1.600V14H7.700v8H2.300v-8H1z"/></svg>';
const wykres = w => `<figure class="t-wykres"><figcaption>${esc(w.podpis)}</figcaption>${w.czesci.map(c => `<div class="t-wykres-czesc${c.wyrozniona ? ' wyrozniona' : ''}"><p><strong>${c.ile < 10000 ? c.ile : liczba(c.ile)}</strong> ${esc(c.nazwa)}</p><div class="ludziki" aria-hidden="true">${znakLudzik.repeat(Math.round(c.ile / w.jednostka))}</div></div>`).join('')}</figure>`;

// Kto komu podlega: od góry do dołu (plansza z polem "schemat")
const schemat = x => `<ol class="t-schemat" aria-label="${esc(x.opis)}">${x.schemat.map(s => `<li${s.cel ? ' class="cel"' : ''}><b>${esc(s.nazwa)}</b><span>${esc(s.opis)}</span></li>`).join('')}</ol>`;

const powrot = '<a class="t-powrot" href="?zakladka=teczki" data-do-teczek>← Teczki</a>';
const glowa = (t, opr) => `${powrot}
  <header class="t-glowa">
    ${opr ? '<p class="t-rodzaj">Pełne opracowanie</p>' : ''}
    <h1 tabindex="-1">${esc(t.tytul)}</h1>
    <p class="t-podtytul">${esc(sklej(t.podtytul))}</p>
    <p class="t-meta"><span>${esc(t.data)}</span><span>${esc(t.miejsce)}</span><span>${czasTekstu(t.minuty)}</span></p>
    ${t.ostrzezenie ? `<p class="t-ostrzezenie">${esc(sklej(t.ostrzezenie))}</p>` : ''}
    <div class="t-akcje">${gwiazdka((opr ? 'o:' : 't:') + t.id)}<button type="button" class="przycisk przycisk--cichy" data-drukuj>Drukuj lub zapisz PDF</button><button type="button" class="przycisk przycisk--cichy" data-przypis-teczki><span>Kopiuj przypis</span></button></div>
    <p class="t-wznow" hidden></p>
  </header>`;
// Koniec tekstu: przejście do pełnego opracowania (albo do krótkiej teczki), quiz i „Czytaj dalej”; wypełnia go wstawKoniec()
const koniec = opr => `<div class="t-para"></div>${opr ? '' : '<section class="t-quiz" hidden></section>'}<section class="t-dalej" hidden></section>`;

// Rozdziały „liczby” i „dokument” są nieobowiązkowe
function html(t) {
  const p = t.przebieg, d = t.dokument, l = t.liczby;
  return `${glowa(t, false)}
  ${rycina(t.id, t.obraz, 't-otwarcie', false)}
  <div class="t-wstep">${akapity(t.wstep)}</div>
  ${sekcja('t-przebieg', p.tytul, `<div class="t-droga">
    <figure class="t-plansze"><div class="t-ramka">${p.plansze.map(x => `<div class="t-plansza" data-plansza="${x.id}">${x.obraz ? `<img src="${folder(t.id)}${x.obraz}" alt="${esc(x.opis)}">${(x.znaki ?? []).map(z => `<span class="t-znak${z.cel ? ' cel' : ''}${z.podpis === 'gora' ? ' gora' : ''}" style="left:${z.x}%;top:${z.y}%"><i></i><b>${esc(z.nazwa)}</b></span>`).join('')}` : x.schemat ? schemat(x) : ''}</div>`).join('')}</div>
      <figcaption aria-live="off"></figcaption></figure>
    <ol class="t-kroki">${p.kroki.map((k, i) => `<li data-krok="${i}"><p class="t-kiedy">${esc(k.kiedy)}</p><h3>${esc(k.tytul)}</h3>${akapity(k.tekst)}${rycina(t.id, k.obraz)}</li>`).join('')}</ol></div>`)}
  ${l ? sekcja('t-liczby', l.tytul, akapity(l.wstep) + (l.wykres ? wykres(l.wykres) : '') + akapity(l.poWykresie) + (l.tabela ? tabela(l.tabela) : '')) : ''}
  ${ludzie(t.id, t.ludzie)}
  ${d ? sekcja('t-dokument', d.tytul, `<div class="t-kartka"><p class="t-kartka-opis">${zPrzypisami(d.opis)}</p><blockquote>${d.fragmenty.map(f => `<p>${esc(sklej(f))}</p>`).join('')}</blockquote></div>${rycina(t.id, d.obraz)}`) : ''}
  ${ocena(t.ocena)}
  ${sekcja('t-dzis', t.dzis.tytul, akapity(t.dzis.tekst) + (t.mapa ? `<p><a class="przycisk" href="${esc(t.mapa.adres)}">${esc(t.mapa.tekst)}</a></p>` : ''))}
  ${koniec(false)}
  ${zrodla(t.zrodla)}`;
}

/** Mapa obok kroków: plansza, trasa i podpis zmieniają się z krokiem, który jest na środku ekranu. */
function ozywDroge(pole, t) {
  const { plansze, kroki } = t.przebieg, wiersze = [...pole.querySelectorAll('.t-kroki > li')], podpis = pole.querySelector('.t-plansze figcaption');
  let teraz = -1;
  const ustaw = nr => {
    if (nr === teraz) return;
    teraz = nr;
    const pl = plansze.find(x => x.id === kroki[nr].plansza);
    const trasy = new Set(kroki.slice(0, nr + 1).filter(k => k.plansza === pl.id).flatMap(k => k.trasy ?? []));      // raz przebyta trasa zostaje
    wiersze.forEach((w, i) => w.classList.toggle('teraz', i === nr));
    pole.querySelectorAll('.t-plansza').forEach(x => {
      const ta = x.dataset.plansza === pl.id;
      x.classList.toggle('widoczna', ta); x.inert = !ta;
      if (ta) x.querySelectorAll('[data-trasa]').forEach(l => { l.classList.toggle('przebyta', trasy.has(l.dataset.trasa)); });
      if (ta) x.querySelectorAll('[data-punkt]').forEach(p => p.classList.toggle('teraz', !!kroki[nr].punkty?.includes(p.dataset.punkt)));
    });
    podpis.innerHTML = `<strong>${esc(pl.tytul)}.</strong> ${zPrzypisami(pl.uwaga ?? '')}`;
  };
  for (const pl of plansze.filter(x => !x.obraz && !x.schemat)) {
    pobierz(`${folder(t.id)}mapa-${pl.id}.svg`, 'text').then(svg => {
      const x = pole.querySelector(`[data-plansza="${pl.id}"]`);
      if (!x) return;
      x.innerHTML = svg;
      const nr = teraz; teraz = -1;
      requestAnimationFrame(() => ustaw(Math.max(0, nr)));
    }).catch(e => console.warn('Mapka:', e.message));
  }
  ustaw(0);
  const waski = matchMedia('(max-width:900px)').matches;                          // na telefonie mapa zajmuje górę ekranu
  const obs = new IntersectionObserver(w => { for (const x of w) if (x.isIntersecting) ustaw(+x.target.dataset.krok); }, { rootMargin: waski ? '-68% 0px -32% 0px' : '-50% 0px -50% 0px' });
  wiersze.forEach(w => obs.observe(w));
  return () => obs.disconnect();
}

async function wstawKoniec(pole, t, opr, aktualna) {
  const d = await metryczki();
  if (!aktualna()) return;
  const wpis = d.wszystkie.find(x => x.id === t.id && x.rodzaj === (opr ? 'opracowanie' : 'teczka')), para = d.wszystkie.find(x => x.id === t.id && x.rodzaj !== wpis?.rodzaj);
  if (para) pole.querySelector('.t-para').innerHTML = opr
    ? `<p><a class="przycisk przycisk--cichy" href="?teczka=${t.id}" data-teczka="${t.id}">Krótka teczka na ten temat, ${czasTekstu(para.minuty)}</a></p>`
    : `<h2>Chcesz wiedzieć więcej?</h2><p>${esc(para.zacheta ?? 'Pełne opracowanie opisuje ten temat dużo dokładniej.')}</p><p><a class="przycisk" href="?opracowanie=${t.id}" data-opracowanie="${t.id}">Przeczytaj pełne opracowanie, ${czasTekstu(para.minuty)}</a></p>`;
  if (!opr) wstawQuiz(pole.querySelector('.t-quiz'), t.id).catch(e => console.warn('Quiz:', e.message));
  if (!wpis) return;
  const dalej = pole.querySelector('.t-dalej');
  dalej.hidden = false;
  dalej.innerHTML = `<h2>Czytaj dalej</h2><div class="t-dalej-teczki">${(wpis.dalej ?? []).map(id => d.teczki.find(x => x.id === id)).filter(Boolean).map(x => wpisTekstu({ ...x, rodzaj: 'teczka' }, d, 'maly')).join('')}</div>
    ${wpis.kroniki?.length ? `<h3>Kronika na mapie</h3><ul class="t-kroniki">${wpis.kroniki.map(k => `<li><a class="przycisk przycisk--cichy" href="../mapa-historyczna/index.html?kronika=${encodeURIComponent(k.nazwa)}">▶ ${esc(k.tytul)}</a></li>`).join('')}</ul>` : ''}
    <div class="t-czas"></div>`;
  // Wydarzenia z tego samego czasu wymagają dużego spisu – dopiero gdy czytelnik dojdzie do końca
  const obs = new IntersectionObserver(async x => {
    if (!x.some(y => y.isIntersecting)) return;
    obs.disconnect();
    const D = await spis().catch(() => null);
    if (!D || !aktualna()) return;
    const wlasne = [...new Set(wpis.wydarzenia.map(id => D.wgId.get(id)).filter(Boolean))], obok = zCzasuTeczki(wlasne, D.wydarzenia);
    const lista = l => `<ol>${l.map(w => wiersz(w)).join('')}</ol>`;
    pole.querySelector('.t-czas').innerHTML = (wlasne.length ? `<h3>To wydarzenie w spisie</h3>${lista(wlasne)}` : '') + (obok.length ? `<h3>W tym samym czasie</h3>${lista(obok.map(y => y.w))}` : '');
  }, { rootMargin: '900px 0px' });
  obs.observe(dalej);
}

async function drukuj(pole) {
  await Promise.race([Promise.all([...pole.querySelectorAll('img')].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 6000))]);
  print();
}

/** Czytnik w podanym elemencie; otworz(rodzaj, id) zwraca dane tekstu, a gdy go nie ma – null. */
export function utworzCzytnik(pole) {
  let otwarta = null, sprzataj = null, zapis = 0;                                  // otwarta = „t:<id>”, „o:<id>” albo „p:<id>” (karta postaci)
  const klucz = k => 'archiwum-tekst-' + k;
  /** Od góry tekstu (0) do „Źródeł” na ekranie (1) */
  const zakres = () => { const g = pole.getBoundingClientRect().top + scrollY, z = pole.querySelector('.t-para'); return z ? [g, z.getBoundingClientRect().top + scrollY - innerHeight * 0.8] : null; };
  addEventListener('scroll', () => {
    if (!otwarta || !pole.teczka) return;
    clearTimeout(zapis);
    const k = otwarta;
    zapis = setTimeout(() => {
      if (otwarta !== k || !pole.teczka) return;
      try { sessionStorage.setItem(klucz(k), Math.round(scrollY)); } catch { /* bez pamięci miejsca */ }
      const z = zakres(), p = z && Math.min(1, Math.max(0, (scrollY - z[0]) / Math.max(1, z[1] - z[0])));
      if (p > (postep(k)?.p ?? 0)) zapiszPostep(k, p >= 1 ? { p, przeczytane: true } : { p });
    }, 200);
  }, { passive: true });
  pole.addEventListener('click', e => {
    if (e.target.closest('[data-drukuj]')) return drukuj(pole);
    if (e.target.closest('[data-przypis-teczki]')) return kopiuj(przypisDoPracy((pole.teczka.tytul ?? pole.teczka.imie) + (otwarta[0] === 'o' ? ' (pełne opracowanie)' : ''), `${{ o: 'opracowanie', p: 'postac' }[otwarta[0]] ?? 'teczka'}=${pole.teczka.id}`), e.target.closest('[data-przypis-teczki]'));
    if (e.target.closest('[data-wznow]')) { const z = zakres(); e.target.closest('.t-wznow').hidden = true; doObrazow().then(() => { const y = zakres() ?? z; scrollTo({ top: y[0] + (y[1] - y[0]) * postep(otwarta).p, behavior: 'instant' }); }); return; }
    const osoba = e.target.closest('[data-osoba]'), okno = pole.querySelector('.osoba-okno');
    if (osoba) { okno.innerHTML = oknoOsoby(pole.teczka.ludzie.osoby[osoba.dataset.osoba]); okno.showModal(); okno.scrollTop = 0; return; }
    if (e.target === okno || (okno?.open && e.target.closest('.karta-zamknij'))) { okno.close(); return; }
    const b = e.target.closest('.przypis');
    if (!b) return;
    const dymek = pole.querySelector('.t-dymek'), z = pole.teczka.zrodla.lista[b.dataset.zrodlo - 1];
    dymek.innerHTML = `<p>${zrodloHtml(z)}</p><button type="button" class="t-dymek-zamknij" aria-label="Zamknij"><svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>`;
    dymek.querySelector('button').onclick = () => { dymek.hidePopover(); b.focus({ preventScroll: true }); };
    (b.closest('dialog') ?? pole).append(dymek);                                   // nad oknem osoby działa tylko to, co jest w środku okna
    dymek.showPopover();
  });
  // Położenie zależy od czcionek i obrazów nad nim
  const doObrazow = () => Promise.race([Promise.all([document.fonts.ready, ...[...pole.querySelectorAll('img')].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })]), new Promise(r => setTimeout(r, 2500))]);
  return {
    /** wroc = otwarcie z historii albo odświeżenie: wróć do miejsca, w którym przerwano czytanie */
    async otworz(rodzaj, id, wroc) {
      const opr = rodzaj === 'opracowanie', post = rodzaj === 'postac', k = (opr ? 'o:' : post ? 'p:' : 't:') + id;
      if (otwarta === k) return pole.teczka ?? null;
      this.zamknij();
      otwarta = k;
      pole.innerHTML = '<p class="cichy t-czekaj">Wczytywanie…</p>';
      let t;
      try {
        if (!/^[a-z0-9-]+$/.test(id)) throw Error('zły adres');
        [t] = await Promise.all([pobierz(`dane/${opr ? 'opracowania' : post ? 'postacie' : 'teczki'}/${id}.json`), wczytajZdjecia()]);
      } catch (e) {
        console.warn('Teczka:', e.message);
        if (otwarta === k) pole.innerHTML = '<div class="t-czekaj"><p>Nie udało się otworzyć tego tekstu.</p><p>' + (post ? '<a class="przycisk" href="?zakladka=osoby" data-do-osob>Zobacz wszystkie osoby</a>' : '<a class="przycisk" href="?zakladka=teczki" data-do-teczek>Zobacz wszystkie teczki</a>') + '</p></div>';
        return null;
      }
      if (otwarta !== k) return null;
      pole.teczka = t;
      pole.innerHTML = (post ? htmlPostaci(t) : (opr ? htmlOpracowania(t, glowa(t, true), koniec(true)) : html(t)) + powrot) + '<dialog class="osoba-okno" aria-labelledby="osoba-tytul"></dialog><div class="t-dymek" popover role="note" aria-label="Źródło"></div>';
      sprzataj = post ? null : opr ? ozywOpracowanie(pole, t) : ozywDroge(pole, t);
      if (!post) wstawKoniec(pole, t, opr, () => otwarta === k).catch(e => console.warn('Czytaj dalej:', e.message));
      let y = 0;
      if (wroc) try { y = +sessionStorage.getItem(klucz(k)) || 0; } catch { /* od początku */ }
      const dawniej = postep(k);
      if (!y && dawniej && !dawniej.przeczytane && dawniej.p >= 0.03) {
        const w = pole.querySelector('.t-wznow');
        w.hidden = false;
        w.innerHTML = `Ostatnio przerwano czytanie w ${Math.round(dawniej.p * 100)}% tekstu. <button type="button" class="tekstowy" data-wznow>Wróć do tego miejsca</button>`;
      }
      if (y) { await doObrazow(); if (otwarta !== k) return t; }
      scrollTo({ top: y, behavior: 'instant' });
      if (!wroc) pole.querySelector('h1').focus({ preventScroll: true });
      return t;
    },
    zamknij() { otwarta = null; clearTimeout(zapis); sprzataj?.(); sprzataj = null; pole.teczka = null; pole.innerHTML = ''; }
  };
}
