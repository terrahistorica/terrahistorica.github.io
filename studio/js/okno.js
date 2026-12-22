// Okienko z pytaniem (np. „Zapisać zmiany?”). Zwraca wartość klikniętego przycisku albo null (Esc / Anuluj).
//
// zapytaj({ tytul, tresc: '<p>…HTML…</p>', przyciski: [{ tekst, wartosc, glowny?, niebezpieczny? }] })
// Uwaga: tresc to HTML – teksty z plików trzeba w niej zabezpieczyć funkcją esc().

// tresc może też być elementem strony (np. podgląd zmian); szerokie: true – duże okno.
// Element z atrybutem data-wartosc wewnątrz treści też zamyka okno i zwraca swoją wartość (np. lista kopii).

// W ramce z mapą (studio/mapa.html) okienko otwiera się na całej stronie studia – tak jak w innych widokach.
function zapytajWStudiu() {
  try { return window.parent !== window ? window.parent.studioUslugi?.zapytaj ?? null : null; } catch { return null; }
}

export function zapytaj({ tytul, tresc, przyciski, szerokie = false }) {
  const wStudiu = zapytajWStudiu();
  if (wStudiu) return wStudiu({ tytul, tresc, przyciski, szerokie });
  return new Promise(gotowe => {
    const okno = document.createElement('dialog');
    okno.className = 'okno' + (szerokie ? ' szerokie' : '');
    okno.innerHTML = '<h2></h2><div class="okno-tresc"></div><div class="okno-przyciski"></div>';
    okno.querySelector('h2').textContent = tytul;
    const miejsce = okno.querySelector('.okno-tresc');
    if (typeof tresc === 'string') miejsce.innerHTML = tresc; else miejsce.append(tresc);

    let wynik = null;
    let domyslny = null;
    miejsce.addEventListener('click', e => {
      const el = e.target.closest('[data-wartosc]');
      if (el) { wynik = el.dataset.wartosc; okno.close(); }
    });
    for (const p of przyciski.filter(Boolean)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'przycisk' + (p.glowny ? ' glowny' : '') + (p.niebezpieczny ? ' niebezpieczny' : '');
      b.textContent = p.tekst;
      b.addEventListener('click', () => { wynik = p.wartosc ?? null; okno.close(); });
      okno.querySelector('.okno-przyciski').append(b);
      if (p.glowny) domyslny = b;
    }
    okno.addEventListener('close', () => { okno.remove(); gotowe(wynik); });   // Esc też zamyka (wynik = null)
    document.body.append(okno);
    okno.showModal();
    domyslny?.focus();
  });
}
