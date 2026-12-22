// Odczyt i zapis plików tekstowych oraz sprawdzanie JSON.
//
// Studio zachowuje „zwyczaje” każdego pliku: końce linii (LF – styl Unix, CRLF – styl Windows)
// i znak BOM na początku. Bez tego Git pokazywałby po zapisie, że zmienił się cały plik.

/** Bajty pliku → tekst (bez znaku BOM). */
export function dekoduj(bajty) {
  const bom = bajty[0] === 0xEF && bajty[1] === 0xBB && bajty[2] === 0xBF;
  const tresc = bom ? bajty.subarray(3) : bajty;
  try {
    return { tekst: new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(tresc), bom, zleKodowanie: false };
  } catch {
    // to nie jest UTF-8 (np. stare kodowanie Windows) – pokażemy, ale zapis mógłby zepsuć znaki
    return { tekst: new TextDecoder('utf-8', { ignoreBOM: true }).decode(tresc), bom, zleKodowanie: true };
  }
}

/** Czyta plik jako tekst UTF-8. Zwraca tekst i informacje potrzebne do bezpiecznego zapisu. */
export async function czytajTekst(uchwyt) {
  const plik = await uchwyt.getFile();
  const { tekst, bom, zleKodowanie } = dekoduj(new Uint8Array(await plik.arrayBuffer()));

  // końce linii i najdłuższa linia
  let crlf = 0, lf = 0, najdluzsza = 0, poczatek = 0;
  for (let i = tekst.indexOf('\n'); ; i = tekst.indexOf('\n', poczatek)) {
    const koniec = i === -1 ? tekst.length : i;
    if (koniec - poczatek > najdluzsza) najdluzsza = koniec - poczatek;
    if (i === -1) break;
    if (i > 0 && tekst.charCodeAt(i - 1) === 13) crlf++; else lf++;
    poczatek = i + 1;
  }

  return {
    tekst,
    bom,
    eol: crlf > lf ? '\r\n' : '\n',
    mieszane: crlf > 0 && lf > 0,
    najdluzsza,
    zleKodowanie,
    lastModified: plik.lastModified,
    rozmiar: plik.size
  };
}

/** Dokładne bajty, które trafią na dysk (UTF-8, z BOM albo bez). */
export const bajtyDoZapisu = (tekst, { bom = false } = {}) => new TextEncoder().encode(bom ? '\uFEFF' + tekst : tekst);

export function rowneBajty(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

/** Zapisuje bajty (albo tekst) do pliku. Zwraca świeży obiekt File (nowy rozmiar i data zmiany). */
export async function zapiszTekst(uchwyt, tekst, { bom = false } = {}) {
  // createWritable pisze najpierw do pliku tymczasowego i podmienia oryginał dopiero przy close() –
  // jeśli coś się nie uda w trakcie, oryginał zostaje nietknięty.
  const zapis = await uchwyt.createWritable();
  try {
    await zapis.write(typeof tekst === 'string' ? bajtyDoZapisu(tekst, { bom }) : tekst);
    await zapis.close();
  } catch (e) {
    await zapis.abort().catch(() => {});
    throw e;
  }
  return uchwyt.getFile();
}

// ---------- sprawdzanie JSON ----------

/**
 * Sprawdza, czy tekst jest poprawnym JSON.
 * Zwraca null (wszystko dobrze) albo { pozycja, komunikat } – pozycja to numer znaku z błędem.
 */
export function sprawdzJson(tekst) {
  try {
    JSON.parse(tekst);
    return null;
  } catch (e) {
    // JSON.parse nie zawsze podaje miejsce błędu – szukamy go sami i opisujemy po polsku
    return znajdzBladJson(tekst) ?? { pozycja: null, komunikat: e.message };
  }
}

function znajdzBladJson(t) {
  let i = 0;
  class BladJson { constructor(komunikat, pozycja) { this.komunikat = komunikat; this.pozycja = pozycja; } }
  const blad = (komunikat, pozycja = i) => { throw new BladJson(komunikat, Math.min(pozycja, t.length)); };
  const KONIEC = 'plik urywa się za wcześnie – brakuje zamykającego nawiasu } lub ]';

  const odstepy = () => {
    while (i < t.length) {
      const c = t.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13) i++; else break;
    }
  };

  function wartosc() {
    odstepy();
    if (i >= t.length) blad(KONIEC);
    const c = t[i];
    if (c === '{') return obiekt();
    if (c === '[') return lista();
    if (c === '"') return tekst();
    if (c === '-' || (c >= '0' && c <= '9')) return liczba();
    for (const slowo of ['true', 'false', 'null']) {
      if (t.startsWith(slowo, i)) { i += slowo.length; return; }
    }
    if (c === "'") blad('tekst musi być w podwójnym cudzysłowie "…", nie w apostrofach \'…\'');
    if (c === '/') blad('w JSON nie wolno pisać komentarzy (// albo /* */)');
    if (c === '}' || c === ']') blad(`nieoczekiwany nawias ${c} – brakuje tu wartości`);
    blad(`nieoczekiwany znak „${c}” – tu powinna być wartość (tekst w "…", liczba, true, false, null, { } albo [ ])`);
  }

  function obiekt() {
    i++;
    odstepy();
    if (t[i] === '}') { i++; return; }
    let przecinek = -1;
    for (;;) {
      odstepy();
      if (t[i] === '}' && przecinek >= 0) blad('zbędny przecinek – po ostatnim elemencie przed } nie stawia się przecinka', przecinek);
      if (i >= t.length) blad(KONIEC);
      if (t[i] !== '"') blad(t[i] === "'" ? 'nazwa pola musi być w podwójnym cudzysłowie "…", nie w apostrofach' : 'nazwa pola musi być w cudzysłowie "…"');
      tekst();
      odstepy();
      if (t[i] !== ':') blad('po nazwie pola brakuje dwukropka :');
      i++;
      wartosc();
      odstepy();
      if (t[i] === ',') { przecinek = i; i++; continue; }
      if (t[i] === '}') { i++; return; }
      blad(i >= t.length ? KONIEC : 'brakuje przecinka , (albo nawiasu } zamykającego obiekt) przed tym miejscem');
    }
  }

  function lista() {
    i++;
    odstepy();
    if (t[i] === ']') { i++; return; }
    let przecinek = -1;
    for (;;) {
      odstepy();
      if (t[i] === ']' && przecinek >= 0) blad('zbędny przecinek – po ostatnim elemencie przed ] nie stawia się przecinka', przecinek);
      wartosc();
      odstepy();
      if (t[i] === ',') { przecinek = i; i++; continue; }
      if (t[i] === ']') { i++; return; }
      blad(i >= t.length ? KONIEC : 'brakuje przecinka , (albo nawiasu ] zamykającego listę) przed tym miejscem');
    }
  }

  function tekst() {
    const start = i;
    i++;
    for (;;) {
      if (i >= t.length) blad('tekst nie jest zamknięty cudzysłowem "', start);
      const c = t.charCodeAt(i);
      if (c === 34) { i++; return; }                      // "
      if (c === 92) {                                      // \
        const n = t[i + 1];
        if (n === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(t.slice(i + 2, i + 6))) blad('po \\u muszą być 4 znaki szesnastkowe (np. \\u00f3)');
          i += 6;
          continue;
        }
        if (!'"\\/bfnrt'.includes(n ?? '')) blad(`niedozwolony znak po ukośniku: \\${n ?? ''} – sam ukośnik zapisuje się jako \\\\`);
        i += 2;
        continue;
      }
      if (c < 32) blad(c === 10 || c === 13
        ? 'tekst w "…" nie może przechodzić do nowej linii – brakuje zamykającego cudzysłowu albo użyj \\n'
        : 'w tekście jest niedozwolony znak sterujący (np. tabulator) – zapisz go jako \\t');
      i++;
    }
  }

  function liczba() {
    const wzor = /-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y;
    wzor.lastIndex = i;
    const m = wzor.exec(t);
    if (!m) blad('błędnie zapisana liczba');
    i += m[0].length;
    if (/[0-9.eE]/.test(t[i] ?? '')) blad('błędnie zapisana liczba (np. zero na początku albo dwie kropki)');
  }

  try {
    wartosc();
    odstepy();
    if (i < t.length) blad('po końcu danych jest jeszcze dodatkowy tekst');
    return null;
  } catch (e) {
    if (e instanceof BladJson) return { pozycja: e.pozycja, komunikat: e.komunikat };
    throw e;
  }
}
