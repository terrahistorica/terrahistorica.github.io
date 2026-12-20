"""Buduje pliki ../scenariusze/<rok>.js z tabel dane<rok>.txt i geo-<rok>.json (najpierw uruchom mapy.py).
Od wersji 2 gry wszystkie państwa startują równo: z tabel bierzemy tylko nazwy, właścicieli terytoriów i „agresję” (charakter komputera).
Uruchomienie:  python scenariusze.py
"""
import json, os, math
TU = os.path.dirname(os.path.abspath(__file__))

# RÓWNY START: True = każde państwo zaczyna z tej samej pozycji (bez sojuszy, wojen i z neutralnymi relacjami).
# False = start jak w rzeczywistości/historii (NATO, wojna Rosji z Ukrainą itd.) – dane niżej zostają w pliku.
ROWNY_START = True

def wczytaj(plik):
    wiersze = []
    for l in open(os.path.join(TU, plik), encoding='utf-8'):
        l = l.strip()
        if not l or l.startswith('#'): continue
        wiersze.append(l.split('|'))
    return wiersze

PALETA = ['#8e6c8a', '#5f8f7a', '#b08d57', '#6a7fb5', '#a8695a', '#7c9a4e', '#c27c9a', '#4f8fa3',
          '#9a7b4f', '#7468a8', '#5c9c6a', '#b7745a', '#8a9a5b', '#6d8fb3', '#a3667d', '#5a8c8c']

def koloruj(narody, sasiedzi_nar, stale):
    kol = dict(stale)
    for n in sorted(narody, key=lambda x: -len(sasiedzi_nar.get(x, ()))):
        if n in kol: continue
        zajete = {kol.get(s) for s in sasiedzi_nar.get(n, ())}
        h = sum(ord(c) * (i + 3) for i, c in enumerate(n))
        for k in range(len(PALETA)):
            c = PALETA[(h + k) % len(PALETA)]
            if c not in zajete: break
        kol[n] = c
    return kol

def zbuduj(rok, wiersze, wlasciciel_fn, nazwy_narodow, stale_kolory, sojusze, wojny, relacje, linki, meta, grywalne, wlasciciele_regionow={}, ciesniny={}):
    geo = json.load(open(os.path.join(TU, f'geo-{rok}.json'), encoding='utf-8'))
    sas = geo['sasiedzi']
    for a, b in linki:
        sas[a][b] = 'o'; sas[b][a] = 'o'
    teryt, narody = {}, {}
    for w in wiersze:
        tid = w[0]
        if tid not in geo['srodki']:
            print('BRAK NA MAPIE', rok, tid); continue
        teryt[tid] = w
    # przetwarzanie zależne od formatu
    T, N = {}, {}
    for tid, w in teryt.items():
        if rok == '2026':
            iso, nazwa, pkb, lud = w[0], w[1], float(w[2]), float(w[3])
            dyw = int(w[4]) if len(w) > 4 and w[4] != '' else max(1, round((lud ** 0.5) * 0.7))
            wl = wlasciciel_fn(w)
            prod = round(max(0.05, pkb / 100), 2)
            T[tid] = {'n': nazwa, 'w': wl, 'p': prod, 'l': lud, 'd': dyw}
            if wl == tid:
                gdppc = pkb * 1000 / max(lud, 0.01)
                tech = float(w[5]) if len(w) > 5 and w[5] else round(min(1.15, max(0.45, 0.35 + 0.3 * math.log10(max(gdppc, 500) / 500))), 2)
                agr = float(w[6]) if len(w) > 6 and w[6] else 0.03
                N[wl] = {'nazwa': nazwy_narodow.get(wl, nazwa), 'tech': tech, 'agresja': agr, 'stolica': tid}
        else:
            gw, nazwa, wl, prod, lud, dyw = w[0], w[1], w[2], float(w[3]), float(w[4]), int(w[5])
            T[tid] = {'n': nazwa, 'w': wl, 'p': prod, 'l': lud, 'd': dyw}
            if wl == tid:
                N[wl] = {'nazwa': nazwy_narodow.get(wl, nazwa), 'tech': float(w[6]), 'agresja': float(w[7]) if len(w) > 7 else 0.03, 'stolica': tid}
    # podział dużych państw na regiony
    for baza, czesci in geo.get('podzial', {}).items():
        if baza not in T: continue
        B = T.pop(baza)
        dyw_suma = 0
        for k, (nid, nazwa, (up, ul, ud)) in enumerate(czesci):
            d = round(B['d'] * ud) if k else 0
            T[nid] = {'n': nazwa, 'w': wlasciciele_regionow.get(nid, B['w']), 'p': round(B['p'] * up, 2), 'l': round(B['l'] * ul, 2), 'd': d}
            dyw_suma += d
        T[baza]['d'] = max(0, B['d'] - dyw_suma)
    brak = [t for t in geo['srodki'] if t not in T]
    if brak: print('BRAK DANYCH', rok, brak)
    # sąsiedztwo narodów do kolorowania
    sn = {}
    for a, nb in sas.items():
        if a not in T: continue
        for b in nb:
            if b not in T: continue
            wa, wb = T[a]['w'], T[b]['w']
            if wa != wb: sn.setdefault(wa, set()).add(wb)
    kol = koloruj(N.keys(), sn, stale_kolory)
    for n in N:
        N[n]['kolor'] = kol[n]
        N[n]['stab'] = 70
    for n, v in meta.items():
        N[n].update(v)
    for t in T:
        T[t]['s'] = geo['srodki'][t]
        T[t]['sas'] = {b: typ for b, typ in sas[t].items() if b in T}
    # walidacja
    for s in sojusze:
        for c in s['czlonkowie']: assert c in N, (rok, 'sojusz', c)
    for a, b in wojny: assert a in N and b in N
    for a, b, v in relacje: assert a in N and b in N, (a, b)
    for g in grywalne: assert g in N, g
    # wersja 2: bez realnych danych – zostają nazwy, właściciele, środki i sąsiedztwa
    T = {t: {'n': v['n'], 'w': v['w'], 's': v['s'], 'sas': v['sas']} for t, v in T.items()}
    N = {n: {'nazwa': v['nazwa'], 'kolor': v['kolor'], 'stolica': v['stolica'], 'agresja': v['agresja']} for n, v in N.items()}
    for c, t in ciesniny.items(): assert t in T, (rok, 'cieśnina', c, t)
    if ROWNY_START:
        sojusze, wojny, relacje = [], [], []
        for n in N: N[n]['agresja'] = 0.1   # komputer każdym państwem gra tak samo: atakuje tylko tych, z którymi ma złe relacje
    scen = {
        'id': rok, 'mapa': f'mapy/{rok}.geojson', 'ciesniny': ciesniny,
        'narody': N, 'terytoria': T, 'sojusze': sojusze, 'wojny': wojny, 'relacje': relacje,
        'grywalne': grywalne,
    }
    return scen

def zapisz(rok, scen, naglowek):
    scen.update(naglowek)
    txt = json.dumps(scen, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(TU, '..', 'scenariusze', f'{rok}.js'), 'w', encoding='utf-8') as fh:
        fh.write(f'// Scenariusz {rok} – plik wygenerowany przez narzędzie (dane przybliżone, do gry).\n')
        fh.write('// Każde terytorium: n = nazwa, w = właściciel, s = środek [szer, dł], sas = sąsiedzi (l = ląd, m = morze, o = ocean). ciesniny = terytorium, którego właściciel kontroluje cieśninę.\n')
        fh.write('window.SCENARIUSZE = window.SCENARIUSZE || {};\n')
        fh.write(f"window.SCENARIUSZE['{rok}'] = {txt};\n")
    print(rok, 'narody', len(scen['narody']), 'terytoria', len(scen['terytoria']), 'kB', len(txt) // 1024)

os.makedirs(os.path.join(TU, '..', 'scenariusze'), exist_ok=True)

# ---------- 2026 ----------
W26 = wczytaj('dane2026.txt')
wl26 = {'ATF': 'FRA', 'GUF': 'FRA', 'NCL': 'FRA', 'GRL': 'DNK', 'PRI': 'USA', 'BMU': 'GBR', 'FLK': 'GBR', 'ESH': 'MAR'}
kolory26 = {'USA': '#3b6fd8', 'CHN': '#d8b23b', 'RUS': '#a83a3a', 'GBR': '#c0505f', 'FRA': '#4a8fe0', 'DEU': '#808088',
            'JPN': '#e07b7b', 'IND': '#e0893b', 'POL': '#d8d8e8', 'UKR': '#4fb0c6', 'TUR': '#b2463a', 'IRN': '#3f9a5c',
            'BRA': '#4caf50', 'KOR': '#7aa0d8', 'PRK': '#7a3045', 'ITA': '#5fae7a', 'ISR': '#8fb8ff', 'SAU': '#2e7d4f',
            'PAK': '#2f6e45', 'AUS': '#b38b4a', 'CAN': '#c76b6b', 'ESP': '#d8a03b', 'MEX': '#7d9c3a', 'EGY': '#c9b07a',
            'TWN': '#5c86b8', 'IDN': '#b05a4a', 'BLR': '#8a5a40'}
nazwy26 = {'USA': 'Stany Zjednoczone', 'GBR': 'Wielka Brytania'}
NATO = ['USA', 'CAN', 'GBR', 'FRA', 'DEU', 'ITA', 'ESP', 'PRT', 'NLD', 'BEL', 'LUX', 'DNK', 'NOR', 'ISL', 'POL', 'CZE', 'SVK',
        'HUN', 'ROU', 'BGR', 'GRC', 'TUR', 'HRV', 'SVN', 'ALB', 'MNE', 'MKD', 'EST', 'LVA', 'LTU', 'FIN', 'SWE']
soj26 = [
    {'nazwa': 'NATO', 'czlonkowie': NATO},
    {'nazwa': 'OUBZ (ODKB)', 'czlonkowie': ['RUS', 'BLR', 'KAZ', 'KGZ', 'TJK']},
    {'nazwa': 'USA–Japonia', 'czlonkowie': ['USA', 'JPN']},
    {'nazwa': 'USA–Korea Płd.', 'czlonkowie': ['USA', 'KOR']},
    {'nazwa': 'USA–Filipiny', 'czlonkowie': ['USA', 'PHL']},
    {'nazwa': 'ANZUS', 'czlonkowie': ['USA', 'AUS', 'NZL']},
    {'nazwa': 'Rosja–Korea Płn.', 'czlonkowie': ['RUS', 'PRK']},
    {'nazwa': 'Chiny–Korea Płn.', 'czlonkowie': ['CHN', 'PRK']},
    {'nazwa': 'Turcja–Cypr Płn.', 'czlonkowie': ['TUR', 'CYN']},
]
woj26 = [['RUS', 'UKR']]
rel26 = [['CHN', 'TWN', -70], ['ISR', 'IRN', -90], ['USA', 'IRN', -70], ['IND', 'PAK', -70], ['IND', 'CHN', -30],
         ['KOR', 'PRK', -80], ['USA', 'PRK', -70], ['JPN', 'PRK', -60], ['ARM', 'AZE', -40], ['SAU', 'IRN', -40],
         ['USA', 'CHN', -30], ['RUS', 'CHN', 40], ['RUS', 'IRN', 40], ['RUS', 'BLR', 90], ['USA', 'ISR', 80], ['USA', 'TWN', 50],
         ['GRC', 'TUR', -20], ['SRB', 'KOS', -60], ['MAR', 'DZA', -40], ['VEN', 'GUY', -50], ['ETH', 'ERI', -40],
         ['SDN', 'SSD', -20], ['UKR', 'BLR', -60], ['CHN', 'PAK', 60], ['ISR', 'PSE', -60], ['ISR', 'LBN', -50]]
for n in NATO:
    if n not in ('USA',):
        rel26.append(['RUS', n, -45])
for n in ['USA', 'GBR', 'DEU', 'FRA', 'POL', 'CAN', 'NLD', 'SWE', 'NOR', 'DNK', 'FIN', 'EST', 'LVA', 'LTU', 'CZE']:
    rel26.append(['UKR', n, 55])
linki26 = [('ISL', 'GBR'), ('ISL', 'NOR'), ('USA', 'GBR'), ('CAN', 'GBR'), ('USA-4', 'JPN'), ('USA-6', 'USA-4'), ('USA-6', 'JPN'),
           ('BRA-2', 'SEN'), ('MDG', 'MOZ'), ('AUS', 'NZL'), ('USA', 'FRA'), ('GBR', 'NOR')]
sc26 = zbuduj('2026', W26, lambda w: wl26.get(w[0], w[0]), nazwy26, kolory26, soj26, woj26, rel26, linki26,
              {'UKR': {'stab': 55}, 'RUS': {'stab': 60}, 'PRK': {'stab': 80}, 'SYR': {'stab': 35}, 'SDN': {'stab': 25}, 'YEM': {'stab': 30},
               'AFG': {'stab': 45}, 'HTI': {'stab': 20}, 'SOM': {'stab': 30}, 'MMR': {'stab': 30}, 'LBY': {'stab': 35}},
              # państwa, którymi może grać człowiek (reszta świata zawsze należy do komputera)
              ['USA', 'CHN', 'RUS', 'UKR', 'ISR', 'IRN', 'PAK', 'IND', 'GBR', 'FRA', 'DEU', 'POL', 'ITA', 'JPN', 'TUR', 'BRA', 'KOR', 'IDN', 'SAU', 'EGY', 'AUS', 'ARG',
               'ZAF', 'CAN', 'MEX', 'ESP', 'CHE', 'ARE', 'AUT', 'VNM'],
              ciesniny={'ormuz': 'IRN', 'malakka': 'IDN', 'suez': 'EGY', 'bosfor': 'TUR', 'panama': 'PAN', 'bab': 'YEM'})
zapisz('2026', sc26, {'nazwa': 'Współczesność 2026', 'rok': 2026, 'kwartal': 1,
       'opis': ('Mapa świata z 2026 roku. Wszystkie państwa startują z tej samej pozycji: równe statystyki, żadnych sojuszy ani wojen, neutralne relacje.' if ROWNY_START else 'Świat w 2026 roku: rywalizacja USA i Chin, wojna Rosji z Ukrainą, NATO i sojusze na Pacyfiku. Granice, sojusze i wojny jak w rzeczywistości – ale wszystkie państwa startują z równymi statystykami.')})

# ---------- 1936 ----------
W36 = wczytaj('dane1936.txt')
seen = set(); W36 = [w for w in W36 if not (w[0] in seen or seen.add(w[0]))]
stale36 = {'255': '#77777f', '200': '#c0505f', '220': '#4a8fe0', '365': '#a83a3a', '2': '#3b6fd8', '325': '#5fae7a', '740': '#e0c07b',
           '290': '#d8d8e8', '710': '#d8b23b', '315': '#7aa0d8', '230': '#d8a03b', '640': '#b2463a', '360': '#c9b07a', '345': '#6a7fb5',
           '310': '#9a7b4f', '211': '#b38b4a', '210': '#e0893b', '235': '#3f9a5c', '530': '#7c9a4e', '560': '#a3667d'}
nazwy36 = {'2': 'Stany Zjednoczone', '200': 'Imperium Brytyjskie', '365': 'ZSRR', '255': 'Niemcy (III Rzesza)', '220': 'Francja',
           '325': 'Włochy', '740': 'Cesarstwo Japonii', '710': 'Chiny', '290': 'Polska', '560': 'Związek Południowej Afryki'}
soj36 = [
    {'nazwa': 'Sojusz polsko-francuski', 'czlonkowie': ['290', '220']},
    {'nazwa': 'Sojusz polsko-rumuński', 'czlonkowie': ['290', '360']},
    {'nazwa': 'Mała Ententa', 'czlonkowie': ['315', '360', '345']},
    {'nazwa': 'Francja–Czechosłowacja', 'czlonkowie': ['220', '315']},
    {'nazwa': 'Pakt francusko-radziecki', 'czlonkowie': ['220', '365']},
    {'nazwa': 'ZSRR–Czechosłowacja', 'czlonkowie': ['365', '315']},
    {'nazwa': 'ZSRR–Mongolia', 'czlonkowie': ['365', '712']},
    {'nazwa': 'Wspólnota Brytyjska', 'czlonkowie': ['200', '20', '900', '920', '560']},
    {'nazwa': 'Ententa Bałkańska', 'czlonkowie': ['350', '640', '360', '345']},
    {'nazwa': 'Sojusz angielsko-portugalski', 'czlonkowie': ['200', '235']},
    {'nazwa': 'Wielka Brytania–Irak', 'czlonkowie': ['200', '645']},
    {'nazwa': 'Wielka Brytania–Egipt', 'czlonkowie': ['200', '651']},
]
woj36 = [['325', '530']]
rel36 = [['255', '220', -40], ['255', '365', -60], ['255', '290', 10], ['255', '315', -40], ['255', '305', 20], ['255', '325', 30],
         ['325', '305', 30], ['325', '310', 40], ['310', '315', -40], ['310', '360', -40], ['740', '710', -60], ['740', '365', -40],
         ['200', '220', 50], ['2', '200', 40], ['365', '290', -30], ['290', '368', -40], ['290', '315', -20], ['200', '325', -30],
         ['220', '325', -20], ['255', '310', 30], ['355', '360', -20]]
linki36 = [('395', '200'), ('395', '385'), ('2', '200'), ('20', '200'), ('4', '2-4'), ('4', '740'), ('4', '840'), ('585', '580'),
           ('590', '580'), ('920', '900'), ('140-2', '433'), ('580', '541'), ('2', '220'), ('200', '385')]
sc36 = zbuduj('1936', W36, lambda w: w[2], nazwy36, stale36, soj36, woj36, rel36, linki36,
              {'530': {'stab': 45}, '230': {'stab': 30}, '710': {'stab': 35}, '255': {'stab': 85}, '365': {'stab': 75}},
              # ta sama lista co w 2026, ale tylko państwa istniejące w 1936 (bez Ukrainy, Izraela, Pakistanu, Indii, Korei Płd. i Indonezji)
              ['2', '710', '365', '630', '200', '220', '255', '290', '325', '740', '640', '140', '670', '651', '900', '160', '560', '20', '70', '230', '225', '305'], {'710-3': '740'},
              ciesniny={'ormuz': '630', 'malakka': '827', 'suez': '651', 'bosfor': '640', 'panama': '95', 'bab': '681'})
zapisz('1936', sc36, {'nazwa': 'Przed burzą 1936', 'rok': 1936, 'kwartal': 1,
       'opis': ('Mapa świata ze stycznia 1936 roku, z imperiami kolonialnymi. Wszystkie państwa startują z tej samej pozycji: równe statystyki, żadnych sojuszy ani wojen, neutralne relacje.' if ROWNY_START else 'Styczeń 1936: III Rzesza zbroi się, Włochy walczą z Etiopią, imperia kolonialne Wielkiej Brytanii i Francji obejmują pół świata. Granice, sojusze i wojny jak w historii – ale wszystkie państwa startują z równymi statystykami.')})
