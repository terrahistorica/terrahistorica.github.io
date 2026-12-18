# Podział dużych państw na regiony.  Prostokąty: [min dł., min szer., max dł., max szer.]
# Kolejność ma znaczenie: każdy region bierze to, co zostało po poprzednich.
# Ostatni region bez prostokąta (None) = reszta.  Pierwszy region zachowuje pierwotny kod terytorium (stolica).
# udzial: (produkcja, ludność, dywizje)
ROSJA26 = [
    ('Rosja Zachodnia (Moskwa)', [[19, 50, 45, 61.2]], (0.50, 0.45, 0.40)),
    ('Południe Rosji i Kaukaz', [[36, 41, 50, 50]], (0.12, 0.15, 0.35)),
    ('Północ Rosji (Archangielsk)', [[26, 61.2, 66, 82]], (0.04, 0.03, 0.04)),
    ('Powołże i Ural', [[45, 50, 66, 61.2]], (0.18, 0.20, 0.08)),
    ('Syberia', [[60, 40, 107, 82]], (0.11, 0.12, 0.06)),
    ('Daleki Wschód Rosji', None, (0.05, 0.05, 0.07)),
]
ZSRR36 = [
    ('Rosja Centralna (Moskwa)', [[26, 52, 46, 61]], (0.38, 0.30, 0.30)),
    ('Ukraina i Białoruś', [[22, 44, 41, 56]], (0.25, 0.30, 0.30)),
    ('Kaukaz', [[36, 38, 51, 46]], (0.07, 0.07, 0.07)),
    ('Północ (Leningrad, Archangielsk)', [[26, 61, 66, 82]], (0.08, 0.05, 0.08)),
    ('Powołże i Ural', [[41, 46, 66, 61]], (0.10, 0.12, 0.08)),
    ('Azja Środkowa', [[46, 34, 88, 46]], (0.05, 0.10, 0.05)),
    ('Syberia', [[60, 40, 110, 82]], (0.05, 0.05, 0.05)),
    ('Daleki Wschód (ZSRR)', None, (0.02, 0.01, 0.07)),
]
CHINY26 = [
    ('Chiny Wschodnie (Pekin, Szanghaj)', [[110, 28, 123, 42]], (0.45, 0.42, 0.40)),
    ('Chiny Południowe (Kanton)', [[104, 17, 122, 28]], (0.27, 0.25, 0.25)),
    ('Mandżuria', [[118, 40, 136, 54]], (0.08, 0.09, 0.12)),
    ('Chiny Środkowe (Syczuan)', [[97, 20, 110, 36]], (0.15, 0.20, 0.13)),
    ('Chiny Zachodnie (Sinciang, Tybet)', None, (0.05, 0.04, 0.10)),
]
USA = [
    ('USA – Wschodnie Wybrzeże', [[-85, 24, -66, 48]], (0.40, 0.38, 0.30)),
    ('USA – Środkowy Zachód', [[-104, 37, -85, 50]], (0.18, 0.20, 0.20)),
    ('USA – Południe (Teksas)', [[-107, 24, -85, 37]], (0.22, 0.22, 0.25)),
    ('USA – Zachodnie Wybrzeże', [[-125, 30, -104, 50]], (0.19, 0.19, 0.20)),
    ('Alaska', [[-180, 50, -129, 73], [170, 50, 180, 73]], (0.005, 0.006, 0.03)),
    ('Hawaje', [[-161, 18, -154, 23]], (0.005, 0.004, 0.02)),
]
USA36 = USA[:4]
KANADA = [
    ('Kanada Wschodnia (Ontario, Quebec)', [[-95, 41, -52, 62]], (0.62, 0.62, 0.6)),
    ('Kanada Zachodnia', [[-141, 48, -95, 60]], (0.37, 0.37, 0.4)),
    ('Północ Kanady', None, (0.01, 0.01, 0.0)),
]
BRAZYLIA = [
    ('Brazylia Południowo-Wschodnia', [[-58, -34, -39, -14]], (0.70, 0.60, 0.6)),
    ('Brazylia Północno-Wschodnia', [[-48, -14, -34, 0]], (0.15, 0.27, 0.2)),
    ('Amazonia', None, (0.15, 0.13, 0.2)),
]
INDIE26 = [
    ('Indie Północne (Delhi)', [[68, 23, 98, 37]], (0.55, 0.52, 0.55)),
    ('Indie Południowe', None, (0.45, 0.48, 0.45)),
]
INDIE36 = [
    ('Indie Środkowe i Południowe', [[68, 6, 84, 23]], (0.45, 0.45, 0.35)),
    ('Indie Północno-Zachodnie (Pendżab)', [[60, 23, 80, 38]], (0.30, 0.30, 0.45)),
    ('Bengal i Birma', None, (0.25, 0.25, 0.2)),
]
AUSTRALIA = [
    ('Australia Wschodnia', [[138, -45, 155, -9]], (0.82, 0.82, 0.8)),
    ('Australia Zachodnia', None, (0.18, 0.18, 0.2)),
]
CHINY36 = [
    ('Chiny Wschodnie (Nankin, Szanghaj)', [[110, 26, 123, 40]], (0.40, 0.40, 0.40)),
    ('Chiny Południowe (Kanton)', [[104, 17, 122, 26]], (0.20, 0.22, 0.25)),
    ('Mandżukuo', [[115, 40, 136, 54]], (0.20, 0.08, 0.10)),
    ('Chiny Środkowe (Syczuan)', [[97, 20, 110, 36]], (0.15, 0.25, 0.20)),
    ('Chiny Zachodnie (Sinciang)', None, (0.05, 0.05, 0.05)),
]
PODZIAL = {
    '2026': {'RUS': ROSJA26, 'CHN': CHINY26, 'USA': USA, 'CAN': KANADA, 'BRA': BRAZYLIA, 'IND': INDIE26, 'AUS': AUSTRALIA},
    '1936': {'365': ZSRR36, '710': CHINY36, '2': USA36, '20': KANADA, '140': BRAZYLIA, '750': INDIE36, '900': AUSTRALIA},
}
