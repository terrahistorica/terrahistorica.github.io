// Kronika – animacje na mapie (etap 16). Wszystko włącza się polami kroku:
//   "okrazenie": { "promien": 25 }          zaciskający się pierścień wokół punktu (km; "gdzie" – inne miejsce)
//   "reflektor": true albo promień w km      reszta mapy ciemnieje na czas sceny
//   "ostrzal": "artyleria" | "bomby"         kilka krótkich rozbłysków i smuga dymu przy punkcie
//   "nalot": { "z": [szer, dł], "ile": 3 }   samoloty lecą po łuku do punktu (na końcu spadają bomby)
//   "zeton": "czolg" | "helm" | "kon" | …    żeton jednostki na czubku strzałki, w kolorze strony
//   "droga": true                            strzałka jako droga ewakuacji: kropki i przystanki (przystanki = "daty")
//   "rzeki": ["Wisła", "San"]                rzeki podświetlone na czas sceny (rzeki.json, Natural Earth)
//   "snieg": true / false                    od tej sceny pada / przestaje padać śnieg
//   "wzor": "paski" | "kropki" | "kratka"    wzór zamiast jednolitego wypełnienia obszaru
// Przełącznik „Efekty na mapie” (kronika-ustawienia.js) wyłącza to, co miga i się rusza: śnieg, ostrzał, reflektor i ruch
// pierścienia. Żetony, drogi, rzeki i wzory zostają, bo niosą treść.

import { nazwaRzeki } from './kronika-jezyk.js';

const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const punkt = p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(+v));

/** Żetony jednostek. symbol – rysunek z katalogu mapy (wspolne/symbole.js), rys – własny rysunek 24 × 24. */
export const ZETONY = [
  { id: 'czolg', nazwa: 'czołg (wojska pancerne)', symbol: 'czolg' },
  { id: 'helm', nazwa: 'hełm (piechota)', symbol: 'helm' },
  { id: 'kon', nazwa: 'koń (kawaleria)', rys: '<path d="M7 21 C7 17.2 9.2 15.4 10.6 13.4 L7.4 14.6 C6.2 15 5 14.6 4.4 13.6 L3.6 12.2 C3.2 11.4 3.4 10.6 4 10 L9 5 L9 2 L11.8 4 C16.6 4.6 19.6 8.6 19.6 14 C19.6 16.8 19 19 18.4 21 Z"/><circle class="c" cx="9.6" cy="8.4" r="1"/><path class="c" d="M13.4 6.2 C16 8 17 11 16.6 14.6 L15.6 14.4 C15.8 11.4 15 8.8 12.8 7.2 Z"/>' },
  { id: 'ciezarowka', nazwa: 'ciężarówka (wojska zmotoryzowane)', symbol: 'ciezarowka' },
  { id: 'okret', nazwa: 'okręt', rys: '<path d="M1.4 14.4 H22.6 L20.4 19.4 H4 Z"/><path d="M8 14 V10.6 H15.4 V14 Z M10.2 10.2 V7.4 H13.6 V10.2 Z M11.4 7 V3 H12.4 V7 Z"/><path d="M3.6 14 V12.2 H1.8 V11.2 H6.6 V14 Z M16.8 14 V11.2 H21.6 V12.2 H19.8 V14 Z"/>' },
  { id: 'samolot', nazwa: 'samolot', kierunek: true, rys: '<path d="M22.4 12 C22.4 13 21 13.4 19.4 13.4 L14.6 13.4 L10.4 21.6 H8 L9.8 13.4 H5.4 L3.6 16 H2 L2.8 12 L2 8 H3.6 L5.4 10.6 H9.8 L8 2.4 H10.4 L14.6 10.6 L19.4 10.6 C21 10.6 22.4 11 22.4 12 Z"/>' },
  { id: 'walizka', nazwa: 'walizka (ewakuacja)', symbol: 'uchodzstwo' },
  { id: 'zloto', nazwa: 'sztaby złota', symbol: 'zloto' }
];
export const OSTRZALY = [{ id: 'artyleria', nazwa: 'ostrzał artyleryjski' }, { id: 'bomby', nazwa: 'bombardowanie z powietrza' }];
export const WZORY = [{ id: 'paski', nazwa: 'paski' }, { id: 'kropki', nazwa: 'kropki' }, { id: 'kratka', nazwa: 'kratka' }];
const jest = (lista, id) => lista.some(x => x.id === id);
const SPOKOJNY_PROMIEN = 25;             // km – gdy krok nie podaje promienia

/** Błędy pól etapu 16 w kroku (dla walidacji scenariusza). */
export function bledyEfektow(k) {
  const b = [];
  if (k.zeton != null && !jest(ZETONY, k.zeton)) b.push(`nieznany żeton „${k.zeton}” (możliwe: ${ZETONY.map(x => x.id).join(', ')})`);
  if (k.ostrzal != null && !jest(OSTRZALY, k.ostrzal)) b.push(`nieznany ostrzał „${k.ostrzal}” (artyleria albo bomby)`);
  if (k.wzor != null && !jest(WZORY, k.wzor)) b.push(`nieznany wzór „${k.wzor}” (paski, kropki albo kratka)`);
  if (k.nalot != null && !punkt(k.nalot?.z)) b.push('nalot potrzebuje "z": [szer, dł] (skąd lecą samoloty)');
  if (k.okrazenie != null && !(typeof k.okrazenie === 'object' && (k.okrazenie.promien == null || Number(k.okrazenie.promien) > 0) && (k.okrazenie.gdzie == null || punkt(k.okrazenie.gdzie))))
    b.push('"okrazenie" to { "promien": kilometry }, np. { "promien": 25 }');
  if (k.reflektor != null && typeof k.reflektor !== 'boolean' && !(Number(k.reflektor) > 0)) b.push('"reflektor" to true albo promień w kilometrach');
  if (k.rzeki != null && !(Array.isArray(k.rzeki) && k.rzeki.every(r => typeof r === 'string' && r))) b.push('"rzeki" to lista nazw, np. ["Wisła", "San"]');
  if (k.snieg != null && typeof k.snieg !== 'boolean') b.push('"snieg" to true (zaczyna padać) albo false (przestaje)');
  return b;
}
/** Krótki opis efektów kroku (lista kroków w edytorze). */
export function opisEfektow(k) {
  const n = (l, id) => l.find(x => x.id === id)?.nazwa.replace(/ \(.*/, '') ?? id;
  return [k.zeton ? `żeton: ${n(ZETONY, k.zeton)}` : '', k.droga ? 'droga ewakuacji' : '', k.okrazenie ? 'okrążenie' : '', k.reflektor ? 'reflektor' : '', k.nalot ? 'nalot' : '',
    k.ostrzal ? n(OSTRZALY, k.ostrzal) : '', k.wzor ? `wzór: ${n(WZORY, k.wzor)}` : '', k.rzeki?.length ? `rzeki: ${k.rzeki.join(', ')}` : '', k.snieg === true ? 'zaczyna padać śnieg' : k.snieg === false ? 'koniec śniegu' : ''].filter(Boolean).join(' · ');
}

let rzekiPlik = null;
/** { nazwa: [[[szer, dł]…]…] } – wczytywane raz, dopiero gdy jakaś kronika podświetla rzekę. */
export function wczytajRzeki() {
  rzekiPlik ??= fetch(new URL('rzeki.json', import.meta.url)).then(o => (o.ok ? o.json() : Promise.reject(new Error(`rzeki.json: ${o.status}`)))).then(d => d.rzeki);
  rzekiPlik.catch(() => { rzekiPlik = null; });
  return rzekiPlik;
}

/** Jasność koloru 0–1 (na jasnym krążku – biel, żółć – ikona jest granatowa, na ciemnym biała). */
function jasnosc(kolor) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(kolor).trim());
  if (!m) return 0.5;
  const n = parseInt(m[1], 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
export function htmlZetonu(id, kolor, symbole) {
  const z = ZETONY.find(x => x.id === id);
  if (!z) return '';
  const rys = z.rys ?? symbole?.symbole?.[z.symbol]?.rysunek ?? '';
  const jasny = jasnosc(kolor) > 0.55;
  return `<div class="kronika-zeton" style="--k:${esc(kolor)};--i:${jasny ? '#14233a' : '#fff'};--c:${jasny ? esc(kolor) : '#0c0f1f'}"><svg viewBox="0 0 24 24" aria-hidden="true">${rys}</svg></div>`;
}

/**
 * mapa, L; dodaj(warstwa) / usun(warstwa) – warstwy kroniki; rend – renderer SVG kroniki;
 * animuj(ms, f(t), wygladzaj) i czas() – zegar kroniki (stoi w pauzie, idzie z prędkością odtwarzania);
 * klatki – zbiór funkcji wywoływanych w każdej klatce; wlaczone() – ustawienie „Efekty na mapie”; symbole() – katalog symboli;
 * znaki() – miejsca znaczników kroniki (podpis rzeki je omija)
 */
export function utworzEfekty({ mapa, L, dodaj, usun, rend, animuj, czas, klatki, wlaczone, symbole, znaki = () => [] }) {
  if (!mapa.getPane('kronikaMrok')) {                               // reflektor: nad strzałkami i obszarami, pod znacznikami i dymkami
    for (const [nazwa, z] of [['kronikaMrok', 610], ['kronikaEfekty', 625], ['kronikaPogoda', 635]]) {
      const p = mapa.createPane(nazwa);
      p.style.zIndex = z;
      p.style.pointerEvents = 'none';
    }
  }
  /** Ile pikseli ma na ekranie odcinek o długości km w miejscu ll. */
  function naPiksele(ll, km) {
    const z = mapa.getZoom(), a = mapa.project(ll, z);
    return Math.abs(mapa.project(L.latLng(ll.lat + km / 111.32, ll.lng), z).y - a.y);
  }
  const cicho = p => p.catch(() => {});
  function naMapie(ll, pane, html, klasa = '') {
    const m = dodaj(L.marker(ll, { pane, interactive: false, keyboard: false, icon: L.divIcon({ className: `kronika-kotwica ${klasa}`, iconSize: [0, 0], html }) }));
    return { m, el: () => m.getElement()?.firstElementChild };
  }
  /** Element, którego wielkość zależy od przybliżenia (promień w km). */
  function zPromieniem(w, ll, km, najmniej = 40) {
    const licz = () => w.el()?.style.setProperty('--r', `${Math.round(Math.max(najmniej, naPiksele(ll, km)))}px`);
    licz();
    mapa.on('zoom', licz);
    w.m.on('remove', () => mapa.off('zoom', licz));
  }
  const zniknij = (w, ms = 600) => { w.el()?.classList.remove('widoczny'); setTimeout(() => usun(w.m), ms); };

  // ---------- reflektor ----------
  function reflektor(ll, km) {
    if (!wlaczone()) return () => {};
    const w = naMapie(ll, 'kronikaMrok', '<div class="kronika-mrok"></div>');
    zPromieniem(w, ll, km, 90);
    requestAnimationFrame(() => w.el()?.classList.add('widoczny'));
    return () => zniknij(w, 900);
  }

  // ---------- okrążenie ----------
  const NAJMNIEJSZY_PIERSCIEN = 60;        // px – pierścień zawsze obejmuje symbol znacznika
  const srodekOkrazenia = (k, ll) => (punkt(k.okrazenie.gdzie) ? L.latLng(k.okrazenie.gdzie) : ll);
  /** Ile miejsca nad i pod punktem zajmuje pierścień z grotami (dymek staje za nim). */
  function miejsceOkrazenia(k, ll) {
    if (!k.okrazenie) return null;
    const s = srodekOkrazenia(k, ll), r = Math.max(NAJMNIEJSZY_PIERSCIEN, naPiksele(s, Number(k.okrazenie.promien) || SPOKOJNY_PROMIEN)) * 1.19 + 10;
    const roznica = mapa.latLngToContainerPoint(s).y - mapa.latLngToContainerPoint(ll).y;
    return { gora: r - roznica, dol: r + roznica };
  }
  function okrazenie(ll, km, kolor) {
    const groty = Array.from({ length: 10 }, (_, i) => `<g transform="rotate(${i * 36})"><path d="M0 -118 L7.5 -132 L-7.5 -132 Z"/></g>`).join('');
    const w = naMapie(ll, 'kronikaEfekty', `<div class="kronika-okrazenie" style="--k:${esc(kolor)}"><svg viewBox="-140 -140 280 280" aria-hidden="true"><circle class="ko-tlo" r="112"/><circle class="ko-pas" r="112"/>${groty}</svg></div>`);
    zPromieniem(w, ll, km, NAJMNIEJSZY_PIERSCIEN);
    requestAnimationFrame(() => w.el()?.classList.add('widoczny'));
    const skala = s => w.el()?.style.setProperty('--s', s.toFixed(3));
    if (wlaczone()) {
      skala(2.1);
      cicho(animuj(3200, t => skala(2.1 - 1.1 * t)).then(() => { w.el()?.classList.add('zamkniety'); }));
    } else skala(1);
    return () => zniknij(w);
  }

  // ---------- ostrzał i bombardowanie (spokojne: kilka rozbłysków, dym; nic nie miga na całym ekranie) ----------
  const UKLADY = {
    artyleria: { opoznienie: 700, odstep: 620, miejsca: [[-46, -18], [38, -34], [-14, 34], [58, 16], [-62, 22], [10, -52]] },
    bomby: { opoznienie: 300, odstep: 260, miejsca: [[-60, 14], [-26, 4], [10, -6], [46, -14], [22, 26]] }
  };
  function ostrzal(ll, rodzaj, opoznienie = 0) {
    if (!wlaczone()) return () => {};
    const u = UKLADY[rodzaj] ?? UKLADY.artyleria;
    const w = naMapie(ll, 'kronikaEfekty', `<div class="kronika-ostrzal widoczny">${u.miejsca.map(([x, y]) => `<span style="left:${x}px;top:${y}px"><i class="ko-dym"></i><i class="ko-blysk"></i></span>`).join('')}</div>`);
    const ile = u.miejsca.length, razem = opoznienie + u.opoznienie + ile * u.odstep + 3200;
    cicho(animuj(razem, t => {
      const teraz = t * razem - opoznienie - u.opoznienie;
      [...(w.el()?.children ?? [])].forEach((s, i) => {
        const x = teraz - i * u.odstep, [dym, blysk] = s.children;
        const b = x < 0 || x > 620 ? 0 : x < 90 ? x / 90 : 1 - (x - 90) / 530;
        blysk.style.opacity = (b * 0.9).toFixed(3);
        blysk.style.transform = `translate(-50%, -50%) scale(${(0.45 + Math.min(1, Math.max(0, x) / 420) * 0.75).toFixed(3)})`;
        const d = x < 60 ? 0 : Math.min(1, (x - 60) / 700) * Math.max(0, 1 - Math.max(0, x - 900) / 2300);
        dym.style.opacity = (d * 0.62).toFixed(3);
        dym.style.transform = `translate(-50%, ${(-50 - Math.max(0, x) / 34).toFixed(1)}%) scale(${(0.55 + Math.max(0, x) / 2400).toFixed(3)})`;
      });
    }, false));
    return () => zniknij(w);
  }

  // ---------- nalot: samoloty po łuku ----------
  function nalot(z, ll, { ile = 3, kolor = '#ffd600' } = {}) {
    const P = L.Projection.SphericalMercator, a = P.project(L.latLng(z)), b = P.project(ll);
    const dl = b.distanceTo(a), wygiecie = dl * 0.22 * (b.x >= a.x ? 1 : -1);
    const s = L.point((a.x + b.x) / 2 - ((b.y - a.y) / (dl || 1)) * wygiecie, (a.y + b.y) / 2 + ((b.x - a.x) / (dl || 1)) * wygiecie);
    const nad = (t, n = 0) => {              // punkt łuku; n – odsunięcie w bok (szyk)
      const u = 1 - t, x = u * u * a.x + 2 * u * t * s.x + t * t * b.x, y = u * u * a.y + 2 * u * t * s.y + t * t * b.y;
      const dx = 2 * u * (s.x - a.x) + 2 * t * (b.x - s.x), dy = 2 * u * (s.y - a.y) + 2 * t * (b.y - s.y), d = Math.hypot(dx, dy) || 1;
      return { p: P.unproject(L.point(x - (dy / d) * n, y + (dx / d) * n)), kat: -Math.atan2(dy, dx) * 180 / Math.PI };
    };
    const linia = dodaj(L.polyline([], { pane: 'kronika', renderer: rend, interactive: false, color: kolor, weight: 2.5, opacity: 0.75, dashArray: '2 8', lineCap: 'round' }));
    const N = Math.max(1, Math.min(5, Number(ile) || 3)), rys = ZETONY.find(x => x.id === 'samolot').rys;
    const samoloty = Array.from({ length: N }, () => naMapie(L.latLng(z), 'kronikaEfekty', `<div class="kronika-samolot widoczny" style="--k:${esc(kolor)}"><svg viewBox="0 0 24 24" aria-hidden="true">${rys}</svg></div>`));
    const odstep = dl * 0.075, MS = 2600;
    const ustaw = t => {
      linia.setLatLngs(Array.from({ length: 25 }, (_, i) => nad((i / 24) * Math.min(1, t)).p));
      samoloty.forEach((w, i) => {
        const bok = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? 1 : -1), tt = Math.max(0, t - Math.abs(bok) * 0.05);
        const { p, kat } = nad(Math.min(1.18, tt), bok * odstep);
        w.m.setLatLng(p);
        const e = w.el();
        if (e) { e.style.setProperty('--kat', `${kat.toFixed(1)}deg`); e.style.opacity = tt > 1 ? String(Math.max(0, 1 - (tt - 1) / 0.16)) : '1'; }
      });
    };
    ustaw(0);
    cicho(animuj(MS * 1.28, t => ustaw(t * 1.28), false));
    return { trwa: MS, zamknij: () => { samoloty.forEach(w => zniknij(w)); setTimeout(() => usun(linia), 300); } };
  }

  // ---------- rzeki ----------
  function rzeki(nazwy) {
    let koniec = false;
    const warstwy = [];
    wczytajRzeki().then(dane => {
      if (koniec) return;
      for (const n of nazwy) {
        const l = dane?.[n];
        if (!l) { console.warn(`Kronika: nie ma rzeki „${n}” w rzeki.json`); continue; }
        for (const [weight, opacity, klasa] of [[9, 0.28, 'kr-poswiata'], [3.4, 1, 'kr-nurt']])
          warstwy.push(dodaj(L.polyline(l, { pane: 'kronika', renderer: rend, interactive: false, className: `kronika-rzeka ${klasa}`, color: '#4fc3f7', weight, opacity, lineCap: 'round', lineJoin: 'round' })));
        // podpis: w środku tej części rzeki, którą widać
        const widok = mapa.getBounds().pad(-0.12), pkt = l.reduce((a, b) => (b.length > a.length ? b : a)), widac = pkt.filter(p => widok.contains(p));
        const wybor = widac.length ? widac : pkt, zajete = znaki().map(z => mapa.latLngToContainerPoint(z));
        const kandydaci = [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9].map(u => wybor[Math.floor((wybor.length - 1) * u)]);
        const s = kandydaci.find(p => { const c = mapa.latLngToContainerPoint(p); return zajete.every(z => Math.hypot(z.x - c.x, z.y - c.y + 12) > 48); }) ?? kandydaci[0];
        const w = naMapie(L.latLng(s), 'kronikaEfekty', `<div class="kronika-rzeka-nazwa">${esc(nazwaRzeki(n))}</div>`);
        requestAnimationFrame(() => w.el()?.classList.add('widoczny'));
        warstwy.push(w);
      }
      requestAnimationFrame(() => warstwy.forEach(w => w.getElement?.()?.classList.add('widoczna')));
    }).catch(e => console.error('Kronika:', e));
    return () => {
      koniec = true;
      for (const w of warstwy) {
        if (w.m) zniknij(w);
        else { w.getElement?.()?.classList.remove('widoczna'); setTimeout(() => usun(w), 700); }
      }
    };
  }

  // ---------- żeton na czubku strzałki ----------
  /** Żeton jedzie tuż za grotem (odsunięty o kilkanaście pikseli przeciwnie do kierunku ruchu). */
  const zetony = new Map();                // obiekt mapy → jego żeton (następny odcinek tej samej strzałki przejmuje żeton)
  function zeton(id, kolor, ll, obiekt = null) {
    if (obiekt != null && zetony.has(obiekt)) zniknij(zetony.get(obiekt), 300);
    const w = naMapie(ll, 'kronikaEfekty', htmlZetonu(id, kolor, symbole()));
    if (obiekt != null) zetony.set(obiekt, w);
    requestAnimationFrame(() => w.el()?.classList.add('widoczny'));
    const obrot = ZETONY.find(x => x.id === id)?.kierunek;
    let zy = 0;
    return {
      /** Miejsce zajęte nad i pod czubkiem strzałki (px) – dymek je omija. */
      zajete: () => ({ gora: Math.max(0, 28 - zy), dol: Math.max(0, 28 + zy) }),
      ustaw(p, kat) {
        w.m.setLatLng(p);
        const e = w.el(), r = kat * Math.PI / 180;
        if (!e) return;
        e.style.setProperty('--zx', `${(-Math.cos(r) * 25).toFixed(1)}px`);
        zy = -Math.sin(r) * 25;
        e.style.setProperty('--zy', `${zy.toFixed(1)}px`);
        if (obrot) e.firstElementChild.style.transform = `rotate(${kat.toFixed(1)}deg)`;
      },
      spokojny: () => w.el()?.classList.add('spokojny')
    };
  }

  // ---------- wzory na obszarach ----------
  let nrWzoru = 0;
  /** Zakłada wzór na wielokąt; zwraca wypełnienie (adres wzoru), a sam wzór trzyma w <defs> renderera. */
  function wzor(warstwa, id, kolor) {
    const svg = rend._container;
    if (!svg || !jest(WZORY, id)) return false;
    let defs = svg.querySelector('defs.kronika-wzory');
    if (!defs) { defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); defs.setAttribute('class', 'kronika-wzory'); svg.prepend(defs); }
    const klucz = `${id}|${kolor}`;
    let p = [...defs.children].find(x => x.dataset.klucz === klucz);
    if (!p) {
      const r = { paski: '<path d="M0 0 V12" stroke-width="9"/>', kropki: '<circle cx="6" cy="6" r="2.9" stroke="none"/>', kratka: '<path d="M0 0 V12 M0 6 H12" stroke-width="3"/>' }[id];
      p = document.createElementNS('http://www.w3.org/2000/svg', 'pattern');
      p.id = `kronika-wzor-${++nrWzoru}-${Math.random().toString(36).slice(2, 7)}`;
      p.dataset.klucz = klucz;
      for (const [n, v] of [['width', 12], ['height', 12], ['patternUnits', 'userSpaceOnUse'], ['patternTransform', id === 'kropki' ? 'rotate(30)' : 'rotate(45)']]) p.setAttribute(n, v);
      p.innerHTML = `<rect width="12" height="12" fill="${esc(kolor)}" opacity=".3"/><g fill="${esc(kolor)}" stroke="${esc(kolor)}">${r}</g>`;
      defs.append(p);
    }
    warstwa.setStyle({ fillColor: `url(#${p.id})` });
    return true;
  }

  // ---------- śnieg ----------
  let snieg = null;                        // { canvas, platki, sila, cel }
  function ustawSnieg(wl) {
    const chce = wl && wlaczone();
    if (!snieg && !chce) return;
    if (!wlaczone()) { koniecSniegu(); return; }         // wyłączone efekty: śnieg znika od razu, także w pauzie
    if (!snieg) {
      const canvas = L.DomUtil.create('canvas', 'kronika-snieg', mapa.getPane('kronikaPogoda'));
      snieg = { canvas, platki: [], sila: 0, cel: 0, ostatnio: null };
      klatki.add(klatkaSniegu);
    }
    snieg.cel = chce ? 1 : 0;
  }
  function klatkaSniegu() {
    if (!snieg) return;
    const teraz = czas(), dt = snieg.ostatnio == null ? 0 : Math.min(100, Math.max(0, teraz - snieg.ostatnio));
    snieg.ostatnio = teraz;
    snieg.sila += Math.sign(snieg.cel - snieg.sila) * Math.min(Math.abs(snieg.cel - snieg.sila), dt / 1800);
    if (!snieg.cel && snieg.sila <= 0) { koniecSniegu(); return; }
    const { canvas } = snieg, r = mapa.getSize();
    if (canvas.width !== r.x || canvas.height !== r.y) {
      canvas.width = r.x;
      canvas.height = r.y;
      snieg.platki = Array.from({ length: Math.round(Math.min(170, Math.max(60, (r.x * r.y) / 7000))) }, () => ({ x: Math.random() * r.x, y: Math.random() * r.y, r: 1 + Math.random() * 2.3, v: 0.022 + Math.random() * 0.04, f: Math.random() * 6.3 }));
    }
    L.DomUtil.setPosition(canvas, mapa.containerPointToLayerPoint([0, 0]));       // śnieg jest przyklejony do ekranu, nie do mapy
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, r.x, r.y);
    const mgla = c.createLinearGradient(0, 0, 0, r.y);
    mgla.addColorStop(0, `rgba(226, 238, 250, ${0.2 * snieg.sila})`);
    mgla.addColorStop(1, `rgba(226, 238, 250, ${0.07 * snieg.sila})`);
    c.fillStyle = mgla;
    c.fillRect(0, 0, r.x, r.y);
    c.fillStyle = `rgba(255, 255, 255, ${0.85 * snieg.sila})`;
    c.beginPath();
    for (const p of snieg.platki) {
      p.y += p.v * dt * (0.6 + p.r / 3);
      p.x += Math.sin(teraz / 1400 + p.f) * 0.012 * dt + 0.006 * dt;
      if (p.y > r.y + 4) { p.y = -4; p.x = Math.random() * r.x; }
      if (p.x > r.x + 4) p.x = -4;
      c.moveTo(p.x + p.r, p.y);
      c.arc(p.x, p.y, p.r, 0, 6.3);
    }
    c.fill();
  }
  function koniecSniegu() {
    if (!snieg) return;
    klatki.delete(klatkaSniegu);
    snieg.canvas.remove();
    snieg = null;
  }

  /**
   * Efekty przy miejscu na mapie na czas jednej sceny. ll – punkt; km – domyślny promień; kolor – kolor strony.
   * Zwraca funkcję, która je kończy.
   */
  const trwajace = new Set();              // zakończenia efektów scen, które jeszcze trwają
  function scena(k, ll, { km = SPOKOJNY_PROMIEN, kolor = '#ffd740' } = {}) {
    const konce = [];
    if (k.rzeki?.length) konce.push(rzeki(k.rzeki));
    if (ll) {
      if (k.reflektor) konce.push(reflektor(ll, Number(k.reflektor) > 1 ? Number(k.reflektor) : km * 1.6));
      if (k.okrazenie) konce.push(okrazenie(srodekOkrazenia(k, ll), Number(k.okrazenie.promien) || SPOKOJNY_PROMIEN, k.okrazenie.kolor || kolor));
      let opoznienie = 0;
      if (k.nalot && punkt(k.nalot.z)) { const n = nalot(k.nalot.z, ll, k.nalot); opoznienie = n.trwa * 0.9; konce.push(n.zamknij); }
      if (k.ostrzal) konce.push(ostrzal(ll, k.ostrzal, opoznienie));
    }
    const koniec = () => { trwajace.delete(koniec); konce.splice(0).forEach(f => f()); };
    trwajace.add(koniec);
    return koniec;
  }
  /** Skok albo zamknięcie kroniki w połowie sceny: efekty kończą się od razu (także rzeki, które dopiero się wczytują). */
  function przerwij() {
    [...trwajace].forEach(f => f());
    setTimeout(() => {                     // wzory, których nie używa już żaden obszar
      const svg = rend._container;
      svg?.querySelectorAll('defs.kronika-wzory pattern').forEach(p => { if (!svg.querySelector(`[fill="url(#${p.id})"]`)) p.remove(); });
    }, 800);
  }

  return { scena, miejsceOkrazenia, zeton, wzor, ustawSnieg, koniecSniegu, przerwij, pada: () => !!snieg?.cel };
}
