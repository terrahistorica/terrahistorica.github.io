// Teczki: spis teczek i strona jednej teczki. Treść: dane/teczki/<id>.json, obrazy i mapki: teczki/<id>/ (mapki rysuje narzedzia/mapki-teczek.js).
import { esc, liczba } from './dane.js';

const pamiec = new Map();
const pobierz = (adres, jak) => {
  if (!pamiec.has(adres)) pamiec.set(adres, fetch(adres).then(r => { if (!r.ok) throw Error(`${adres}: ${r.status}`); return r[jak](); }).catch(e => { pamiec.delete(adres); throw e; }));
  return pamiec.get(adres);
};
const folder = id => `teczki/${encodeURIComponent(id)}/`;

// Spójniki i przyimki z jednej litery nie zostają na końcu wiersza
const sklej = t => t.replace(/(^|[\s(„])([aiouwzAIOUWZ]) /g, '$1$2\u00a0').replace(/(\d) (r\.|lat|tysi|osób|osoby)/g, '$1\u00a0$2');
/** Tekst z pliku teczki jako HTML; {2} to przypis do drugiego źródła z listy (trzyma się słowa, po którym stoi). */
const zPrzypisami = t => esc(sklej(t)).replace(/(\S*?)((?:\{\d+\})+)/g, (_, slowo, m) => `<span class="razem">${slowo}<sup>` + m.match(/\d+/g).map(n => `<button type="button" class="przypis" data-zrodlo="${n}" aria-label="Źródło ${n}">${n}</button>`).join(', ') + '</sup></span>');
const akapity = l => (l ?? []).map(t => `<p>${zPrzypisami(t)}</p>`).join('');
const rycina = (id, o, klasa = '', leniwie = true) => o ? `<figure class="${klasa}"><img src="${folder(id)}${o.plik}" alt="${esc(o.alt)}"${leniwie ? ' loading="lazy"' : ''} decoding="async"><figcaption>${zPrzypisami(o.podpis)}</figcaption></figure>` : '';

export async function pokazSpisTeczek(pole) {
  if (pole.dataset.gotowe) return;
  try {
    const { teczki } = await pobierz('dane/teczki/spis.json', 'json');
    pole.dataset.gotowe = '1';
    pole.innerHTML = teczki.map(t => `<a class="teczka-wpis" href="?teczka=${encodeURIComponent(t.id)}" data-teczka="${esc(t.id)}">
      <img src="${folder(t.id)}${t.obraz}" alt="" decoding="async">
      <span class="teczka-wpis-tresc"><span class="teczka-wpis-tytul">${esc(t.tytul)}</span><span class="teczka-wpis-opis">${esc(sklej(t.podtytul))}</span><span class="teczka-wpis-meta">${t.lata ? esc(t.lata) + ", " : ""}${esc(t.miejsce)}, ${t.minuty} min czytania</span></span></a>`).join('');
  } catch (e) { console.warn(e); pole.innerHTML = '<p>Nie udało się wczytać teczek. Odśwież stronę.</p>'; }
}

const znakLudzik = '<svg class="ludzik" viewBox="0 0 10 22" aria-hidden="true"><circle cx="5" cy="3.2" r="2.9"/><path d="M1 8.6C1 7.5 1.9 7 3 7h4c1.100 0 2 .5 2 1.600V14H7.700v8H2.300v-8H1z"/></svg>';
const wykres = w => `<figure class="t-wykres"><figcaption>${esc(w.podpis)}</figcaption>${w.czesci.map(c => `<div class="t-wykres-czesc${c.wyrozniona ? ' wyrozniona' : ''}"><p><strong>${c.ile < 10000 ? c.ile : liczba(c.ile)}</strong> ${esc(c.nazwa)}</p><div class="ludziki" aria-hidden="true">${znakLudzik.repeat(Math.round(c.ile / w.jednostka))}</div></div>`).join('')}</figure>`;
const tabela = t => `<div class="t-tabela" style="--ostatnia:'${esc(t.naglowki.at(-1))}: '"><table><caption>${esc(t.tytul)}</caption><thead><tr>${t.naglowki.map(n => `<th scope="col">${esc(n)}</th>`).join('')}</tr></thead><tbody>${t.wiersze.map(w => `<tr>${w.map((k, i) => i ? `<td data-kol="${esc(t.naglowki[i])}">${zPrzypisami(k)}</td>` : `<th scope="row">${zPrzypisami(k)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>${t.uwaga ? `<p class="t-uwaga">${zPrzypisami(t.uwaga)}</p>` : ''}`;

// Kto komu podlega: od góry do dołu (plansza z polem "schemat")
const schemat = x => `<ol class="t-schemat" aria-label="${esc(x.opis)}">${x.schemat.map(s => `<li${s.cel ? ' class="cel"' : ''}><b>${esc(s.nazwa)}</b><span>${esc(s.opis)}</span></li>`).join('')}</ol>`;

// Rozdziały „liczby” i „dokument” są nieobowiązkowe
function html(t) {
  const p = t.przebieg, d = t.dokument, l = t.liczby, sekcja = (klasa, tytul, tresc) => `<section class="${klasa}"><h2>${esc(tytul)}</h2>${tresc}</section>`;
  return `<a class="t-powrot" href="?zakladka=teczki" data-do-teczek>← Teczki</a>
  <header class="t-glowa">
    <h1 tabindex="-1">${esc(t.tytul)}</h1>
    <p class="t-podtytul">${esc(sklej(t.podtytul))}</p>
    <p class="t-meta"><span>${esc(t.data)}</span><span>${esc(t.miejsce)}</span><span>${t.minuty} min czytania</span></p>
    ${t.ostrzezenie ? `<p class="t-ostrzezenie">${esc(sklej(t.ostrzezenie))}</p>` : ''}
  </header>
  ${rycina(t.id, t.obraz, 't-otwarcie', false)}
  <div class="t-wstep">${akapity(t.wstep)}</div>
  ${sekcja('t-przebieg', p.tytul, `<div class="t-droga">
    <figure class="t-plansze"><div class="t-ramka">${p.plansze.map(x => `<div class="t-plansza" data-plansza="${x.id}">${x.obraz ? `<img src="${folder(t.id)}${x.obraz}" alt="${esc(x.opis)}">${(x.znaki ?? []).map(z => `<span class="t-znak${z.cel ? ' cel' : ''}${z.podpis === 'gora' ? ' gora' : ''}" style="left:${z.x}%;top:${z.y}%"><i></i><b>${esc(z.nazwa)}</b></span>`).join('')}` : x.schemat ? schemat(x) : ''}</div>`).join('')}</div>
      <figcaption aria-live="off"></figcaption></figure>
    <ol class="t-kroki">${p.kroki.map((k, i) => `<li data-krok="${i}"><p class="t-kiedy">${esc(k.kiedy)}</p><h3>${esc(k.tytul)}</h3>${akapity(k.tekst)}${rycina(t.id, k.obraz)}</li>`).join('')}</ol></div>`)}
  ${l ? sekcja('t-liczby', l.tytul, akapity(l.wstep) + (l.wykres ? wykres(l.wykres) : '') + akapity(l.poWykresie) + (l.tabela ? tabela(l.tabela) : '')) : ''}
  ${sekcja('t-ludzie', t.ludzie.tytul, `${t.ludzie.wstep ? `<p>${zPrzypisami(t.ludzie.wstep)}</p>` : ''}<ul>${t.ludzie.osoby.map(o => `<li><h3>${esc(o.imie)}</h3><p class="t-kto">${esc(o.kto)}</p><p>${zPrzypisami(o.tekst)}</p></li>`).join('')}</ul>${rycina(t.id, t.ludzie.obraz, 't-srednia')}`)}
  ${d ? sekcja('t-dokument', d.tytul, `<div class="t-kartka"><p class="t-kartka-opis">${zPrzypisami(d.opis)}</p><blockquote>${d.fragmenty.map(f => `<p>${esc(sklej(f))}</p>`).join('')}</blockquote></div>${rycina(t.id, d.obraz)}`) : ''}
  ${sekcja('t-ocena', t.ocena.tytul, `<div class="t-ocena-siatka"><div><h3>Pewne</h3><ul>${t.ocena.pewne.map(x => `<li>${zPrzypisami(x)}</li>`).join('')}</ul></div><div><h3>Sporne albo niepewne</h3><dl>${t.ocena.sporne.map(x => `<dt>${esc(x.pytanie)}</dt><dd>${zPrzypisami(x.odpowiedz)}</dd>`).join('')}</dl></div></div>`)}
  ${sekcja('t-dzis', t.dzis.tytul, akapity(t.dzis.tekst) + (t.mapa ? `<p><a class="przycisk" href="${esc(t.mapa.adres)}">${esc(t.mapa.tekst)}</a></p>` : ''))}
  ${sekcja('t-zrodla', 'Źródła', `<p>${zPrzypisami(t.zrodla.wstep)}</p><ol>${t.zrodla.lista.map(z => `<li>${zrodloHtml(z)}</li>`).join('')}</ol>`)}
  <a class="t-powrot" href="?zakladka=teczki" data-do-teczek>← Teczki</a>
  <div class="t-dymek" popover role="note" aria-label="Źródło"></div>`;
}
const zrodloHtml = z => esc(z.opis) + (z.link ? ` <a href="${esc(z.link)}" target="_blank" rel="noopener">Otwórz źródło${z.jezyk ? ` (${esc(z.jezyk)})` : ''}</a>` : '');      // książka drukowana nie ma linku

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

/** Czytnik teczki w podanym elemencie; otworz(id) zwraca dane teczki, a gdy jej nie ma – null. */
export function utworzCzytnik(pole) {
  let otwarta = null, sprzataj = null;
  const klucz = id => 'archiwum-teczka-' + id;
  let zapis = 0;
  addEventListener('scroll', () => { if (!otwarta) return; clearTimeout(zapis); const id = otwarta; zapis = setTimeout(() => { if (otwarta === id) try { sessionStorage.setItem(klucz(id), Math.round(scrollY)); } catch { /* bez pamięci miejsca */ } }, 200); }, { passive: true });
  pole.addEventListener('click', e => {
    const b = e.target.closest('.przypis');
    if (!b) return;
    const dymek = pole.querySelector('.t-dymek'), z = pole.teczka.zrodla.lista[b.dataset.zrodlo - 1];
    dymek.innerHTML = `<p>${zrodloHtml(z)}</p><button type="button" class="t-dymek-zamknij" aria-label="Zamknij"><svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>`;
    dymek.querySelector('button').onclick = () => { dymek.hidePopover(); b.focus({ preventScroll: true }); };
    dymek.showPopover();
  });
  return {
    /** wroc = otwarcie z historii albo odświeżenie: wróć do miejsca, w którym przerwano czytanie */
    async otworz(id, wroc) {
      if (otwarta === id) return pole.teczka ?? null;
      this.zamknij();
      otwarta = id;
      pole.innerHTML = '<p class="cichy t-czekaj">Wczytywanie teczki…</p>';
      let t;
      try {
        if (!/^[a-z0-9-]+$/.test(id)) throw Error('zły adres teczki');
        t = await pobierz(`dane/teczki/${id}.json`, 'json');
      } catch (e) {
        console.warn('Teczka:', e.message);
        if (otwarta === id) pole.innerHTML = '<div class="t-czekaj"><p>Nie udało się otworzyć tej teczki.</p><p><a class="przycisk" href="?zakladka=teczki" data-do-teczek>Zobacz wszystkie teczki</a></p></div>';
        return null;
      }
      if (otwarta !== id) return null;
      pole.teczka = t;
      pole.innerHTML = html(t);
      sprzataj = ozywDroge(pole, t);
      let y = 0;
      if (wroc) try { y = +sessionStorage.getItem(klucz(id)) || 0; } catch { /* od początku */ }
      if (y) {                                                                    // położenie zależy od czcionek i obrazów nad nim
        await Promise.race([Promise.all([document.fonts.ready, ...[...pole.querySelectorAll('img')].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })]), new Promise(r => setTimeout(r, 2500))]);
        if (otwarta !== id) return t;
      }
      scrollTo({ top: y, behavior: 'instant' });
      if (!wroc) pole.querySelector('h1').focus({ preventScroll: true });
      return t;
    },
    zamknij() { otwarta = null; clearTimeout(zapis); sprzataj?.(); sprzataj = null; pole.teczka = null; pole.innerHTML = ''; }
  };
}
