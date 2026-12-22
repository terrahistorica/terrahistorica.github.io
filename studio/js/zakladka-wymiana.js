// Zakładka „Import i eksport” (etap 9c).
//
// EKSPORT (pobieranie pliku do folderu „Pobrane” – pliki projektu się nie zmieniają):
//   • JSON    – obiekty roku dokładnie tak jak w pliku mapy,
//   • CSV     – tabela do Excela (średnik, polskie znaki),
//   • GeoJSON – punkty, linie tras i obrysy obszarów (np. do QGIS albo geojson.io),
//   • PNG     – obraz mapy roku: granice z flagami, obszary, ruchy i wydarzenia,
//   • notatki – wszystkie notatki studia w jednym pliku Markdown.
// Źródło eksportu: obiekty mapy (pliki mapa-historyczna/dane/obiekty) albo TYLKO robocze obiekty studia
//   (studio/punkty/<rok>.json i studio/rysunki/<rok>.json – nowe, poprawki, usunięcia), jeden rok albo wszystkie lata.
// IMPORT: punkty z CSV / Excela / GeoJSON → robocze punkty studio/punkty/<rok>.json ("studio": "nowy"),
//   czyli tak samo jak punkt dodany na mapie: potem poprawiasz je na Mapie i „➡ Przenosisz na mapę”.

import { esc, rozmiar } from './pomocnicze.js';
import { utworzDanePunktow, slugId } from './punkty-dane.js';
import { mapaKrajow, czesciObszaru, lataGeo, FOLDER_RYSUNKOW } from './rysunki.js';
import { flagaKraju, FOLDER_FLAG, PLIK_FLAG } from './dane-mapy.js';
import { uchwytZeSciezki } from './folder.js';
import {
  czytajJsonZ, wczytajIndeks, lataIndeksu, obiektyRokuZ, nazwyKategorii, NAZWY_TYPOW, IKONY_TYPOW, opcjeLat, rokStartowy, odmiana, pobierz, dzis
} from './pliki-studia.js';

const SHEETJS = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
const KOLOR_DOMYSLNY = '#ffd740';
const ZMIANY = { nowy: '✚ nowe (utworzone w studiu)', poprawka: '✎ poprawki obiektów mapy', usuniecie: '🗑 oznaczone do usunięcia' };
const ZASIEGI = {
  swiat: { nazwa: 'Cały świat', s: -58, n: 80, w: -180, e: 180 },
  europa: { nazwa: 'Europa', s: 34, n: 71.5, w: -12, e: 45 },
  azja: { nazwa: 'Azja Wschodnia i Pacyfik', s: -12, n: 56, w: 90, e: 160 },
  bliski: { nazwa: 'Bliski Wschód i Afryka Płn.', s: 8, n: 43, w: -18, e: 64 }
};

// ---------- CSV ----------
/** Tekst CSV → { naglowki, wiersze: [{ kolumna: wartość }] } (separator ; , albo tab – wykrywany sam). */
export function parsujCsv(tekst) {
  const t = tekst.replace(/^\uFEFF/, '');
  const pierwsza = t.split(/\r?\n/, 1)[0] ?? '';
  const sep = [';', '\t', ','].map(s => [s, pierwsza.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const linie = [];
  let pole = '', linia = [], cudz = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (cudz) {
      if (c === '"' && t[i + 1] === '"') { pole += '"'; i++; } else if (c === '"') cudz = false; else pole += c;
    } else if (c === '"' && pole === '') cudz = true;
    else if (c === sep) { linia.push(pole); pole = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      linia.push(pole); pole = '';
      if (linia.some(x => x !== '')) linie.push(linia);
      linia = [];
    } else pole += c;
  }
  linia.push(pole);
  if (linia.some(x => x !== '')) linie.push(linia);
  const naglowki = (linie.shift() ?? []).map((h, i) => h.trim() || `kolumna ${i + 1}`);
  return { naglowki, wiersze: linie.map(l => Object.fromEntries(naglowki.map((h, i) => [h, (l[i] ?? '').trim()]))) };
}
const poleCsv = v => {
  const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// ---------- dopasowanie kolumn przy imporcie ----------
const POLA_IMPORTU = [
  { klucz: 'nazwa', nazwa: 'Nazwa', wymagane: true, aliasy: ['nazwa', 'name', 'tytul', 'title', 'wydarzenie', 'event'] },
  { klucz: 'lat', nazwa: 'Szerokość (lat)', wymagane: true, aliasy: ['lat', 'latitude', 'szerokosc', 'szer', 'y'] },
  { klucz: 'lng', nazwa: 'Długość (lng)', wymagane: true, aliasy: ['lng', 'lon', 'long', 'longitude', 'dlugosc', 'dl', 'x'] },
  { klucz: 'rok', nazwa: 'Rok', aliasy: ['rok', 'year'] },
  { klucz: 'data', nazwa: 'Data', aliasy: ['data', 'date', 'kiedy'] },
  { klucz: 'miejsceRegion', nazwa: 'Miejsce', aliasy: ['miejsceregion', 'miejsce', 'place', 'region', 'miasto', 'city', 'location'] },
  { klucz: 'opis', nazwa: 'Opis', aliasy: ['opis', 'description', 'desc', 'tresc', 'notes'] },
  { klucz: 'kat', nazwa: 'Kategoria', aliasy: ['kat', 'kategoria', 'category'] },
  { klucz: 'panstwa', nazwa: 'Państwa', aliasy: ['panstwa', 'panstwo', 'country', 'countries', 'kraj', 'kraje'] },
  { klucz: 'kolor', nazwa: 'Kolor', aliasy: ['kolor', 'color', 'colour'] }
];
const prosty = s => String(s ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]/g, '');
const liczba = v => {
  if (typeof v === 'number') return v;
  const s = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.');
  return s === '' ? NaN : Number(s);
};

export function utworzZakladkeWymiana({ el, ctx }) {
  let indeks = null, lata = [], wczytano = false;
  let importDane = null;      // { nazwaPliku, naglowki, wiersze, arkusze?, arkusz? }
  let przypisanie = {};       // klucz pola → nagłówek kolumny ('' = brak)
  const czytajDane = { czytajJson: async s => { const w = await czytajJsonZ(ctx.korzen(), s); if (!w) throw new Error(`nie ma pliku ${s}`); return w; } };
  const danePunktow = utworzDanePunktow({ dane: czytajDane, kopie: ctx.kopie });
  // rysunki robocze (ruchy, deportacje, obszary) – tylko do eksportu
  const daneRysunkow = utworzDanePunktow({ dane: czytajDane, kopie: ctx.kopie, folder: FOLDER_RYSUNKOW, klucz: 'obiekty', typy: ['ruch', 'deportacja', 'obszar'] });
  let lataStudia = [];         // lata z plikami roboczymi (studio/punkty, studio/rysunki)

  el.innerHTML = `
    <header class="zk-pasek"><h2>Import i eksport</h2></header>
    <div class="zk-tresc">
      <section class="zk-karta">
        <h3>⬇ Eksport danych roku</h3>
        <p class="wyciszony zk-maly">Plik trafia do folderu „Pobrane” na komputerze. Pliki projektu się nie zmieniają.</p>
        <div class="zk-filtry">
          <label class="zk-pole">Źródło <select id="wm-zrodlo" title="Co eksportować">
            <option value="mapa">Obiekty mapy (pliki mapy)</option>
            <option value="studio">Tylko robocze ze studia (punkty i rysunki)</option>
          </select></label>
          <label class="zk-pole">Rok <select id="wm-rok"></select></label>
          ${Object.entries(NAZWY_TYPOW).map(([k, n]) => `<label class="zk-check"><input type="checkbox" data-typ="${k}" checked> ${IKONY_TYPOW[k]} ${n}</label>`).join('')}
          <span id="wm-ile" class="wyciszony"></span>
        </div>
        <div class="zk-filtry" id="wm-zmiany" hidden>
          <span class="wyciszony" title="Pole „studio” w plikach roboczych">Zmiany robocze:</span>
          ${Object.entries(ZMIANY).map(([k, n], i) => `<label class="zk-check"><input type="checkbox" data-zmiana="${k}" ${i ? '' : 'checked'}> ${n}</label>`).join('')}
        </div>
        <p class="wyciszony zk-maly" id="wm-zrodlo-opis" hidden>Obiekty z plików <code>studio/punkty/&lt;rok&gt;.json</code> i <code>studio/rysunki/&lt;rok&gt;.json</code>,
          których jeszcze nie przeniesiono na mapę (pole <code>"studio"</code>: nowy / poprawka / usuniecie). Szkice zostają w studiu.</p>
        <div class="wm-formaty">
          <button type="button" class="wm-format" data-eksport="json"><b>JSON</b><span>obiekty dokładnie jak w pliku mapy</span></button>
          <button type="button" class="wm-format" data-eksport="csv"><b>CSV</b><span>tabela do Excela (średnik, polskie znaki)</span></button>
          <button type="button" class="wm-format" data-eksport="geojson"><b>GeoJSON</b><span>punkty, trasy i obrysy – np. do QGIS</span></button>
        </div>
        <h4>🖼 Obraz mapy (PNG)</h4>
        <div class="zk-filtry">
          <label class="zk-pole">Zasięg <select id="wm-zasieg">${Object.entries(ZASIEGI).map(([k, z]) => `<option value="${k}">${z.nazwa}</option>`).join('')}
            <option value="widok">Jak teraz na Mapie w studiu</option></select></label>
          <label class="zk-pole">Szerokość <select id="wm-szerokosc"><option>1600</option><option selected>2400</option><option>3600</option></select> px</label>
          <label class="zk-check"><input type="checkbox" id="wm-flagi" checked> flagi państw</label>
          <button type="button" class="przycisk glowny maly" data-eksport="png">🖼 Zapisz obraz PNG</button>
        </div>
        <canvas id="wm-podglad" class="wm-podglad" hidden></canvas>
        <h4>📒 Notatki</h4>
        <div class="zk-filtry"><button type="button" class="przycisk maly" data-eksport="notatki">⬇ Wszystkie notatki w jednym pliku (.md)</button></div>
      </section>

      <section class="zk-karta">
        <h3>⬆ Import punktów z pliku</h3>
        <p class="wyciszony zk-maly">Tabela z Excela (.xlsx, .xls), plik CSV albo GeoJSON z punktami. Każdy wiersz = jedno wydarzenie (znacznik).
          Punkty trafiają do <b>roboczych punktów</b> (<code>studio/punkty/&lt;rok&gt;.json</code>) – na mapie widać je jako nowe,
          możesz je poprawić i dopiero potem „➡ Przenieść na mapę”.</p>
        <label class="wm-upusc" id="wm-upusc">
          <input type="file" id="wm-plik" accept=".csv,.txt,.tsv,.xlsx,.xls,.ods,.json,.geojson">
          <span>📂 <b>Wybierz plik</b> albo upuść go tutaj</span>
        </label>
        <div id="wm-import"></div>
      </section>
    </div>`;
  const $ = s => el.querySelector(s);
  const typy = () => [...el.querySelectorAll('[data-typ]:checked')].map(c => c.dataset.typ);

  // ---------- eksport ----------
  const zrodlo = () => $('#wm-zrodlo').value;
  const zmiany = () => [...el.querySelectorAll('[data-zmiana]:checked')].map(c => c.dataset.zmiana);
  /** Obiekty do eksportu: { rok (null = wiele lat), obiekty, nazwa pliku bez rozszerzenia, opis do komunikatu }. */
  async function obiektyDoEksportu() {
    const t = typy();
    if (zrodlo() === 'mapa') {
      const rok = +$('#wm-rok').value;
      const { obiekty } = await obiektyRokuZ(ctx.korzen(), indeks, rok);
      return { rok, obiekty: obiekty.filter(o => t.includes(o.typ)), nazwa: `terra-historica-${rok}`, opis: `roku ${rok}` };
    }
    const wybor = $('#wm-rok').value;
    const wszystkie = wybor === 'wszystkie';
    const zm = zmiany();
    danePunktow.ustawKorzen(ctx.korzen());
    daneRysunkow.ustawKorzen(ctx.korzen());
    const obiekty = [];
    for (const r of wszystkie ? lataStudia : [+wybor]) {
      if (!Number.isFinite(r)) continue;
      const [p, rys] = await Promise.all([danePunktow.robocze(r), daneRysunkow.robocze(r)]);
      for (const o of [...p.punkty, ...rys.punkty]) if (t.includes(o.typ) && zm.includes(o.studio)) obiekty.push({ ...o, rok: o.rok ?? r });
    }
    return {
      rok: wszystkie ? null : +wybor, obiekty,
      nazwa: `terra-historica-studio-${wszystkie ? 'wszystkie-lata' : wybor}`,
      opis: wszystkie ? `roboczych ze studia (${odmiana(lataStudia.length, ['rok', 'lata', 'lat'])})` : `roboczych ze studia, rok ${wybor}`
    };
  }
  /** Lista lat w polu „Rok”: lata indeksu mapy albo – dla roboczych – lata z plikami roboczymi (+ „wszystkie lata”). */
  async function ustawLata() {
    const studio = zrodlo() === 'studio';
    $('#wm-zmiany').hidden = !studio;
    $('#wm-zrodlo-opis').hidden = !studio;
    if (!studio) { $('#wm-rok').innerHTML = opcjeLat(lata, rokStartowy(lata)); return; }
    danePunktow.ustawKorzen(ctx.korzen());
    daneRysunkow.ustawKorzen(ctx.korzen());
    const [a, b] = await Promise.all([danePunktow.lataRoboczych(), daneRysunkow.lataRoboczych()]);
    lataStudia = [...new Set([...a, ...b])].sort((x, y) => x - y);
    $('#wm-rok').innerHTML = lataStudia.length
      ? `<option value="wszystkie">Wszystkie lata (${lataStudia.length})</option>` + lataStudia.map(r => `<option value="${r}">${r}</option>`).join('')
      : '<option value="">— brak plików roboczych —</option>';
  }
  async function policzWybrane() {
    try {
      const { obiekty } = await obiektyDoEksportu();
      $('#wm-ile').textContent = `– ${odmiana(obiekty.length, ['obiekt', 'obiekty', 'obiektów'])}`;
      for (const b of el.querySelectorAll('.wm-formaty [data-eksport], [data-eksport="png"]')) b.disabled = !obiekty.length && zrodlo() === 'studio';
    } catch { $('#wm-ile').textContent = ''; }
  }

  function csv(obiekty) {
    const kat = nazwyKategorii(indeks);
    const kol = ['typ', 'id', 'nazwa', 'data', 'rok', 'rokDo', 'kat', 'kategoria', 'panstwa', 'miejsceRegion', 'lat', 'lng', 'trasa', 'kolor', 'symbol', 'zrodloInformacji', 'opis',
      ...(obiekty.some(o => o.studio) ? ['studio'] : [])];
    const wiersze = obiekty.map(o => ({
      ...o, kategoria: kat.get(o.kat) ?? '', panstwa: (o.panstwa ?? []).join(', '),
      trasa: Array.isArray(o.pkt) ? o.pkt.map(p => p.join(' ')).join('; ') : ''
    }));
    return '\uFEFF' + [kol.join(';'), ...wiersze.map(w => kol.map(k => poleCsv(w[k])).join(';'))].join('\r\n') + '\r\n';
  }

  async function granicePotrzebne(rok, obszary) {
    const potrzebne = new Set();
    for (const o of obszary) lataGeo(o.geo, rok, potrzebne);
    const kraje = new Map();
    for (const r of potrzebne) {
      const w = await czytajJsonZ(ctx.korzen(), `mapa-historyczna/lata/${r}.geojson`).catch(() => null);
      if (w) kraje.set(r, mapaKrajow(w.dane));
    }
    return kraje;
  }
  function geometriaObszaru(o, rok, kraje) {
    if (typeof turf === 'undefined') return null;
    try {
      const czesci = czesciObszaru(o.geo, kraje, indeks.ksztalty ?? {}, rok);
      const wielokaty = czesci.flatMap(f => f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates : []);
      return wielokaty.length ? { type: 'MultiPolygon', coordinates: wielokaty } : null;
    } catch { return null; }
  }
  async function geojson(rok, obiekty, nazwa) {
    const obszary = obiekty.filter(o => o.typ === 'obszar');
    const krajeLat = new Map();       // rok obiektu → granice potrzebne jego obszarom
    for (const r of new Set(obszary.map(o => rok ?? o.rok))) krajeLat.set(r, await granicePotrzebne(r, obszary.filter(o => (rok ?? o.rok) === r)));
    const features = [];
    let bezObrysu = 0;
    for (const o of obiekty) {
      const { geo, pkt, ...wlasciwosci } = o;
      let geometry = null;
      if (o.typ === 'znacznik' && Number.isFinite(o.lat) && Number.isFinite(o.lng)) geometry = { type: 'Point', coordinates: [o.lng, o.lat] };
      else if ((o.typ === 'ruch' || o.typ === 'deportacja') && Array.isArray(pkt) && pkt.length >= 2) geometry = { type: 'LineString', coordinates: pkt.map(([la, ln]) => [ln, la]) };
      else if (o.typ === 'obszar') geometry = geometriaObszaru(o, rok ?? o.rok, krajeLat.get(rok ?? o.rok));
      if (!geometry) { bezObrysu++; continue; }
      if (Array.isArray(wlasciwosci.panstwa)) wlasciwosci.panstwa = wlasciwosci.panstwa.join(', ');
      features.push({ type: 'Feature', id: o.id, properties: wlasciwosci, geometry });
    }
    return { tekst: JSON.stringify({ type: 'FeatureCollection', name: nazwa, features }), bezObrysu, ile: features.length };
  }

  // ---------- obraz PNG ----------
  async function obrazMapy(rok, obiekty) {
    const zasieg = $('#wm-zasieg').value;
    let z = ZASIEGI[zasieg];
    if (zasieg === 'widok') {
      const g = ctx.graniceMapy?.();
      if (!g) { ctx.ustawStan('Mapa w studiu nie była jeszcze otwarta – użyto zasięgu „Cały świat”.', 'blad'); z = ZASIEGI.swiat; } else z = g;
    }
    const W = +$('#wm-szerokosc').value;
    const merc = lat => Math.log(Math.tan(Math.PI / 4 + Math.max(-85, Math.min(85, lat)) * Math.PI / 360));
    const skalaX = W / ((z.e - z.w) * Math.PI / 180);
    const H = Math.round((merc(z.n) - merc(z.s)) * skalaX);
    const X = lng => (lng - z.w) * Math.PI / 180 * skalaX;
    const Y = lat => (merc(z.n) - merc(lat)) * skalaX;
    const s = W / 1600;               // skala grubości i rozmiarów

    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const c = canvas.getContext('2d');
    c.fillStyle = '#0b1a2e';
    c.fillRect(0, 0, W, H);

    const granice = (await czytajJsonZ(ctx.korzen(), `mapa-historyczna/lata/${rok}.geojson`))?.dane;
    if (!granice) throw new Error(`nie ma pliku mapa-historyczna/lata/${rok}.geojson`);
    const flagi = $('#wm-flagi').checked ? (await czytajJsonZ(ctx.korzen(), PLIK_FLAG).catch(() => null))?.dane : null;
    const obrazy = new Map();
    async function obrazFlagi(id) {
      if (!obrazy.has(id)) {
        try { obrazy.set(id, await createImageBitmap(await (await uchwytZeSciezki(ctx.korzen(), `${FOLDER_FLAG}/${id}.png`)).getFile())); } catch { obrazy.set(id, null); }
      }
      return obrazy.get(id);
    }
    const sciezka = geom => {
      const p = new Path2D();
      const wielokaty = geom?.type === 'Polygon' ? [geom.coordinates] : geom?.type === 'MultiPolygon' ? geom.coordinates : [];
      for (const w of wielokaty) for (const r of w) r.forEach(([ln, la], i) => (i ? p.lineTo(X(ln), Y(la)) : p.moveTo(X(ln), Y(la))));
      return p;
    };
    const zakres = geom => {
      let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
      const wielokaty = geom?.type === 'Polygon' ? [geom.coordinates] : geom?.type === 'MultiPolygon' ? geom.coordinates : [];
      for (const w of wielokaty) for (const [ln, la] of w[0]) { a = Math.min(a, X(ln)); cc = Math.max(cc, X(ln)); b = Math.min(b, Y(la)); d = Math.max(d, Y(la)); }
      return [a, b, cc - a, d - b];
    };

    // państwa: flaga dopasowana do obrysu (jak w studiu) albo kolor
    for (const f of granice.features ?? []) {
      const p = sciezka(f.geometry);
      const id = flagi ? flagaKraju(flagi, String(f.id), rok) : null;
      const obraz = id ? await obrazFlagi(id) : null;
      c.save();
      c.clip(p, 'evenodd');
      c.fillStyle = '#25354f';
      c.fill(p, 'evenodd');
      if (obraz) {
        const [x, y, w, h] = zakres(f.geometry);
        const r = obraz.width / obraz.height, rr = w / h;
        let dw = w, dh = h;
        if (rr / r > 0.6 && rr / r < 1.6) { if (rr > r) dh = w / r; else dw = h * r; }      // „slice” – bez rozciągania
        c.globalAlpha = 0.8;
        c.drawImage(obraz, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      }
      c.restore();
    }
    c.lineWidth = Math.max(0.6, 0.8 * s);
    c.strokeStyle = 'rgba(16, 24, 38, 0.9)';
    for (const f of granice.features ?? []) c.stroke(sciezka(f.geometry));

    // obszary
    const obszary = obiekty.filter(o => o.typ === 'obszar');
    if (obszary.length) {
      const kraje = await granicePotrzebne(rok, obszary);
      for (const o of obszary) {
        const g = geometriaObszaru(o, rok, kraje);
        if (!g) continue;
        const p = sciezka(g);
        c.globalAlpha = Math.min(0.7, o.krycie ?? 0.35);
        c.fillStyle = o.kolor ?? '#e0b874';
        c.fill(p, 'evenodd');
        c.globalAlpha = 0.9;
        c.strokeStyle = o.kolor ?? '#e0b874';
        c.lineWidth = 1.2 * s;
        c.stroke(p);
      }
      c.globalAlpha = 1;
    }
    // ruchy i deportacje – linia ze strzałką
    for (const o of obiekty.filter(o => (o.typ === 'ruch' || o.typ === 'deportacja') && Array.isArray(o.pkt) && o.pkt.length >= 2)) {
      const pkt = o.pkt.map(([la, ln]) => [X(ln), Y(la)]);
      c.strokeStyle = c.fillStyle = o.kolor ?? '#ffffff';
      c.lineWidth = Math.max(1.5, (o.grubosc ?? 3) * s);
      c.lineJoin = c.lineCap = 'round';
      if (o.typ === 'deportacja') c.setLineDash([8 * s, 6 * s]);
      c.beginPath();
      pkt.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
      c.setLineDash([]);
      const [x1, y1] = pkt.at(-2), [x2, y2] = pkt.at(-1);
      const kat = Math.atan2(y2 - y1, x2 - x1), d = 5 * c.lineWidth;
      c.beginPath();
      c.moveTo(x2 + Math.cos(kat) * d * 0.4, y2 + Math.sin(kat) * d * 0.4);
      c.lineTo(x2 - Math.cos(kat - 0.45) * d, y2 - Math.sin(kat - 0.45) * d);
      c.lineTo(x2 - Math.cos(kat + 0.45) * d, y2 - Math.sin(kat + 0.45) * d);
      c.closePath();
      c.fill();
    }
    // wydarzenia
    for (const o of obiekty.filter(o => o.typ === 'znacznik' && Number.isFinite(o.lat) && Number.isFinite(o.lng))) {
      const r = 4.5 * s * Math.min(2, o.rozmiar ?? 1);
      c.beginPath();
      c.arc(X(o.lng), Y(o.lat), r, 0, Math.PI * 2);
      c.fillStyle = o.kolor ?? KOLOR_DOMYSLNY;
      c.fill();
      c.lineWidth = 1.2 * s;
      c.strokeStyle = '#0b1220';
      c.stroke();
    }
    // podpis
    const pasek = 34 * s;
    c.fillStyle = 'rgba(7, 14, 26, 0.82)';
    c.fillRect(0, H - pasek, W, pasek);
    c.fillStyle = '#e0b874';
    c.font = `600 ${18 * s}px "Cormorant Garamond", Georgia, serif`;
    c.textBaseline = 'middle';
    c.fillText(`Terra Historica · ${rok}`, 12 * s, H - pasek / 2);
    c.fillStyle = '#8e98ad';
    c.font = `${11 * s}px "DM Sans", system-ui, sans-serif`;
    c.textAlign = 'right';
    c.fillText(`${odmiana(obiekty.length, ['obiekt', 'obiekty', 'obiektów'])} · wygenerowano w Studiu ${dzis()}`, W - 12 * s, H - pasek / 2);
    return canvas;
  }

  async function eksportuj(rodzaj, przycisk) {
    const stary = przycisk.innerHTML;
    przycisk.disabled = true;
    try {
      if (rodzaj === 'notatki') {
        const lista = ctx.notatkiLista?.() ?? [];
        if (!lista.length) { ctx.ustawStan('Nie ma notatek do eksportu.', 'blad'); return; }
        const md = lista.map(n => `# ${n.tytul}\n\n` +
          [n.rok != null && `Rok: ${n.rok}`, n.gw && `Państwo: ${n.nazwaPanstwa || n.gw}`, n.status && `Status: ${n.status === 'zrobione' ? 'zrobione' : 'do zrobienia'}`,
            n.tagi?.length && `Etykiety: ${n.tagi.join(', ')}`, `Plik: studio/notatki/${n.plik}`].filter(Boolean).map(s => `*${s}*`).join('  \n') +
          `\n\n${String(n.tresc ?? '').trim()}\n`).join('\n---\n\n');
        pobierz(`notatki-studia-${dzis()}.md`, md, 'text/markdown;charset=utf-8');
        ctx.ustawStan(`Pobrano ${odmiana(lista.length, ['notatkę', 'notatki', 'notatek'])} w jednym pliku.`, 'ok');
        return;
      }
      const { rok, obiekty, nazwa, opis } = await obiektyDoEksportu();
      if (!obiekty.length) {
        ctx.ustawStan(zrodlo() === 'studio' ? 'Nic do eksportu – brak roboczych obiektów tego rodzaju (zaznacz inne typy, zmiany albo rok).' : 'Nic do eksportu – zaznacz typy obiektów albo wybierz inny rok.', 'blad');
        return;
      }
      if (rodzaj === 'png' && rok == null) { ctx.ustawStan('Obraz mapy rysuje się dla jednego roku – wybierz rok zamiast „Wszystkie lata”.', 'blad'); return; }
      if (rodzaj === 'json') {
        const tresc = rok != null ? { rok, obiekty } : { lata: [...new Set(obiekty.map(o => o.rok))].sort((a, b) => a - b), obiekty };
        if (zrodlo() === 'studio') tresc.opis = 'Robocze obiekty Studia Terra Historica (jeszcze nie przeniesione na mapę). Pole "studio": nowy / poprawka / usuniecie.';
        pobierz(`${nazwa}.json`, JSON.stringify(tresc, null, 1) + '\n', 'application/json');
      } else if (rodzaj === 'csv') {
        pobierz(`${nazwa}.csv`, csv(obiekty), 'text/csv;charset=utf-8');
      } else if (rodzaj === 'geojson') {
        przycisk.querySelector('span').textContent = 'liczenie obrysów obszarów…';
        const w = await geojson(rok, obiekty, nazwa);
        pobierz(`${nazwa}.geojson`, w.tekst, 'application/geo+json');
        if (w.bezObrysu) { ctx.ustawStan(`Pobrano ${w.ile} obiektów. Pominięto ${w.bezObrysu} bez współrzędnych albo z pustym obrysem.`, 'blad'); return; }
      } else if (rodzaj === 'png') {
        przycisk.textContent = '⏳ Rysowanie…';
        const canvas = await obrazMapy(rok, obiekty);
        const podglad = $('#wm-podglad');
        podglad.hidden = false;
        podglad.width = canvas.width; podglad.height = canvas.height;
        podglad.getContext('2d').drawImage(canvas, 0, 0);
        const blob = await new Promise(g => canvas.toBlob(g, 'image/png'));
        pobierz(`${nazwa}.png`, blob);
        ctx.ustawStan(`Pobrano obraz mapy ${rok} (${canvas.width}×${canvas.height} px, ${rozmiar(blob.size)}).`, 'ok');
        return;
      }
      ctx.ustawStan(`Pobrano ${odmiana(obiekty.length, ['obiekt', 'obiekty', 'obiektów'])} ${opis} (${rodzaj.toUpperCase()}) – plik jest w folderze „Pobrane”.`, 'ok');
    } catch (e) {
      console.error(e);
      ctx.ustawStan(`Eksport nie udał się: ${e.message}`, 'blad');
    } finally {
      przycisk.disabled = false;
      przycisk.innerHTML = stary;
    }
  }

  // ---------- import ----------
  function wczytajSkrypt(adres) {
    return new Promise((ok, zle) => {
      const s = document.createElement('script');
      s.src = adres;
      s.onload = ok;
      s.onerror = () => zle(new Error('nie wczytano biblioteki do Excela z internetu – sprawdź połączenie albo zapisz tabelę jako CSV'));
      document.head.append(s);
    });
  }
  async function czytajPlik(plik) {
    const n = plik.name.toLowerCase();
    if (/\.(xlsx|xls|ods)$/.test(n)) {
      if (!window.XLSX) await wczytajSkrypt(SHEETJS);
      const ksiazka = window.XLSX.read(await plik.arrayBuffer(), { type: 'array' });
      return { arkusze: ksiazka.SheetNames, ksiazka };
    }
    const tekst = await plik.text();
    if (/\.(json|geojson)$/.test(n)) {
      const d = JSON.parse(tekst);
      const features = d.type === 'FeatureCollection' ? d.features : Array.isArray(d) ? d : d.obiekty ?? [];
      const wiersze = features.map(f => f?.type === 'Feature'
        ? { ...f.properties, ...(f.geometry?.type === 'Point' ? { lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] } : {}) }
        : f);
      const naglowki = [...new Set(wiersze.flatMap(w => Object.keys(w ?? {})))];
      return { naglowki, wiersze: wiersze.map(w => Object.fromEntries(naglowki.map(h => [h, typeof w?.[h] === 'object' && w[h] !== null ? (Array.isArray(w[h]) ? w[h].join(', ') : JSON.stringify(w[h])) : w?.[h] ?? '']))) };
    }
    return parsujCsv(tekst);
  }
  function arkusz(ksiazka, nazwa) {
    const w = window.XLSX.utils.sheet_to_json(ksiazka.Sheets[nazwa], { defval: '', raw: true });
    const naglowki = [...new Set(w.flatMap(r => Object.keys(r)))];
    return { naglowki, wiersze: w.map(r => Object.fromEntries(naglowki.map(h => [h, typeof r[h] === 'string' ? r[h].trim() : r[h]]))) };
  }
  function zgadnijPrzypisanie(naglowki) {
    const wynik = {};
    for (const p of POLA_IMPORTU) wynik[p.klucz] = naglowki.find(h => p.aliasy.includes(prosty(h))) ?? '';
    return wynik;
  }

  async function nowyPlik(plik) {
    try {
      const w = await czytajPlik(plik);
      importDane = { nazwaPliku: plik.name, ...w };
      if (w.ksiazka) Object.assign(importDane, { arkusz: w.arkusze[0] }, arkusz(w.ksiazka, w.arkusze[0]));
      przypisanie = zgadnijPrzypisanie(importDane.naglowki);
      rysujImport();
    } catch (e) {
      console.error(e);
      $('#wm-import').innerHTML = `<div class="komunikat blad">Nie odczytano pliku „${esc(plik.name)}”: ${esc(e.message)}</div>`;
    }
  }

  /** Rok z kolumny „Rok” (null = pusta albo brak kolumny). */
  function rokZWiersza(w) {
    if (!przypisanie.rok) return null;
    const s = String(w[przypisanie.rok] ?? '').trim();
    return s === '' ? null : parseInt(s, 10);
  }
  // najczęstsza kategoria w każdym roku (dla „Kategoria: automatycznie”)
  const najczestsze = new Map();
  async function przygotujKategorie() {
    const potrzebne = new Set([domyslne().rok, ...importDane.wiersze.map(rokZWiersza).filter(r => r != null && lata.includes(r))]);
    for (const r of potrzebne) {
      if (najczestsze.has(r)) continue;
      const ile = new Map();
      try { for (const o of (await obiektyRokuZ(ctx.korzen(), indeks, r)).obiekty) if (o.typ === 'znacznik') ile.set(o.kat, (ile.get(o.kat) ?? 0) + 1); } catch { /* brak pliku */ }
      najczestsze.set(r, [...ile].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null);
    }
  }
  async function odswiezPodglad() {
    if (!importDane) return;
    await przygotujKategorie();
    rysujPodglad();
  }

  /** Wiersz pliku → punkt roboczy (bez id) i lista problemów. */
  function punktZWiersza(w, domyslne) {
    const v = k => (przypisanie[k] ? w[przypisanie[k]] : '');
    const problemy = [], ostrzezenia = [];
    const nazwa = String(v('nazwa') ?? '').trim();
    const lat = liczba(v('lat')), lng = liczba(v('lng'));
    if (!nazwa) problemy.push('brak nazwy');
    if (!Number.isFinite(lat) || Math.abs(lat) > 90) problemy.push('zła szerokość');
    if (!Number.isFinite(lng) || Math.abs(lng) > 180) problemy.push('zła długość');
    let rok = domyslne.rok;
    const rokWiersza = rokZWiersza(w);
    if (rokWiersza != null) rok = rokWiersza;
    if (!lata.includes(rok)) problemy.push(`rok ${Number.isNaN(rok) ? v('rok') : rok} – brak pliku obiektów`);
    let kat = domyslne.kat === 'auto' ? najczestsze.get(rok) ?? null : domyslne.kat;
    const katTekst = String(v('kat') ?? '').trim();
    if (katTekst) {
      const k = (indeks.kategorie ?? []).find(k => k.id === katTekst || prosty(k.nazwa) === prosty(katTekst));
      if (k) kat = k.id; else ostrzezenia.push(`nieznana kategoria „${katTekst}” – użyto domyślnej`);
    }
    if (!kat) problemy.push(`rok ${rok} nie ma jeszcze kategorii – wybierz kategorię domyślną`);
    const znane = new Set(Object.values(indeks.panstwa ?? {}).map(p => p.nazwa));
    const panstwa = String(v('panstwa') ?? '').split(/[;,]/).map(s => s.trim()).filter(Boolean);
    const nieznane = panstwa.filter(p => !znane.has(p));
    if (nieznane.length) ostrzezenia.push(`nieznane państwo: ${nieznane.join(', ')}`);
    let kolor = String(v('kolor') ?? '').trim();
    if (!/^#[0-9a-f]{6}$/i.test(kolor)) { if (kolor) ostrzezenia.push(`zły kolor „${kolor}”`); kolor = domyslne.kolor; }
    const data = v('data');
    return {
      punkt: {
        rok, rokDo: rok, kat, typ: 'znacznik', nazwa, data: data instanceof Date ? data.toLocaleDateString('pl-PL') : String(data ?? '').trim(),
        miejsceRegion: String(v('miejsceRegion') ?? '').trim(),
        lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000,
        kolor, symbol: null, rozmiar: 1, opis: String(v('opis') ?? '').trim(), panstwa, zrodloInformacji: '', studio: 'nowy'
      },
      problemy, ostrzezenia
    };
  }
  const domyslne = () => ({ rok: +($('#wm-imp-rok')?.value ?? lata.at(-1)), kat: $('#wm-imp-kat')?.value || null, kolor: $('#wm-imp-kolor')?.value || KOLOR_DOMYSLNY });

  function rysujImport() {
    const d = importDane;
    const rok = $('#wm-imp-rok')?.value ? +$('#wm-imp-rok').value : rokStartowy(lata);
    const kat = nazwyKategorii(indeks);
    $('#wm-import').innerHTML = `
      <div class="wm-import-glowa"><b>📄 ${esc(d.nazwaPliku)}</b> – ${odmiana(d.wiersze.length, ['wiersz', 'wiersze', 'wierszy'])}, ${odmiana(d.naglowki.length, ['kolumna', 'kolumny', 'kolumn'])}
        ${d.arkusze?.length > 1 ? `<label class="zk-pole">Arkusz <select id="wm-arkusz">${d.arkusze.map(a => `<option${a === d.arkusz ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></label>` : ''}
        <button type="button" class="przycisk maly" data-akcja="anuluj-import">✕ Anuluj</button></div>
      <h4>1. Które kolumny to które pola?</h4>
      <div class="wm-przypisanie">${POLA_IMPORTU.map(p => `<label><span>${p.nazwa}${p.wymagane ? ' <b class="zk-liczba-blad" title="wymagane">*</b>' : ''}</span>
        <select data-pole="${p.klucz}"><option value="">— brak —</option>${d.naglowki.map(h => `<option${h === przypisanie[p.klucz] ? ' selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`).join('')}</div>
      <h4>2. Wartości domyślne <span class="wyciszony zk-maly">(gdy w wierszu ich brak)</span></h4>
      <div class="zk-filtry">
        <label class="zk-pole">Rok <select id="wm-imp-rok">${opcjeLat(lata, rok)}</select></label>
        <label class="zk-pole">Kategoria <select id="wm-imp-kat"></select></label>
        <label class="zk-pole">Kolor <input type="color" id="wm-imp-kolor" value="${KOLOR_DOMYSLNY}"></label>
      </div>
      <h4>3. Podgląd <span id="wm-imp-podsumowanie" class="wyciszony zk-maly"></span></h4>
      <div class="zk-przewijana wm-podglad-tabeli"><table class="zk-tabela" id="wm-imp-tabela"></table></div>
      <div class="zk-filtry"><button type="button" class="przycisk glowny" data-akcja="importuj" id="wm-importuj">➕ Dodaj jako robocze punkty</button></div>`;
    wypelnijKategorie(rok, kat);
  }
  async function wypelnijKategorie(rok, kat) {
    const s = $('#wm-imp-kat');
    let wRoku = [];
    try { wRoku = [...new Set((await obiektyRokuZ(ctx.korzen(), indeks, rok)).obiekty.map(o => o.kat))]; } catch { /* brak */ }
    s.innerHTML = '<option value="auto">automatycznie: najczęstsza w roku punktu</option>' + (wRoku.length
      ? `<optgroup label="Kategorie roku ${rok}">${wRoku.sort((a, b) => String(kat.get(a)).localeCompare(String(kat.get(b)), 'pl')).map(k => `<option value="${esc(k)}">${esc(kat.get(k) ?? k)}</option>`).join('')}</optgroup>`
      : '') + `<optgroup label="Wszystkie kategorie">${(indeks.kategorie ?? []).map(k => `<option value="${esc(k.id)}">${esc(k.nazwa ?? k.id)}</option>`).join('')}</optgroup>`;
    await odswiezPodglad();
  }
  function rysujPodglad() {
    const tabela = $('#wm-imp-tabela');
    if (!tabela || !importDane) return;
    const dom = domyslne();
    const wyniki = importDane.wiersze.map(w => punktZWiersza(w, dom));
    const dobre = wyniki.filter(w => !w.problemy.length).length;
    $('#wm-imp-podsumowanie').textContent = `– ${odmiana(dobre, ['punkt gotowy', 'punkty gotowe', 'punktów gotowych'])} do dodania, ${wyniki.length - dobre} z błędami (pominięte)`;
    $('#wm-importuj').disabled = !dobre;
    $('#wm-importuj').textContent = `➕ Dodaj ${odmiana(dobre, ['punkt', 'punkty', 'punktów'])} jako robocze`;
    const nazwyKat = nazwyKategorii(indeks);
    tabela.innerHTML = `<thead><tr><th></th><th>Nazwa</th><th>Rok</th><th>Kategoria</th><th>Data</th><th>Szer.</th><th>Dł.</th><th>Miejsce</th><th>Uwagi</th></tr></thead><tbody>` +
      wyniki.slice(0, 100).map(({ punkt: p, problemy, ostrzezenia }) => `<tr class="${problemy.length ? 'wm-zly' : ''}">
        <td>${problemy.length ? '✘' : ostrzezenia.length ? '⚠' : '✔'}</td><td>${esc(p.nazwa)}</td><td>${p.rok}</td><td>${esc(nazwyKat.get(p.kat) ?? p.kat ?? '—')}</td><td>${esc(p.data)}</td>
        <td>${Number.isFinite(p.lat) ? p.lat : ''}</td><td>${Number.isFinite(p.lng) ? p.lng : ''}</td><td>${esc(p.miejsceRegion)}</td>
        <td class="zk-maly">${esc([...problemy, ...ostrzezenia].join('; '))}</td></tr>`).join('') +
      (wyniki.length > 100 ? `<tr><td colspan="9" class="wyciszony">… i ${wyniki.length - 100} kolejnych wierszy</td></tr>` : '') + '</tbody>';
  }

  async function importuj() {
    const dom = domyslne();
    const dobre = importDane.wiersze.map(w => punktZWiersza(w, dom)).filter(w => !w.problemy.length).map(w => w.punkt);
    if (!dobre.length) return;
    const poLatach = new Map();
    for (const p of dobre) { if (!poLatach.has(p.rok)) poLatach.set(p.rok, []); poLatach.get(p.rok).push(p); }
    danePunktow.ustawKorzen(ctx.korzen());
    const zrobione = [];
    try {
      for (const [rok, nowe] of poLatach) {
        const [mapowe, robocze] = await Promise.all([danePunktow.mapowe(rok), danePunktow.robocze(rok)]);
        const zajete = new Set([...mapowe.idWPliku, ...robocze.punkty.map(p => p.id)]);
        for (const p of nowe) { p.id = slugId(p.nazwa, rok, zajete); zajete.add(p.id); }
        await danePunktow.zapiszRobocze(rok, [...robocze.punkty, ...nowe]);
        zrobione.push([rok, nowe.length]);
      }
    } catch (e) {
      ctx.ustawStan(`Import przerwany: ${e.message}`, 'blad');
      if (!zrobione.length) return;
    }
    $('#wm-import').innerHTML = `<div class="komunikat"><b>✔ Dodano ${odmiana(dobre.length, ['punkt roboczy', 'punkty robocze', 'punktów roboczych'])}</b>
      (${zrobione.map(([r, n]) => `${r}: ${n}`).join(', ')}) – plik${zrobione.length > 1 ? 'i' : ''} ${zrobione.map(([r]) => `<code>studio/punkty/${r}.json</code>`).join(', ')}.
      <p>Na mapie są widoczne jako <b>nowe</b> punkty: sprawdź je, popraw (symbol, opis, państwa) i kliknij „➡ Przenieś na mapę”.</p>
      ${zrobione.map(([r]) => `<button type="button" class="przycisk maly" data-akcja="na-mape" data-rok="${r}">🗺 Pokaż ${r} na mapie</button>`).join(' ')}</div>`;
    importDane = null;
    $('#wm-plik').value = '';
    ctx.ustawStan(`Zaimportowano ${odmiana(dobre.length, ['punkt', 'punkty', 'punktów'])} jako robocze.`, 'ok');
  }

  // ---------- zdarzenia ----------
  $('#wm-rok').addEventListener('change', policzWybrane);
  $('#wm-zrodlo').addEventListener('change', async () => { await ustawLata(); policzWybrane(); });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.typ || t.dataset.zmiana) policzWybrane();
    else if (t.id === 'wm-plik' && t.files[0]) nowyPlik(t.files[0]);
    else if (t.id === 'wm-arkusz') { Object.assign(importDane, { arkusz: t.value }, arkusz(importDane.ksiazka, t.value)); przypisanie = zgadnijPrzypisanie(importDane.naglowki); rysujImport(); }
    else if (t.dataset.pole && importDane) { przypisanie[t.dataset.pole] = t.value; odswiezPodglad(); }
    else if (t.id === 'wm-imp-rok') wypelnijKategorie(+t.value, nazwyKategorii(indeks));
    else if (t.id === 'wm-imp-kat') odswiezPodglad();
  });
  el.addEventListener('input', e => { if (e.target.id === 'wm-imp-kolor') rysujPodglad(); });
  el.addEventListener('click', e => {
    const ex = e.target.closest('[data-eksport]');
    if (ex) { eksportuj(ex.dataset.eksport, ex); return; }
    const a = e.target.closest('[data-akcja]');
    if (!a) return;
    if (a.dataset.akcja === 'importuj') importuj();
    else if (a.dataset.akcja === 'anuluj-import') { importDane = null; $('#wm-plik').value = ''; $('#wm-import').innerHTML = ''; }
    else if (a.dataset.akcja === 'na-mape') ctx.pokazNaMapie({ rok: +a.dataset.rok, edytor: 'punkty' });   // punkty robocze widać w edytorze studia
  });
  const upusc = $('#wm-upusc');
  upusc.addEventListener('dragover', e => { e.preventDefault(); upusc.classList.add('nad'); });
  upusc.addEventListener('dragleave', () => upusc.classList.remove('nad'));
  upusc.addEventListener('drop', e => {
    e.preventDefault();
    upusc.classList.remove('nad');
    const f = e.dataTransfer.files[0];
    if (f) nowyPlik(f);
  });

  return {
    ustawKorzen() { wczytano = false; importDane = null; },
    async pokaz() {
      if (wczytano) {
        // robocze mogły przybyć na Mapie – odśwież listę lat i liczbę obiektów
        if (zrodlo() === 'studio') { const r = $('#wm-rok').value; await ustawLata(); if ([...$('#wm-rok').options].some(o => o.value === r)) $('#wm-rok').value = r; policzWybrane(); }
        return;
      }
      wczytano = true;
      try { indeks = await wczytajIndeks(ctx.korzen()); } catch (e) {
        ctx.ustawStan(`Nie wczytano indeksu obiektów: ${e.message}`, 'blad');
        return;
      }
      lata = lataIndeksu(indeks);
      await ustawLata();
      $('#wm-import').innerHTML = '';
      policzWybrane();
    },
    /** Do testów: import z gotowego pliku (File). */
    nowyPlik
  };
}
