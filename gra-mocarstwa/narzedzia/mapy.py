"""Przygotowuje uproszczone mapy gry + sąsiedztwa + punkty środkowe.
Uruchomienie (Python 3 + pip install shapely):  python mapy.py
Wynik: ../mapy/<rok>.geojson oraz robocze geo-<rok>.json (dla scenariusze.py)
"""
import json, math, sys
from shapely.geometry import shape, mapping, MultiPolygon, Polygon
from shapely.ops import nearest_points, polylabel
from shapely.affinity import translate
from shapely.geometry import box, LineString
from shapely.ops import unary_union
from podzial import PODZIAL

def podziel(features, plan):
    out, info = [], {}
    for f in features:
        if f['tid'] not in plan:
            out.append(f); continue
        g = shape(f['geometry']).buffer(0)
        reszta = g; czesci = []
        for k, (nazwa, boxy, udz) in enumerate(plan[f['tid']]):
            nid = f['tid'] if k == 0 else f"{f['tid']}-{k+1}"
            if boxy is None:
                cz = reszta
            else:
                cz = reszta.intersection(unary_union([box(*b) for b in boxy])).buffer(0)
            reszta = reszta.difference(cz).buffer(0)
            czesci.append([nid, nazwa, udz, cz])
        # resztki → najbliższa część
        if not reszta.is_empty:
            kawalki = list(reszta.geoms) if hasattr(reszta, 'geoms') else [reszta]
            for kaw in kawalki:
                if kaw.area < 1e-6: continue
                cel = min(czesci, key=lambda c: c[3].distance(kaw) if not c[3].is_empty else 1e9)
                cel[3] = cel[3].union(kaw).buffer(0)
        for nid, nazwa, udz, cz in czesci:
            polys = [p for p in (cz.geoms if hasattr(cz, 'geoms') else [cz]) if p.geom_type == 'Polygon' and p.area > 1e-4]
            if not polys: print('PUSTA CZĘŚĆ', nid, nazwa); continue
            gg = MultiPolygon(polys) if len(polys) > 1 else polys[0]
            out.append({'tid': nid, 'nazwa': nazwa, 'geometry': mapping(gg)})
        info[f['tid']] = [[nid, nazwa, list(udz)] for nid, nazwa, udz, cz in czesci]
    return out, info

import os
TU = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(TU, '..') + '/'

def haversine(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, [a.x, a.y, b.x, b.y])
    dlon, dlat = lon2 - lon1, lat2 - lat1
    h = math.sin(dlat/2)**2 + math.cos(lat1)*math.cos(lat2)*math.sin(dlon/2)**2
    return 6371 * 2 * math.asin(math.sqrt(h))

def najwiekszy(g):
    if isinstance(g, Polygon): return g
    return max(g.geoms, key=lambda p: p.area)

def przygotuj(nazwa, features, tol, prog_morze=360):
    features, podz = podziel(features, PODZIAL.get(nazwa, {}))
    teryt = []
    for f in features:
        g = shape(f['geometry']).buffer(0)
        teryt.append((f['tid'], f['nazwa'], g))
    # punkty środkowe (na największym kawałku)
    srodki = {}
    for tid, n, g in teryt:
        p = polylabel(najwiekszy(g), tolerance=0.05)
        srodki[tid] = [round(p.y, 3), round(p.x, 3)]
    # sąsiedztwa
    sas = {tid: {} for tid, _, _ in teryt}
    def kopie(g):
        minx, miny, maxx, maxy = g.bounds
        out = [g]
        if minx < -170: out.append(translate(g, 360))
        if maxx > 170: out.append(translate(g, -360))
        return out
    for i in range(len(teryt)):
        ti, _, gi = teryt[i]
        for j in range(i+1, len(teryt)):
            tj, _, gj = teryt[j]
            best = None
            for a in kopie(gi):
                # szybki filtr bbox (~6 stopni)
                ax0, ay0, ax1, ay1 = a.bounds
                bx0, by0, bx1, by1 = gj.bounds
                if ax0 - 8 > bx1 or bx0 - 8 > ax1 or ay0 - 6 > by1 or by0 - 6 > ay1:
                    continue
                if a.distance(gj) < 1e-6:
                    best = 0; break
                p1, p2 = nearest_points(a, gj)
                d = haversine(p1, p2)
                if d <= prog_morze:
                    seg = LineString([p1, p2]); sb = seg.bounds
                    for tk, _, gk in teryt:
                        if tk in (ti, tj): continue
                        kb = gk.bounds
                        if kb[0] > sb[2] or kb[2] < sb[0] or kb[1] > sb[3] or kb[3] < sb[1]: continue
                        if seg.intersection(gk).length > 0.15: d = 1e9; break
                if best is None or d < best: best = d
            if best is None: continue
            if best < 12:
                typ = 'l'
            elif best <= prog_morze:
                typ = 'm'
            else:
                continue
            sas[ti][tj] = typ; sas[tj][ti] = typ
    # izolowane: połącz z 2 najbliższymi drogą morską
    for tid, _, g in teryt:
        if sas[tid]: continue
        odl = []
        for t2, _, g2 in teryt:
            if t2 == tid: continue
            dmin = min(haversine(*nearest_points(a, g2)) for a in kopie(g))
            odl.append((dmin, t2))
        odl.sort()
        for d, t2 in odl[:2]:
            sas[tid][t2] = 'o'; sas[t2][tid] = 'o'
    # geometria uproszczona
    feats = []
    for tid, n, g in teryt:
        s = g.simplify(tol, preserve_topology=True)
        if s.is_empty: s = g
        m = mapping(s)
        def okr(c):
            if isinstance(c[0], (int, float)): return [round(c[0], 2), round(c[1], 2)]
            return [okr(x) for x in c]
        m = {'type': m['type'], 'coordinates': okr(m['coordinates'])}
        feats.append({'type': 'Feature', 'id': tid, 'properties': {'n': n}, 'geometry': m})
    with open(OUT + f'mapy/{nazwa}.geojson', 'w', encoding='utf-8') as fh:
        json.dump({'type': 'FeatureCollection', 'features': feats}, fh, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(TU, f'geo-{nazwa}.json'), 'w', encoding='utf-8') as fh:
        json.dump({'srodki': srodki, 'sasiedzi': sas, 'nazwy': {t: n for t, n, _ in teryt}, 'podzial': podz}, fh, ensure_ascii=False)
    print(nazwa, len(feats), 'izolowane:', [t for t in sas if all(v == 'o' for v in sas[t].values())])

os.makedirs(OUT + 'mapy', exist_ok=True)

# 2026
zrodlo = os.path.join(TU, 'countries.geo.json')
if not os.path.exists(zrodlo):
    import urllib.request
    urllib.request.urlretrieve('https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json', zrodlo)
d = json.load(open(zrodlo, encoding='utf-8'))
f26 = []
for f in d['features']:
    fid, n = f['id'], f['properties']['name']
    if fid == 'ATA': continue
    if fid == '-99': fid = 'CYN' if 'Cyprus' in n else 'SOL'
    if fid == 'CS-KM': fid = 'KOS'
    f26.append({'tid': fid, 'nazwa': n, 'geometry': f['geometry']})
przygotuj('2026', f26, 0.02)

# 1936
d = json.load(open(os.path.join(TU, '..', '..', 'mapa-historyczna', 'lata', '1936.geojson'), encoding='utf-8'))
f36 = [{'tid': str(f['properties']['gwcode']), 'nazwa': f['properties']['name'], 'geometry': f['geometry']} for f in d['features']]
przygotuj('1936', f36, 0.05)
