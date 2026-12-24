// Nagranie kroniki do pliku wideo (etap 21). Przeglądarka nagrywa samą mapę z tej karty, razem z muzyką i efektami, i na bieżąco
// zapisuje film w wybranym pliku (nic nie zbiera się w pamięci). Nagranie trwa tyle, ile kronika – karta musi być cały czas widoczna.
// W czasie nagrywania kronika nie pokazuje paska, nie reaguje na myszkę i pomija pytania, quiz i gry (odtworz(…, { film: true })).

import { zapytaj } from './okno.js';
import { esc } from './pomocnicze.js';

const G = (() => { try { return window.parent !== window && window.parent.document ? window.parent : window; } catch { return window; } })();   // strona studia
const FORMATY = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const JAKOSC = { dobra: 8e6, wysoka: 16e6, mala: 4e6 };
const zegar = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const czekaj = ms => new Promise(ok => setTimeout(ok, ms));
const element = html => { const d = document.createElement('div'); d.className = 'kn-okno'; d.innerHTML = html; return d; };
let trwa = null;                             // bieżące nagranie: { stop() }

export const nagrywanieTrwa = () => !!trwa;

/**
 * k – { dane, nazwa, maSkrot, maAngielski, czas(skrot) → sekundy, odtworz(dane, opcje) → Promise z listą błędów, gracz: { stan(), zakoncz() }, ustawStan }
 * Zwraca { bajty, sekundy, plik } albo null (przerwane przed startem).
 */
export async function nagrajFilm(k) {
  if (trwa) { trwa.stop(); return null; }
  if (!G.navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined' || !G.showSaveFilePicker) {
    await zapytaj({ tytul: 'Nagranie filmu', tresc: '<p>Ta przeglądarka nie umie nagrać karty do pliku. Użyj Chrome albo Edge na komputerze.</p>', przyciski: [{ tekst: 'OK', wartosc: null, glowny: true }] });
    return null;
  }
  const typ = FORMATY.find(f => MediaRecorder.isTypeSupported(f)) ?? 'video/webm', roz = typ.startsWith('video/mp4') ? 'mp4' : 'webm';
  const t = element(`<p>Studio odtworzy kronikę od początku i zapisze ją jako film <b>.${roz}</b>. Nagranie trwa tyle, ile kronika.</p>
    <label>Wersja <select data-p="skrot"><option value="">cała kronika – ok. ${zegar(k.czas(false))}</option>${k.maSkrot ? `<option value="1">wersja skrócona – ok. ${zegar(k.czas(true))}</option>` : ''}</select></label>
    ${k.maAngielski ? '<label>Język <select data-p="jezyk"><option value="pl">polski</option><option value="en">angielski</option></select></label>' : ''}
    <label>Jakość <select data-p="jakosc"><option value="dobra">dobra – ok. 60 MB na minutę</option><option value="wysoka">wysoka – ok. 120 MB na minutę</option><option value="mala">mniejszy plik – ok. 30 MB na minutę</option></select></label>
    <p class="wyciszony">Film ma taki kształt jak okno mapy – zanim zaczniesz, powiększ okno przeglądarki i zwiń menu studia po lewej (przycisk «). Pytania, quiz i gry są w filmie pomijane. Głos lektora z przeglądarki zwykle się nie nagrywa (muzyka i efekty – tak).</p>`);
  if (!(await zapytaj({ tytul: 'Nagraj film', tresc: t, przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '1. Wybierz plik filmu…', wartosc: 'tak', glowny: true }] }))) return null;
  const w = n => t.querySelector(`[data-p="${n}"]`)?.value;
  const opcje = { skrot: w('skrot') === '1', jezyk: w('jezyk') || 'pl', jakosc: JAKOSC[w('jakosc')] ?? JAKOSC.dobra };
  const przerwane = e => { if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') throw e; k.ustawStan('Nagranie filmu: anulowane.'); return null; };
  let uchwyt, strumien;
  try {
    uchwyt = await G.showSaveFilePicker({ suggestedName: `${k.nazwa}${opcje.skrot ? '-skrot' : ''}${opcje.jezyk === 'en' ? '-en' : ''}.${roz}`, types: [{ description: 'Film', accept: { [`video/${roz}`]: [`.${roz}`] } }] });
  } catch (e) { return przerwane(e); }
  if (!(await zapytaj({ tytul: 'Nagraj film', tresc: `<p>Film zapisze się w pliku <b>${esc(uchwyt.name)}</b>.</p><p>Teraz przeglądarka zapyta, czy udostępnić kartę. Zostaw włączone <b>„Udostępnij też dźwięk z karty”</b> i kliknij <b>„Udostępnij”</b> – nic nie jest nigdzie wysyłane.</p><p>Do końca nagrania nie przełączaj karty i nie zmniejszaj okna. Możesz przerwać przyciskiem <b>⏹ Zakończ nagranie</b> – to, co się nagrało, zostanie w pliku.</p>`,
    przyciski: [{ tekst: 'Anuluj', wartosc: null }, { tekst: '2. Zacznij nagrywać', wartosc: 'tak', glowny: true }] }))) return null;
  try {
    strumien = await G.navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, width: { ideal: Math.round(G.innerWidth * G.devicePixelRatio) }, height: { ideal: Math.round(G.innerHeight * G.devicePixelRatio) } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
      preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'include' });
  } catch (e) { return przerwane(e); }
  return zapisz(k, opcje, uchwyt, strumien, typ);
}

async function zapisz(k, opcje, uchwyt, strumien, typ) {
  const obraz = strumien.getVideoTracks()[0], ramka = window.frameElement;
  let przyciety = false;
  // pasek przeglądarki „Udostępniasz tę kartę” zmniejsza okno – kadr musi mieć stały rozmiar przez cały film
  const rozmiar = () => `${ramka?.clientWidth ?? innerWidth}x${ramka?.clientHeight ?? innerHeight}`;
  for (let i = 0, r = '', stoi = 0; i < 30 && stoi < 10; i++) { await czekaj(100); const n = rozmiar(); stoi = n === r ? stoi + 1 : 0; r = n; }
  if (ramka && G.CropTarget && obraz.cropTo) {                       // film pokazuje samą mapę, bez paneli studia
    try { await obraz.cropTo(await G.CropTarget.fromElement(ramka)); przyciety = true; } catch (e) { console.warn('Film: bez przycięcia do mapy', e.message); }
  }
  await czekaj(400);                                                  // pierwsze klatki po przycięciu mają jeszcze stary rozmiar
  const kadr = rozmiar();
  const plik = await uchwyt.createWritable();
  let kolejka = Promise.resolve(), bajty = 0, blad = null, koniec = false;
  const rejestrator = new MediaRecorder(strumien, { mimeType: typ, videoBitsPerSecond: opcje.jakosc, audioBitsPerSecond: 192000 });
  rejestrator.ondataavailable = e => {
    if (!e.data.size) return;
    bajty += e.data.size;
    kolejka = kolejka.then(() => plik.write(e.data)).catch(b => { blad ??= b; koniec = true; });
  };
  const zatrzymany = new Promise(ok => { rejestrator.onstop = ok; });
  rejestrator.onerror = e => { blad ??= e.error ?? new Error('błąd nagrywania'); koniec = true; };
  obraz.addEventListener('ended', () => { koniec = true; });          // „Zakończ udostępnianie” w przeglądarce
  const pasek = G.document.createElement('div');
  pasek.className = 'kronika-film-pasek';
  pasek.innerHTML = '<i></i><span>Nagrywam 0:00</span><button type="button" title="Zakończ nagranie">⏹<b> Zakończ nagranie</b></button>';
  // pasek nagrania leży w menu po lewej, obok mapy (nad mapą byłby widoczny w filmie); przy zwiniętym menu zostaje sam przycisk ⏹
  const obok = ramka?.getBoundingClientRect().left ?? 0;
  pasek.classList.toggle('waski', obok < 180);
  pasek.classList.toggle('schowany', obok < 40);
  pasek.style.width = `${Math.max(0, obok - 12)}px`;
  pasek.querySelector('button').onclick = () => { koniec = true; };
  G.document.body.append(pasek);
  trwa = { stop: () => { koniec = true; } };
  let sekundy = 0;
  try {
    const bledy = await k.odtworz(k.dane, { od: opcje.skrot ? null : 0, skrot: opcje.skrot, jezyk: opcje.jezyk, film: true });
    if (bledy?.length) throw new Error(bledy[0]);
    rejestrator.start(1000);
    let t0 = performance.now();
    while (!koniec) {
      await czekaj(150);
      const st = k.gracz.stan(), t = performance.now();
      if (rejestrator.state === 'recording') sekundy += (t - t0) / 1000;
      t0 = t;
      if (st === 'pauza' && rejestrator.state === 'recording') rejestrator.pause();          // pauza kroniki (spacja) = pauza filmu
      else if (st !== 'pauza' && rejestrator.state === 'paused') rejestrator.resume();
      pasek.querySelector('span').textContent = `${st === 'pauza' ? 'Pauza' : 'Nagrywam'} ${zegar(sekundy)} · ${(bajty / 1048576).toFixed(0)} MB${strumien.getAudioTracks().length ? '' : ' · bez dźwięku'}`;
      if (rozmiar() !== kadr) throw new Error('okno zmieniło rozmiar – film został przerwany w tym miejscu. Nagraj go jeszcze raz bez zmieniania okna.');
      if (st === 'koniec') { await czekaj(1200); koniec = true; } else if (st === 'stop') koniec = true;
    }
  } catch (e) { blad ??= e; } finally {
    if (rejestrator.state !== 'inactive') { rejestrator.stop(); await zatrzymany; }
    await kolejka;
    await plik.close().catch(e => { blad ??= e; });
    strumien.getTracks().forEach(x => x.stop());
    pasek.remove();
    trwa = null;
    if (k.gracz.stan() !== 'stop') k.gracz.zakoncz();
  }
  if (blad) { k.ustawStan(`Nagranie filmu: ${blad.message}`, 'blad'); return null; }
  k.ustawStan(`Film zapisany: ${uchwyt.name} (${zegar(sekundy)}, ${(bajty / 1048576).toFixed(0)} MB${strumien.getAudioTracks().length ? '' : ', bez dźwięku – przy następnym nagraniu włącz „Udostępnij też dźwięk z karty”'}).`, 'ok');
  return { bajty, sekundy, plik: uchwyt.name, przyciety };
}
