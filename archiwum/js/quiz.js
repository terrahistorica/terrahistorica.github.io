// Krótki quiz na końcu teczki (dane/quizy.json): po jednym pytaniu, wyjaśnienie zaraz po odpowiedzi.
import { esc } from './dane.js';
import { pobierz } from './tekst.js';

const tasuj = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/** Wstawia quiz teczki do pola; gdy teczka nie ma quizu, pole zostaje ukryte. */
export async function wstawQuiz(pole, id) {
  const pytania = (await pobierz('dane/quizy.json')).quizy[id];
  if (!pytania) return;
  let nr = 0, punkty = 0;
  const srodek = document.createElement('div');
  pole.innerHTML = '<h2>Sprawdź, co pamiętasz</h2>';
  pole.append(srodek);
  pole.hidden = false;

  function poczatek() {
    nr = 0; punkty = 0;
    srodek.innerHTML = `<p>${pytania.length} pytań z tej teczki.</p><p><button type="button" class="przycisk" data-quiz="start">Zacznij quiz</button></p>`;
  }
  function pytanie() {
    const [tresc, odpowiedzi, dobra] = pytania[nr];
    srodek.innerHTML = `<p class="quiz-nr">Pytanie ${nr + 1} z ${pytania.length}</p><h3 tabindex="-1">${esc(tresc)}</h3>
      <div class="quiz-odpowiedzi">${tasuj(odpowiedzi.map((o, i) => [o, i === dobra])).map(([o, d]) => `<button type="button" data-odpowiedz="${d ? 1 : 0}">${esc(o)}</button>`).join('')}</div><div class="quiz-wynik" role="status"></div>`;
    srodek.querySelector('h3').focus({ preventScroll: true });
  }
  function odpowiedz(b) {
    const dobrze = b.dataset.odpowiedz === '1', [, odpowiedzi, dobra, wyjasnienie] = pytania[nr];
    if (dobrze) punkty++;
    for (const x of srodek.querySelectorAll('[data-odpowiedz]')) { x.disabled = true; if (x.dataset.odpowiedz === '1') x.classList.add('dobra'); else if (x === b) x.classList.add('zla'); }
    srodek.querySelector('.quiz-wynik').innerHTML = `<p><strong>${dobrze ? 'Dobrze.' : 'Nie tym razem.'}</strong> ${dobrze ? '' : `Poprawna odpowiedź: „${esc(odpowiedzi[dobra])}”. `}${esc(wyjasnienie)}</p><p><button type="button" class="przycisk" data-quiz="dalej">${nr + 1 < pytania.length ? 'Następne pytanie' : 'Pokaż wynik'}</button></p>`;
    srodek.querySelector('[data-quiz]').focus({ preventScroll: true });
  }
  srodek.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.odpowiedz) return odpowiedz(b);
    if (b.dataset.quiz === 'dalej') nr++; else { nr = 0; punkty = 0; }
    if (nr < pytania.length) return pytanie();
    srodek.innerHTML = `<p class="quiz-punkty" tabindex="-1"><strong>${punkty} z ${pytania.length}</strong></p><p><button type="button" class="przycisk przycisk--cichy" data-quiz="start">Jeszcze raz</button></p>`;
    srodek.querySelector('.quiz-punkty').focus({ preventScroll: true });
  });
  poczatek();
}
