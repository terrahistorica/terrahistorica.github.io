// Zdjęcia kroniki (etap 15). Krok { "typ": "zdjecie", "plik": "…", "tytul", "podpis", "zrodlo", "link" } i dodatkowo:
//   galeria   – [{ plik, tytul, podpis, zrodlo, link, … }] – kolejne zdjęcia tej samej sceny, pokazywane jedno po drugim
//   zblizenie – { x, y, skala } – kamera najeżdża na miejsce zdjęcia (x, y w procentach szerokości i wysokości)
//   zaznacz   – { x, y, w, h } – skan dokumentu: najpierw cała strona, potem najazd na podświetlony prostokąt (w procentach)
//   cytat     – zdanie z dokumentu albo jego tłumaczenie, pod skanem
// Zbliżenie, zaznaczenie i cytat może mieć też każde zdjęcie galerii. Dymek kroku „obiekt” i „napis” może mieć portret:
//   portret (plik), portretPodpis („gen. Tadeusz Kutrzeba”), portretZrodlo, portretLink.
const esc = t => String(t ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
const miedzy = (v, a, b) => Math.min(b, Math.max(a, v));
const liczba = v => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);

/** Zdjęcia kroku po kolei (pierwsze to sam krok); wpisy bez pliku pomija. */
export const zdjeciaKroku = k => [k, ...(Array.isArray(k?.galeria) ? k.galeria : [])].filter(z => z?.plik);
/** Teksty jednego zdjęcia, które widz czyta. */
export const tekstyZdjecia = z => [z.tytul, z.podpis, z.cytat];

/** Zaznaczony prostokąt w procentach albo null. */
export function prostokat(z) {
  const p = z?.zaznacz;
  if (!p) return null;
  const [x, y, w, h] = [p.x, p.y, p.w, p.h].map(liczba);
  if ([x, y, w, h].includes(null) || w <= 0 || h <= 0) return null;
  const lewy = miedzy(x, 0, 99), gorny = miedzy(y, 0, 99);
  return { x: lewy, y: gorny, w: Math.min(w, 100 - lewy), h: Math.min(h, 100 - gorny) };
}
/** Dokąd najeżdża kamera: { x, y, skala } z pola „zblizenie”; null = bez najazdu (dokument liczy ustawDokument). */
export function najazd(z) {
  const b = z?.zblizenie, x = liczba(b?.x), y = liczba(b?.y);
  return b && x != null && y != null ? { x: miedzy(x, 0, 100), y: miedzy(y, 0, 100), skala: miedzy(liczba(b.skala) ?? 2, 1, 6) } : null;
}
/** Przesunięcie (w procentach zdjęcia), po którym punkt (x, y) jest na środku, a zdjęcie dalej wypełnia całe okno. */
export function przesuniecie({ x, y, skala }) {
  const os = v => Math.round(miedzy(50 - v * skala, 100 - 100 * skala, 0) * 100) / 100;
  return { tx: os(x), ty: os(y) };
}

/**
 * Dokument w oknie o stałej wielkości (.km-dokument): cała strona mieści się w oknie, a najazd kończy się tak, że zaznaczone
 * zdanie zajmuje prawie całą szerokość. Wywoływać po wczytaniu obrazu.
 */
export function ustawDokument(okno, p) {
  const warstwa = okno.querySelector('.km-warstwa'), img = okno.querySelector('img');
  const w = okno.clientWidth, h = okno.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight;
  if (!w || !h || !iw || !ih) return;
  const pas = Math.min(w / iw, h / ih), sw = iw * pas, sh = ih * pas;                        // strona w całości
  const skala = miedzy(Math.min(0.92 * w / (sw * p.w / 100), 0.86 * h / (sh * p.h / 100)), 1, 6);
  // przesunięcie: środek zaznaczenia na środek okna, ale bez pustych brzegów (chyba że strona jest mniejsza od okna)
  const os = (okna, strony, srodek) => (strony * skala <= okna ? (okna - strony * skala) / 2 : miedzy(okna / 2 - srodek * strony * skala, okna - strony * skala, 0));
  const lewy = (w - sw) / 2, gorny = (h - sh) / 2;
  Object.assign(warstwa.style, { position: 'absolute', left: `${lewy}px`, top: `${gorny}px`, width: `${sw}px`, height: `${sh}px` });
  okno.style.setProperty('--tx', `${Math.round(os(w, sw, (p.x + p.w / 2) / 100) - lewy)}px`);
  okno.style.setProperty('--ty', `${Math.round(os(h, sh, (p.y + p.h / 2) / 100) - gorny)}px`);
  okno.style.setProperty('--zs', String(Math.round(skala * 1000) / 1000));
}

/** Podpis pod zdjęciem albo filmem. */
export const podpisZdjecia = z => (z.tytul || z.podpis || z.zrodlo || z.cytat)
  ? `<figcaption>${z.cytat ? `<q class="km-cytat">${esc(z.cytat)}</q>` : ''}${z.tytul ? `<b>${esc(z.tytul)}</b>` : ''}${z.podpis ? `<span>${esc(z.podpis).replace(/(\d) r\./g, '$1\u00a0r.')}</span>` : ''}${z.zrodlo ? `<small>${esc(z.zrodlo)}</small>` : ''}</figcaption>` : '';
/** Jedno zdjęcie (figure). Ruch zaczyna się dopiero po dodaniu do .km-okno klasy z data-ruch (gdy zdjęcie wchodzi na ekran). */
export function htmlZdjecia(z, adres) {
  const p = prostokat(z), n = p ? null : najazd(z);
  const { tx, ty } = n ? przesuniecie(n) : {};
  return `<figure class="km-figura"><div class="km-okno${p ? ' km-dokument' : ''}" data-ruch="${n || p ? 'km-najazd' : z.ruch === false ? '' : 'km-ruch'}"${n ? ` style="--tx:${tx}%;--ty:${ty}%;--zs:${Math.round(n.skala * 100) / 100}"` : ''}>
    <div class="km-warstwa"><img class="km-plik" src="${esc(adres)}" alt="${esc(z.tytul ?? z.podpis ?? '')}" decoding="async">${p ? `<i class="km-zaznacz" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%"></i>` : ''}</div></div>${podpisZdjecia(z)}</figure>`;
}
/** Kropki pod galerią. */
export const kropkiGalerii = ile => (ile > 1 ? `<div class="km-kropki" aria-hidden="true">${'<i></i>'.repeat(ile)}</div>` : '');

/** Portret w dymku. */
export const htmlPortretu = (k, adres) => (adres ? `<span class="kd-portret"><img src="${esc(adres)}" alt="">${k.portretPodpis ? `<small>${esc(k.portretPodpis)}</small>` : ''}</span>` : '');

/** Czy kronika ma jakiekolwiek zdjęcie (przycisk „Sepia” na pasku). */
export const maZdjecia = kroki => kroki.some(k => k.typ === 'zdjecie' || k.portret || k.obraz || (k.styl === 'biogram' && k.plik));
