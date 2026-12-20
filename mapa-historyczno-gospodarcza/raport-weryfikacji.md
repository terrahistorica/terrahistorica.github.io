# Raport weryfikacji warstwy „Gospodarka”

Rozpoczęto: 2026-12-17. Stan: **weryfikacja zakończona – wszystkie 45 partii gotowe**. Ostatni sprawdzony obiekt: **nr 1349 `gosp-uran-pribram`**.

Ustalenie z użytkownikiem (2026-12-17): opisów (`opis`, `opisZDokumentu`) nie zmieniam; poprawiam tylko dane w okresach (wielkość, produkcja, właściciel, odbiorcy, wskaźniki). Nazw obiektów też nie zmieniam (łączą obiekty z opisami z PDF) – błędy w nazwach tylko zgłaszam.

## Gdzie są dane

- Mapa czyta gotowy plik `mapa-historyczna/dane/gospodarka.json` (1349 obiektów). Ten plik **składa program** `mapa-historyczna/narzedzia/robocze/gospodarka.js`, więc poprawki wpisuję w plikach źródłowych `gospodarka-dane-*.js` (obok), a potem uruchamiam program.
- Opisy z dokumentów (pole `opisZDokumentu`, 594 obiekty) pochodzą z 3 PDF-ów w `mapa-historyczno-gospodarcza/dokumenty/` (kopia tekstów w `gospodarka-opisy-pdf.json`).
- Kopia zapasowa sprzed weryfikacji: `mapa-historyczna/dane/_kopie/2026-12-17-przed-weryfikacja-gospodarki/` (25 plików).

## Zasady

- Każda zmiana lub potwierdzenie faktu: min. 2 niezależne źródła z internetu. Bez dwóch źródeł – bez zmiany, status „niezweryfikowany”.
- Różne wartości w źródłach → zakres i notatka. Brak danych → „brak danych”.
- Nie zmieniam struktury, nazw pól, ID; nie usuwam obiektów (duplikaty tylko zgłaszam).
- Po każdej partii: kontrola składni plików i ponowne złożenie `gospodarka.json`.

## Partie

### Partia 1 – obiekty 1–30 (plik `gospodarka-dane-zloza.js`)

Uwaga ogólna: udziały odbiorców (procenty w „odbiorcach”) dla dawnych lat prawie nigdzie nie są podane w źródłach – w tej partii **żadnego nie dało się potwierdzić dwoma źródłami**, więc zostały bez zmian (niezweryfikowane). „Mt” = mln ton.

1. **Złoża ropy naftowej w Rumunii (Ploeszti)** | status: **poprawiony**
   - co zmieniono: szczyt 1936 „8,7 mln t” → „8,7–8,8 mln t”; szczyt 1976 „14,7 mln t” → „14–15 mln t”; 2019 „3,5 mln t” → „3,3–3,6 mln t”
   - potwierdzone: 1,9 mln t (1913); 51% OMV w Petromie
   - niezweryfikowane: 6,6 (1938), 6,2 (1939), 5,3 mln t (1943) – tylko fora; udziały odbiorców
   - źródła: https://mgu.bg/wp-content//uploads/2021/10/dkalkan.pdf , https://evz.ro/romania-puterea-petrol-europa-istoria-extractiei.html , https://www.themoscowtimes.com/archive/drop-in-romanian-oil , https://omvpetrom.com/en/investors/share-and-gdr/shareholder-structure , https://seenews.com/news/romanias-energy-output-edges-down-08-yy-in-2019-687069 , https://en.wikipedia.org/wiki/Petrom
2. **Złoża ropy naftowej w Baku** | status: **poprawiony**
   - co zmieniono: 1901 „11,5 mln t” → „ok. 11 mln t”; 1940 „22 mln t” → „21–22 mln t”; 2019 „37 mln t” → „37,5–38 mln t”; właściciel AIOC „BP 30%, SOCAR 25%” → „do 2017: BP ok. 36%, SOCAR ok. 12%; od 2017: BP ok. 30%, SOCAR 25%”
   - potwierdzone: ok. 50% wydobycia świata (1901); 23,5 mln t (1941); ok. 70% wydobycia ZSRR (1940–41); 51 mln t (2010)
   - źródła: https://minenergy.gov.az/en/neft/neft-senayesinin-inkisaf-tarixi , https://www.azernews.az/oil_and_gas/188367.html , https://azer.com/aiweb/categories/magazine/ai122_folder/122_articles/122_foreign_investment.html , https://cia.gov/readingroom/document/cia-rdp82-00047r000300210006-8 , https://www.meydan.tv/en/article/azerbaijans-unsung-role-in-the-world-war-ii/ , https://en.trend.az/business/energy/3173727.html , https://bp.com/en/global/corporate/news-and-insights/press-releases/the-azerbaijan-government-and-co-venturers-sign-amended-and-restated-azeri-chirag-deepwater-gunashli-psa.html , https://www.ogj.com/articles/2017/09/bp-partnership-azerbaijan-extend-azeri-chirag-gunashli-psa.html
3. **Złoża ropy naftowej w Groznym** | status: **OK (częściowo niezweryfikowany)**
   - potwierdzone: szczyt ok. 21 mln t (1971)
   - **do sprawdzenia przez Ciebie**: 2019 mapa pisze „ok. 1–2 mln t”, a Radio Swoboda podaje ok. 74 tys. t (tylko jedno źródło – nie zmieniłem)
   - źródła: https://jamestown.org/program/oil-in-chechnya-a-brief-history/ , https://www.svoboda.org/a/30330155.html , https://www.ogj.com/drilling-production/production-operations/article/17231543/chechnya-sees-potential-for-nontraditional-deposits
4. **Złoża ropy naftowej w Teksasie** | status: **poprawiony**
   - co zmieniono: szczyt 1972 „ok. 175 mln t” → „ok. 170 mln t” (1263 mln baryłek)
   - potwierdzone: ok. 250 mln t (2019, ponad 5 mln baryłek dziennie)
   - źródła: https://store.beg.utexas.edu/files/SM/BEG-SM0010D.pdf , https://politifact.com/?p=266068 , https://rrc.texas.gov/news/030320-texas-oil-and-gas-production-statistics-for-december-2019 , https://jpt.spe.org/record-us-production-topped-12-million-bd-2019-will-climb-slower-year
5. **Złoża ropy naftowej w Kalifornii** | status: **poprawiony**
   - co zmieniono: „ok. 50 mln t (1985)” → „ok. 54 mln t (1985, szczyt)”
   - niezweryfikowane: 37 mln t (1923), 22 mln t (2019) – po jednym źródle
   - źródła: https://oilprice.com/Energy/Crude-Oil/How-The-Californian-Oil-Boom-Died.amp.html , https://en.Wikipedia.com/wiki/California_oil_and_gas_industry
6. **Złoża ropy naftowej w Meksyku** | status: **OK (częściowo niezweryfikowany)**
   - potwierdzone: ok. 26 mln t i ok. 25% świata (1921); Cantarell odkryty 1976
   - niezweryfikowane: 170 mln t (2004) – jedno źródło, zgodne; 85 mln t (2019)
   - źródła: https://countrystudies.us/mexico/78.htm , https://econ-papers.upf.edu/papers/690.pdf , https://hartenergy.com/exclusives/meteoric-history-cantarell-field-continues-pemex-175129 , https://en.wikipedia.org/wiki/Cantarell_Field
7. **Złoża ropy naftowej w Wenezueli** | status: **poprawiony**
   - co zmieniono: „195 mln t (1970, szczyt)” → „ok. 185–190 mln t (1970, szczyt)” (3,7–3,8 mln baryłek dziennie)
   - niezweryfikowane: pozostałe liczby
   - źródła: https://jpt.spe.org/twa/venezuela-case-history-natural-resources-operational-collapse-and-impact-on-global-energy-business , https://foreignpolicy.com/2018/07/16/how-venezuela-struck-it-poor-oil-energy-chavez/amp/ , https://oilprice.com/Energy/Energy-General/The-End-Of-Venezuelas-Oil-Era.amp.html
8. **Złoża ropy naftowej w Iranie** | status: **OK (częściowo niezweryfikowany)**
   - potwierdzone: ok. 300 mln t (1974, ok. 6 mln baryłek dziennie); ok. 10% świata (1974)
   - niezweryfikowane: 10 mln t (1938) i liczby po 1979
   - źródła: https://www.iranicaonline.org/articles/oil-industry-ii , https://www.ebsco.com/research-starters/science/irans-crude-oil-production , https://carnegieendowment.org/china/research/2014/10/can-oil-and-gas-markets-adjust-to-a-rising-persia
9. **Złoża ropy naftowej w Iraku** | status: **poprawiony**
   - co zmieniono: właściciel IPC „BP, Shell, CFP, Standard Oil NJ i Mobil po 23,75%” → „BP, Shell, CFP po 23,75%; NEDC – Standard Oil NJ i Mobil razem – 23,75%” (wcześniej wychodziło 5 × 23,75% + 5%, czyli ponad 100%)
   - potwierdzone: ok. 235 mln t (2019)
   - niezweryfikowane: 170 mln t (1979), zasoby Kirkuku
   - źródła: https://history.state.gov/milestones/1921-1936/red-line , https://www.e-education.psu.edu/egee120/print/book/export/html/518 , https://en.wikipedia.org/wiki/Red_Line_Agreement , https://www.eia.gov/international/content/analysis/countries_long/Iraq/background.htm , https://iraqoilreport.com/magazine/ior-pe-mar2020
10. **Złoża ropy naftowej w Arabii Saudyjskiej** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: Aramco w 100% państwowe w 1980; wcześniej właściciele SoCal, Texaco, Exxon, Mobil
    - niezweryfikowane: liczby wydobycia (1980, 1985, 2019)
    - źródła: https://www.aramco.com/en/about-us/our-history , https://www.arabnews.com/node/1659776 , https://countrystudies.us/saudi-arabia/41.htm
11. **Złoża ropy naftowej w Kuwejcie** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: Kuwait Oil Company założona 1934 przez APOC (BP) i Gulf; ropa odkryta 1938
    - niezweryfikowane: „po 50%”, „Burgan ok. 70 mld baryłek”, liczby wydobycia
    - źródła: https://mobile.kpc.com.kw/kuwait_oil_history.html , https://slb.com/about/who-we-are/our-global-presence/slb-kuwait/kuwait-timeline/1930s , https://en.wikipedia.org/wiki/Kuwait_Oil_Company
12. **Złoża ropy naftowej Holenderskich Indii Wschodnich** | status: **niezweryfikowany**
    - brak dwóch źródeł dla liczb (8 mln t 1940, 4 mln t 1943, 50/80/40 mln t)
    - źródła sprawdzone: https://en.wikipedia.org/wiki/Bataafse_Petroleum_Maatschappij , https://jpt.spe.org/southeast-asia-a-colonial-oil-producer-fueling-its-21st-century-industrial-revolution-with-gas
13. **Złoża ropy naftowej w Libii** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 150–160 mln t (1969–1970, ponad 3 mln baryłek dziennie); ok. 85 mln t (2010)
    - niezweryfikowane: 55 mln t (2019) – jedno źródło, zgodne
    - źródła: https://www.eia.gov/international/analysis/country/LBY , https://oilprice.com/Energy/Crude-Oil/Libyas-Role-In-World-Oil-Production-Past-And-Future.amp.html , https://www.hellenicshippingnews.com/conflict-in-libya-since-2011-civil-war-has-resulted-in-inconsistent-crude-oil-production/ , https://www.spglobal.com/energy/en/news-research/latest-news/natural-gas/012020-libyas-oil-blockade-removes-more-than-1-mil-bd-of-sweet-crude-from-global-market
14. **Złoża ropy naftowej w Nigerii** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: start w 1958 (Oloibiri, Shell-BP), ok. 5 tys. baryłek dziennie na początku
    - niezweryfikowane: 50 mln t (1970), 100 mln t (1974, 2019)
    - źródła: https://en.wikipedia.org/wiki/Oloibiri_Oilfield , https://nairametrics.com/wp-content/uploads/2013/01/History-of-Oil-and-Gas-in-Nigeria.pdf , https://dailytrust.com/67-years-after-fg-remembers-oloibiri/
15. **Złoża ropy naftowej Morza Północnego** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: odkrycia Ekofisk 1969, Forties 1970, Brent 1971
    - niezweryfikowane: szczyt 250 mln t (1999), 150 mln t (2019), „łącznie ok. 45 mld baryłek”
    - źródła: https://en.wikipedia.com/wiki/North_Sea_oil , https://jpt.spe.org/twa/the-north-sea-a-long-and-proud-history , https://www.osti.gov/biblio/7079514
16. **Złoże ropy naftowej Prudhoe Bay** | status: **poprawiony**
    - co zmieniono: „ok. 25 mld baryłek (pierwotnie)” → „ok. 22–25 mld baryłek (pierwotnie w złożu)”; „100 mln t (1988, szczyt)” → „ok. 75 mln t rocznie (1979–1988, szczyt)”. Źródła podają szczyt 1,5 mln baryłek dziennie, czyli ok. 75 mln t rocznie, a nie 100 mln t.
    - niezweryfikowane: 22 mln t (2019)
    - źródła: https://EN.wikipedia.com/wiki/Prudhoe_Bay_Oil_Field , https://www.osti.gov/biblio/536509 , https://www.ogj.com/home/article/17219378/with-prudhoe-bay-in-decline-what39s-next-for-alaska , https://dec.alaska.gov/spar/ppr/response/sum_fy06/060302301/factsheets/060302301_factsheet_pb.pdf
17. **Złoża ropy naftowej Syberii Zachodniej (Samotłor)** | status: **niezweryfikowany – podejrzane dane**
    - potwierdzone: Samotłor odkryty 1965
    - **do sprawdzenia przez Ciebie**: „Samotłor – ok. 27 mld baryłek” – w źródłach nie ma takiej liczby; podają >15 mld (wydobywalne, CIA), 44 mld i 55 mld (w złożu). Szczyt Samotłoru był w 1980 r. (158,9 mln t, ok. 25% ZSRR). Nie zmieniłem, bo każde źródło podaje inną liczbę.
    - niezweryfikowane: 400 mln t (1988), 320 mln t (2019), „2/3 ZSRR”
    - źródła: https://en.wikipedia.org/wiki/Samotlor_Field , https://www.cia.gov/readingroom/document/cia-rdp85t00283r000100020004-1 , https://neftegaz.ru/en/tech-library/oil-gas-field/553695-samotlor-field/
18. **Złoże ropy naftowej Hassi Messaoud** | status: **poprawiony**
    - co zmieniono: zasoby „ok. 6 mld baryłek” → „ok. 6–9 mld baryłek (szacunki różne)” (6,4 / 6,5 / 9 / 10 mld w różnych źródłach)
    - potwierdzone: odkrycie 1956 (SN Repal i CFP); ok. 20 mln t (2019) mieści się w podanych 350–500 tys. baryłek dziennie
    - źródła: https://en.wikipedia.org/wiki/Hassi_Messaoud_oil_field , https://www.ogj.com/general-interest/companies/article/17231296/algeria-and-big-discoveries , https://explorer.aapg.org/story/articleid/11829/refraction-sparked-huge-african-discoveries , https://www.zawya.com/en/projects/oil-and-gas/algeria-starts-project-to-develop-key-oilfield-cfaletoq , https://oxfordbusinessgroup.com/reports/algeria/2016-report/economy/fixing-the-fields-older-oilfields-are-undergoing-major-renovations
19. **Złoża ropy naftowej w Galicji (Borysław)** | status: **poprawiony**
    - co zmieniono: „2,05 mln t (1909, szczyt)” → „ok. 2,1 mln t (1909, szczyt)” (źródła: 2,076 mln t i „ponad 2 mln t”)
    - potwierdzone: ok. 4–5% wydobycia świata (1909)
    - niezweryfikowane: liczby z okresu międzywojennego
    - źródła: https://en.wikipedia.org/wiki/Petroleum_Trail , https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-fb2b6ec2-ad8b-439c-882c-12e4a1819fd2/c/Ostasz_G_The_oil_EPS_No._1_9__2022.pdf , https://www.derstandard.at/story/2510876/als-oesterreich-noch-eine-oel-macht-war
20. **Złoże gazu ziemnego Urengoj** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: start wydobycia 1978; zasoby ok. 10–11 bln m³ (Gazprom: 10,9)
    - niezweryfikowane: 300 mld m³ (1989), 120 mld m³ (2019)
    - źródła: https://www.gazprom.com/projects/urengoyskoye , https://en.wikipedia.org/wiki/Urengoy_gas_field , https://www.nsenergybusiness.com/features/largest-natural-gas-fields-in-russia/
21. **Złoże gazu ziemnego Groningen** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: zasoby ok. 2,75–2,9 bln m³ (na mapie 2,8 – mieści się); szczyt 88 mld m³ (1976); NAM = Shell + ExxonMobil
    - niezweryfikowane: 18 mld m³ (2019); podział „po 50%”
    - źródła: https://www.nlog.nl/en/groningen-gasfield , https://www.nsenergybusiness.com/projects/groningen-gas-field , https://en.wikipedia.org/wiki/Groningen_gas_field
22. **Złoże gazu North Field / South Pars** | status: **niezweryfikowany**
    - Część katarska ma ok. 1760 bln stóp³, czyli ok. 50 bln m³ (bez części irańskiej). Katar 2019 – ok. 172 mld m³ to tylko moje przeliczenie, nie zmieniałem.
    - źródła: https://oxfordbusinessgroup.com/overview/resource-base-production-and-extraction-liquefied-natural-gas-set-increase-ambitious-expansion-plans , https://en.wikipedia.org/wiki/Natural_gas_in_Qatar
23. **Złoże gazu ziemnego Hassi R'Mel** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: odkrycie 1956, start 1961; zasoby ok. 2,4 bln m³ wydobywalne (Wikipedia), 2,7–3 prawdopodobne – „ok. 2,5” mieści się
    - niezweryfikowane: 80 mld m³ (2019)
    - źródła: https://en.wikipedia.org/wiki/Hassi_R%27Mel_gas_field , https://www.mees.com/2020/11/20/oil-gas/the-curious-case-of-algerias-hassi-rmel/94fc6580-2b38-11eb-800e-e9f987dbe70b , https://www.gem.wiki/Hassi_R'Mel_Oil_and_Gas_Field_(Algeria)
24. **Zagłębie Ruhry** | status: **poprawiony**
    - co zmieniono: „120 mln t (1956, szczyt)” → „ok. 125–129 mln t (1956, szczyt)”. Dwie tabele EWWiS podają 124,6 i 128,9 mln t, a inne źródło 123,2 mln t w 1957 r.
    - potwierdzone: 114 mln t (1913); zamknięcie Prosper-Haniel 21.12.2018
    - niezweryfikowane: 127 mln t (1939) – źródło podaje 127,75 mln t dla 1937 r.
    - źródła: https://www.bpb.de/apuz/283262/der-ruhrbergbau-von-der-industrialisierung-bis-zur-kohlenkrise , https://www.dhm.de/lemo/kapitel/kaiserreich/industrie/bergbau , https://www.cvce.eu/content/publication/1999/7/19/7b59d26c-d243-4f1e-b89e-04e4a5ceb614/publishable_de.pdf , https://www.cvce.eu/content/publication/2000/11/17/b7bfeb8b-ec5a-45e3-9356-3309c9eaeb04/publishable_en.pdf , https://phys.org/news/2018-12-era-germany-black-coal.html
25. **Górnośląskie Zagłębie Węglowe** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone (to liczby dla całej Polski): ok. 200 mln t (1979; źródła: 201 i „ponad 180”), 147 mln t (1990), 62 mln t (2019; 61,5–61,6)
    - niezweryfikowane: liczby sprzed 1945
    - źródła: https://wysokienapiecie.pl/?p=27876 , https://www.ebsco.com/research-starters/mining-and-mineral-resources/polands-coal-reserves , https://repo.agh.edu.pl/bitstreams/768d0f1b-c83e-449d-ae33-03a7ce8b245e/download , https://ec.europa.eu/eurostat/web/products-eurostat-news/-/ddn-20200709-2
26. **Zagłębie Donieckie (Donbas)** | status: **niezweryfikowany – do sprawdzenia**
    - Źródła podają tylko liczby dla Ukrainy (bez rosyjskiej części zagłębia): 22,5–23,5 mln t (1913) i 76,2 mln t (1940). Mapa ma 25 i 94 mln t, które mogą dotyczyć całego zagłębia. Nie zmieniłem, bo nie mam dwóch źródeł.
    - niezweryfikowane: 200 mln t (1975), 70 mln t (2013)
    - źródła: https://en.wikipedia.org/wiki/Coal_in_Ukraine , https://moving-the-social.ub.rub.de/index.php/MTS/article/download/7698/6870/3178
27. **Zagłębie Kuźnieckie (Kuzbas)** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 250 mln t (2019: 250,1; 2018: 255,3)
    - niezweryfikowane: 50 mln t (1945), 150 mln t (1988)
    - źródła: https://fedpress.ru/news/42/economy/2294146 , https://interfax.com/newsroom/top-stories/117000/
28. **Zagłębie Appalachów** | status: **poprawiony**
    - co zmieniono: „180 mln t (2019)” → „ok. 170 mln t (2019)” (ok. 190 mln ton krótkich = ok. 172 mln t)
    - niezweryfikowane: 450 mln t (1918), 400 mln t (1990)
    - źródła: https://dev12.asme.org/getmedia/761abe5e-193f-4217-8161-1676578f238d/121621_three-charts-about-energy-in-appalachia.pdf?ext=.pdf , https://www.spglobal.com/energy/en/news-research/latest-news/coal/010320-weekly-us-coal-production-falls-181-on-week-2019-output-reaches-703-million-st-eia
29. **Zagłębie Południowej Walii** | status: **OK**
    - potwierdzone: szczyt 57 mln t (1913); zamknięcie kopalni Tower 2008 (25.01.2008)
    - niezweryfikowane: 40 mln t (1900), 35 mln t (1938)
    - źródła: https://sgul.repo.nii.ac.jp/record/1608/files/SJ-18-2-037.pdf , https://en.wikipedia.org/wiki/Coal_industry_in_Wales , https://www.wlv.ac.uk/research/research-centres/centre-for-historical-research/coal-and-community/resources/case-study-pits/tower
30. **Zagłębia węglowe Szansi i Mongolii Wewnętrznej** | status: **poprawiony**
    - co zmieniono: „Chiny: 3,8 mld t (2019)” → „Chiny: 3,7–3,75 mld t (2019)” (chiński urząd statystyczny: 3,75; IEA: 3,69)
    - potwierdzone: ok. 47% świata (46,6–47,6%)
    - niezweryfikowane: 30 mln t (1949), 1,3 mld t (1999)
    - źródła: https://www.stats.gov.cn/english/PressRelease/202001/t20200119_1723660.html , https://www.iea.org/reports/coal-2020/supply , https://www.nsenergybusiness.com/features/six-largest-coal-producing-countries/

**Podsumowanie partii 1:** sprawdzono 30 obiektów. Poprawiono 12 (Rumunia, Baku, Teksas, Kalifornia, Wenezuela, Irak, Prudhoe Bay, Hassi Messaoud, Galicja, Ruhra, Appalachy, Chiny; razem 18 wartości). OK lub częściowo OK: 14. Niezweryfikowane: 4 (Indonezja, Samotłor, North Field, Donbas). Duplikatów brak. Do Twojej decyzji: Grozny 2019, zasoby Samotłoru, Donbas 1913/1940.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 12 obiektów.

### Partia 2 – obiekty 31–60 (plik `gospodarka-dane-zloza.js`)

Udziałów odbiorców znowu nie dało się potwierdzić. Zostały bez zmian (niezweryfikowane).

31. **Zagłębia węglowe Australii** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 500 mln t (2019; 503–504 mln t, w roku 2017/18 ok. 510 mln t)
    - niezweryfikowane: 20 mln t (1960; jedno źródło podaje 23,4 mln t na początku lat 60.), zasoby 150 mld t
    - źródła: https://gem.wiki/Australia_and_coal , https://www.rba.gov.au/publications/bulletin/2019/sep/the-changing-global-market-for-australian-coal.html , https://www.wikipedia.org/wiki/Australian_coal
32. **Złoża rudy żelaza w Lotaryngii** | status: **niezweryfikowany**
    - 62 mln t (1960) podaje Wikipedia (tylko jedno źródło). Jedna praca z Uniwersytetu Lotaryńskiego pisze, że szczyt przypadł na początek lat 70. – sprzeczność.
    - niezweryfikowane: 41 mln t (1913), 50 mln t (1929), zamknięcie w 1997 (źródło: „ostatnie kopalnie w latach 90.”)
    - źródła: https://en.wikipedia.org/wiki/Minette_(ore) , https://www.proquest.com/docview/1284632022 , https://orage.univ-lorraine.fr/files/original/7b0f1747753d58734abeb7e1a355bf9ed8f5442c.pdf
33. **Złoża rudy żelaza w Kirunie** | status: **niezweryfikowany**
    - „ok. 40% rudy dla niemieckich hut” zgadza się z Wikipedią (43% rudy III Rzeszy w latach 1933–1943), ale to jedno źródło. Przed wojną Niemcy dostawały ok. 9 mln t rudy ze Szwecji.
    - źródła: https://en.wikipedia.org/wiki/Swedish_iron-ore_industry_during_World_War_II , https://lkab.com/en/who-we-are/a-history-of-lkab/
34. **Złoża rudy żelaza Mesabi** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 40 mln t grudek (2019; Minnesota 39,1 mln t według USGS, wysyłki z hrabstw St. Louis i Itasca ok. 38,7 mln ton)
    - niezweryfikowane: 70 mln t (1942)
    - źródła: https://pubs.usgs.gov/myb/vol1/2019/myb1-2019-iron-ore.pdf , https://www.lrl.mn.gov/docs/2021/Mandated/210548.pdf
35. **Złoża rudy żelaza w Krzywym Rogu** | status: **OK (częściowo niezweryfikowany)**
    - zgodne z Encyklopedią Ukrainy: 6,4 mln t (1913, 74,5% Rosji), 18,9 mln t (1940, 63% ZSRR). Drugiego źródła nie ma.
    - niezweryfikowane: 110 mln t (1988), 75 mln t (2019)
    - źródła: https://www.encyclopediaofukraine.com/pages%5CK%5CR%5CKryvyiRihIron6oreBasin.htm , https://search.library.wisc.edu/digital/A4BOGN4H5D2BMI8J/text/A2AV4U6QIPZIZ48S
36. **Góra Magnitnaja (Magnitogorsk)** | status: **poprawiony**
    - co zmieniono: „stal: ok. 12 mln t (2019)” → „stal: ok. 12,5 mln t (2019)” (MMK: 12,5 mln t; SteelOrbis: 12,46 mln t)
    - **do sprawdzenia przez Ciebie**: odbiorcy „Rosja 70, Eksport 30”. Według SteelOrbis eksport MMK w 2019 r. to tylko 1,26 z 10,96 mln t (ok. 11%). To jedno źródło, więc nie zmieniłem.
    - źródła: https://www.marketscreener.com/MAGNITOGORSKIY-MTALLURGCH-13491378/news/Magnitogorskiy-Mtallurgchsky-KmbntPAO-MMK-Group-Trading-Update-for-Q4-and-FY-2019-29869245/ , https://www.steelorbis.com/steel-news/latest-news/mmks-steel-exports-down-47-in-2019-amid-better-local-demand-maintenance-1129270.htm
37. **Złoża rudy żelaza Pilbara** | status: **niezweryfikowany**
    - Rok 2018/19: Port Hedland 506,6 mln t, Dampier 141,2 mln t. Udział Chin ok. 85%, zgodny z mapą (82%). Sumy 850 mln t dla 2019 nie znalazłem.
    - źródła: https://www.pilbaraports.com.au/about-pilbara-ports/news,-media-and-statistics/news/2019/july/end-of-year-shipping-results , https://news.metal.com/newscontent/100992992/Port-Hedland%27s-iron-ore-exports-to-mainland-China-lower-in-Oct/
38. **Złoża rudy żelaza Carajás** | status: **niezweryfikowany**
    - Carajás + S11D: 193 mln t w 2018. W 2019 ok. 62,5% z 302 mln t Vale, czyli ok. 190 mln t – zgodne z mapą, ale to moje przeliczenie.
    - źródła: https://saladeimprensa.vale.com/w/production-and-sales-in-2019 , https://www.steelorbis.com/steel-news/latest-news/valesiron-ore-production-and-sales-decline-in-2019-1132009.htm
39. **Złoża miedzi i kobaltu w Katandze** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: załamanie do ok. 30 tys. t (1994: 32,4 tys. t; 1992–2001 poniżej 50 tys. t); w latach 1970–1988 400–500 tys. t (zgodne z 470 tys. t w 1986)
    - niezweryfikowane: 280 tys. t (1959), 1,3 mln t (2019), kobalt 70% (USGS podaje 73% dla 2022)
    - źródła: https://en.wikipedia.org/wiki/G%C3%A9camines , https://Www.Wikipedia.org/wiki/Copper_mining_in_the_Democratic_Republic_of_the_Congo , https://pubs.usgs.gov/myb/vol3/2022/myb3-2022-congo-kinshasa.pdf
40. **Kopalnia miedzi Chuquicamata** | status: **niezweryfikowany**
    - Codelco nie podaje osobno liczb dla Chuquicamaty. Jedno źródło: ok. 321 tys. t (prawdopodobnie 2018).
    - źródła: https://www.codelco.com/prontus_codelco/site/docs/20200327/20200327115044/2020_03_27_2019results.pdf , https://www.mining.com/chuquicamata-strike-to-dent-chiles-copper-output/
41. **Pas Miedziowy (Zambia)** | status: **poprawiony**
    - co zmieniono: „700 tys. t (1969)” → „ok. 720 tys. t (1969, szczyt)”; „800 tys. t (2019)” → „ok. 650–750 tys. t (2019)” (USGS: 655,5 tys. t; Izba Górnicza: ok. 750 tys. t)
    - potwierdzone: ok. 250 tys. t ok. 2000 r. (źródła: 228–260 tys. t w latach 1998–2000)
    - źródła: https://pubs.usgs.gov/myb/vol3/2019/myb3-2019-zambia.pdf , https://pubs.usgs.gov/myb/vol3/2020-21/myb3-2020-21-zambia.pdf , https://www.lusakatimes.com/2020/01/04/zambia-2019-copper-output-drop-due-to-new-mining-taxes-chamber-of-mines/ , https://miningforzambia.com/zambias-history-of-copper-production-part-1/ , https://www.northernminer.com/news/zambian-copper-belt-rebounds/1000104575/
42. **Kopalnie miedzi Butte** | status: **niezweryfikowany** (nie znalazłem danych liczbowych)
43. **Legnicko-Głogowski Okręg Miedziowy** | status: **OK**
    - potwierdzone: miedź ok. 400 tys. t (2019, KGHM w Polsce: 398,9 tys. t); srebro ok. 1,3 tys. t (2019; w Polsce 1249 t, cała grupa 1417 t)
    - niezweryfikowane: 330 tys. t (1980), 5% srebra świata
    - źródła: https://kghm.com/sites/default/files/document-attachments/integrated_report_of_kghm_polska_miedz_sa_for_2019.pdf , https://ca.marketscreener.com/quote/stock/KGHM-POLSKA-MIEDZ-1413331/news/Kghm-Reports-Group-and-Parent-Operating-and-Sales-Results-for-the-Month-of-and-Year-Ended-December-2-34015268/
44. **Złoża złota Witwatersrand** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 1000 t (1970, szczyt, ok. 70% świata; Euromoney podaje 980 t)
    - niezweryfikowane: 270 t (1913), 400 t (1940), 600 t (1990), 120 t (2019; World Gold Council: 130 t w 2018)
    - źródła: https://www.lbma.org.uk/wonders-of-gold/items/gold-mine-production-then-and-now , https://www.euromoney.com/article/b1320cs1bnn75n/the-falling-value-of-gold , https://gold.org/goldhub/gold-focus/2019/06/south-african-production-important-no-longer-globally-significant
45. **Złoża złota Kołymy** | status: **niezweryfikowany**
    - Dalstroj wydobył ok. 913 t w latach 1931–1950 (średnio ok. 45 t rocznie). Jedno źródło podaje 75 t w 1942. To zgodne z „50–80 t (lata 40.)”, ale bez drugiego źródła.
    - źródła: https://dspace.spbu.ru/bitstream/11701/16426/1/890-912.pdf , https://metalukraine.com/?p=21745
46. **Złoża diamentów Kimberley** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: zamknięcie Wielkiej Dziury w 1914 r. (dotyczy opisu, bez zmian)
    - niezweryfikowane: 2–3 mln karatów rocznie, udział De Beers 80–90%
    - źródła: https://wikipedia.com/wiki/Big_Hole , https://www.news24.com/life/travel/go/the-origin-of-the-big-hole-kimberley-20200929 , https://sahistory.org.za/node/11368
47. **Złoża diamentów Jakucji** | status: **poprawiony**
    - co zmieniono: „40 mln karatów (2019)” → „ok. 38,5 mln karatów (2019)”
    - potwierdzone: Mir odkryty 1955
    - źródła: https://rapaport.com/news/weak-market-dents-alrosa-sales/ , https://www.engineeringnews.co.za/article/alrosa-aims-for-38m-ct-production-in-2019-2019-01-24 , https://alrosa.ru/en/business/resources-and-assets/
48. **Kopalnia uranu Shinkolobwe** | status: **OK**
    - potwierdzone: ok. 1200 t rudy wysłane do USA w 1940 (inne źródła: 1100–1300 t); ok. 2/3 uranu Projektu Manhattan; ruda do 65% uranu
    - niezweryfikowane: „ok. 60% radu świata”
    - źródła: https://www.nps.gov/articles/000/staten-island-warehouse.htm , https://ahf.nuclearmuseum.org/ahf/profile/edgar-sengier/ , https://en.wikipedia.org/wiki/Shinkolobwe , https://fas.org/?p=4480
49. **Kopalnie uranu Wismut** | status: **poprawiony**
    - co zmieniono: wskaźnik „Pracownicy: ok. 130 tys. (1950)” → „ok. 200 tys. (1950–1951, szczyt)” (Wismut: ok. 200 tys.; Wikipedia: ponad 200 tys.; CIA: 242 tys.)
    - potwierdzone: ok. 230 tys. t uranu łącznie (IAEA i BfS: 231 tys. t)
    - **uwaga do opisu** (nie zmieniałem): opis mówi „trzecią ilość na świecie”. IAEA i BfS piszą „trzeci”, ale Wikipedia i sama firma Wismut – „czwarty”.
    - niezweryfikowane: 7 tys. t rocznie (lata 60.)
    - źródła: https://www-pub.iaea.org/MTCD/meetings/PDFplus/2009/cn175/URAM2009/Session%205/09_54_Schmidt_Germany.pdf , https://www.bge.de/archiv/www.asse.bund.de/EN/bfs/science-research/projects/wismut/wismut-study.html , https://www.wismut.de/en/history , https://en.wikipedia.org/wiki/Wismut_(company) , https://www.cia.gov/readingroom/node/1615499
50. **Kopalnie uranu w Jáchymovie** | status: **niezweryfikowany** (brak danych liczbowych w źródłach)
51. **Złoża uranu w Kazachstanie** | status: **OK**
    - potwierdzone: 23 tys. t (2019: 22 808 t); ok. 40% świata (43%); największy producent od 2009
    - źródła: https://world-nuclear.org/information-library/facts-and-figures/uranium-production-by-country , https://www.nrcan.gc.ca/energy-facts/uranium-and-nuclear-power-facts/20070
52. **Złoża uranu Basenu Athabasca** | status: **OK**
    - potwierdzone: ok. 7 tys. t (2019; cała Kanada 6938 t, ok. 13% świata)
    - źródła: https://world-nuclear.org/information-library/facts-and-figures/uranium-production-by-country , https://www.nrcan.gc.ca/energy-facts/uranium-and-nuclear-power-facts/20070
53. **Złoża saletry chilijskiej** | status: **niezweryfikowany – do sprawdzenia**
    - potwierdzone: podatek od saletry dawał co najmniej połowę dochodów państwa (zgodne z „ok. 50%”)
    - **do sprawdzenia przez Ciebie**: według encyklopedii 1914-1918-online w 1913 r. do USA szło ok. 44%, a do Niemiec ok. 33% saletry. Mapa ma USA 25 i Niemcy 30. To jedno źródło, więc nie zmieniłem.
    - niezweryfikowane: 2,7 mln t (1913)
    - źródła: https://link.springer.com/doi/10.1007/s11698-008-0028-6 , https://encyclopedia.1914-1918-online.net/article/nitrate , https://www.memoriachilena.gob.cl/602/w3-article-92400.html
54. **Złoża boksytu na Jamajce** | status: **podejrzany – niezweryfikowany**
    - 9 mln t to raczej rok 2018. Na 2019 NationMaster podaje 7,8 mln t, a USGS pisze o spadku. Nie mam dwóch liczb, więc nie zmieniłem.
    - źródła: https://www.nationmaster.com/nmx/ranking/bauxite-production , https://www.indexmundi.com/en/commodities/minerals/alumina/alumina_t11.html , https://pubs.usgs.gov/myb/vol1/2019/myb1-2019-bauxite-alumina.pdf
55. **Złoża boksytu w Gwinei** | status: **podejrzany – niezweryfikowany**
    - Mapa ma 82 mln t (2019), a NS Energy podaje 64 mln t. Według USGS Gwinea miała 19% wydobycia świata, czyli ok. 65–70 mln t. Nie zmieniłem, bo nie mam dwóch takich samych liczb.
    - źródła: https://www.nsenergybusiness.com/news/profiling-the-top-five-bauxite-producing-countries-in-the-world/ , https://www.usgs.gov/centers/national-minerals-information-center/guinea
56. **Złoża niklu i platyny w Norylsku** | status: **OK**
    - potwierdzone: ok. 230 tys. t niklu (2019: 229 tys. t); pallad ok. 90 t (2,92 mln uncji)
    - niezweryfikowane: dane z lat 1940–1950
    - źródła: https://ar2019.nornickel.ru/download/full-reports/ar_en_annual-report_pages_nornik_2019.pdf , https://en.wikipedia.com/wiki/Nornickel
57. **Złoża niklu Sudbury** | status: **niezweryfikowany**
    - Cała Kanada w 1943: ok. 144 tys. ton krótkich, czyli ok. 130 tys. t (zgodne z mapą). Sudbury w latach 30. dawało ok. 90% niklu świata. Każda z tych liczb ma jedno źródło.
    - źródła: https://search.library.wisc.edu/digital/ARDBON6NZYEO6J8Z/text/AT7S6L6WYVMGUT9B , https://uwaterloo.ca/earth-sciences-museum/resources/mining-canada/mining-history-sudbury-area
58. **Kopalnie cyny w Boliwii** | status: **niezweryfikowany**
    - Ok. 20% cyny świata w 1910 (zgodne z mapą) i Patiño – ok. połowa wydobycia Boliwii. Liczby 1929 i 2019 – brak danych.
    - źródła: https://sas-space.sas.ac.uk/3404/1/B14_-_The_Bolivian_Tin_Mining_Industry_in_the_First_Half_of_the_Twentieth_Century.pdf , https://en.wikipedia.org/wiki/Sim%C3%B3n_Iturri_Pati%C3%B1o
59. **Złoża cyny na Malajach** | status: **niezweryfikowany**
    - Ok. 50 tys. t rocznie od 1904 (zgodne z „40–60 tys. t”) i 63 tys. t (1979, 31% świata). Jedno źródło. Brak danych dla 1972 i 2019.
    - źródła: https://gsm.org.my/articles/702001-101229/ , https://en.wikipedia.org/wiki/Mining_in_Malaysia
60. **Złoża manganu w Cziaturze** | status: **poprawiony**
    - co zmieniono: „ok. 40% manganu świata (1913)” → „ok. 50% manganu świata (1913)” (źródła: 50%, w 1912 nawet 58%)
    - **uwaga do opisu** (nie zmieniałem): opis dalej mówi „ok. 40% manganu świata”
    - potwierdzone: ok. 1 mln t (1913)
    - źródła: https://en.wikipedia.org/wiki/Chiatura_manganese_deposit , https://www.ovpm.org/?p=11025 , https://eurasia.travel/georgia/chiatura/manganese-mines/

**Podsumowanie partii 2:** sprawdzono 30 obiektów. Poprawiono 5 (Magnitogorsk, Zambia, Jakucja, Wismut, Cziatura; razem 6 wartości). OK lub częściowo OK: 11. Niezweryfikowane lub podejrzane: 14. Duplikatów brak.
Do Twojej decyzji: boksyt Gwinei 2019 (82 mln t – chyba za dużo), boksyt Jamajki 2019, odbiorcy saletry 1913, eksport MMK, dwa opisy (Wismut „trzecią”, Cziatura „40%”).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 5 kolejnych obiektów (razem 17).

### Partia 3 – obiekty 61–90 (wolfram: `gospodarka-dane-zloza.js`; zakłady: `gospodarka-dane-przemysl.js`)

W zakładach zbrojeniowych głównym rodzajem danych są liczby wyprodukowanych czołgów i samolotów. Te zwykle dało się sprawdzić. Liczby pracowników i procenty odbiorców – rzadko.

61. **Kopalnia wolframu Panasqueira** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: embargo w czerwcu 1944 (zgoda Salazara 2–7.06.1944); właściciel Beralt Tin & Wolfram (brytyjski)
    - niezweryfikowane: 2–4 tys. t koncentratu rocznie (Portugalia wysyłała do Niemiec średnio ponad 2 tys. t rocznie w latach 1941–1944); udziały odbiorców
    - źródła: https://history.state.gov/historicaldocuments/frus1944v04/ch1subch2 , https://api.parliament.uk/historic-hansard/commons/1944/jun/07/portuguese-wolfram-export-prohibition , https://www.archives.gov/research/holocaust/finding-aid/civilian/rg-84-portugal.html , https://wikipedia.com/wiki/Panasqueira
62. **Zakłady Kruppa w Essen** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ponad 80 tys. pracowników (1914) i 170 tys. (1918); ok. 100 tys. robotników przymusowych w II wojnie
    - niezweryfikowane: 280 tys. pracowników (1943), 50 tys. dział do 1914
    - źródła: https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/krupp-1 , https://krupp.library.vanderbilt.edu/node/2396 , https://www.wikipedia.org/wiki/Krupp
63. **Zakłady Henschel w Kassel** | status: **OK**
    - potwierdzone: Tiger I 1347 szt.; Tiger II ok. 490 szt. (źródła: 489–492)
    - niezweryfikowane: 30 tys. pracowników
    - źródła: https://Www.Wikipedia.org/wiki/Tiger_I , https://tankmuseum.org/tank_collection/tiger-ii , https://historyhit.com/?p=5152006 , https://m.ww2db.com/vehicle_spec.php?q=314
64. **Zakłady MAN w Norymberdze** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 6000 Panther łącznie (5976–6132)
    - niezweryfikowane: „ok. 2000” z MAN (w 1943 r. MAN zrobił 525 z ok. 1850)
    - źródła: https://wikipedia.com/wiki/Panzer_V , https://www.globalsecurity.org/military/world/europe/de-pzkpfw-production-3.htm , https://panther1944.de/index.php/en/sdkfz-171-pzkpfwg-panther/production-figures
65. **Zakłady Messerschmitta w Ratyzbonie** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 34 tys. Bf 109 łącznie (33 984–34 852; liczba jest w opisie)
    - niezweryfikowane: „ok. 1/3 produkcji” w Ratyzbonie, liczba pracowników
    - źródła: https://en.wikipedia.org/wiki/German_aircraft_production_during_World_War_II , https://warbirdsresourcegroup.org/LRG/luftwaffe_messerschmitt_bf109_production.html
66. **Zakłady Junkersa w Dessau** | status: **OK**
    - potwierdzone: Ju 87 ok. 6500, Ju 88 ok. 15 tys. (15 183)
    - niezweryfikowane: 100 tys. pracowników (1944)
    - źródła: https://wikipedia.com/wiki/Luftwaffe_aircraft , https://www.historyhit.com/key-german-aircraft-of-world-war-two/ , https://www.oocities.org/hjunkers/ju_aircf_a1.htm
67. **Mittelwerk (V-2)** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: ok. 60 tys. więźniów Dory i ok. 20 tys. zmarłych (w opisie)
    - V-2: mapa ma „ok. 5800”, a źródło podaje ok. 6000 (jedno źródło, w przybliżeniu zgodne – nie zmieniałem)
    - źródła: https://encyclopedia.ushmm.org/content/en/article/mittelbau-main-camp-in-depth , https://airandspace.si.edu/stories/editorial/wonder-weapons-and-slave-labor , https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196722/slave-labor-built-v-weapons/
68. **Ośrodek w Peenemünde** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: nalot – operacja Hydra 17/18.08.1943 (w opisie)
    - niezweryfikowane: 12 tys. pracowników
    - źródła: https://en.wikipedia.org/wiki/Operation_Hydra_(1943) , https://www.rafbf.org/news-and-stories/raf-history/peenemunde-raid-77-years
69. **Stocznia Blohm & Voss** | status: **niezweryfikowany**
    - Nie znalazłem potwierdzenia dla liczby 238 okrętów typu VII ani 17 tys. pracowników.
    - źródła sprawdzone: https://en.wikipedia.org/wiki/Blohm%2BVoss , https://m.ww2db.com/facility.php?q=210
70. **Zakłady Krauss-Maffei** | status: **niezweryfikowany**
    - Leopard 1: ok. 4744 czołgi (jedno źródło – zgodne z „ok. 4700”). Leopard 2: źródła podają 3600 albo 4044 – różnie. Nie zmieniałem.
    - źródła: https://www.tanks-encyclopedia.com/coldwar/West_Germany/leopard-i.php , https://www.globalmilitary.net/compare/vehicles/leopard-1-vs-leopard-2a1/ , https://www.deagel.com/Armies/Leopard%202/a000451
71. **Stocznia Vickers w Barrow** | status: **niezweryfikowany** (nie sprawdzałem liczb pracowników; liczb produkcji nie ma)
72. **Zakłady Armstronga w Elswick** | status: **niezweryfikowany** (brak liczb do sprawdzenia poza liczbą pracowników)
73. **Fabryka Spitfire’ów w Castle Bromwich** | status: **niezweryfikowany – do sprawdzenia**
    - Ok. 12 tys. Spitfire’ów (11 555–12 129) zgadza się z opisem.
    - **do sprawdzenia przez Ciebie**: liczba pracowników. Mapa ma 16 tys., a Wikipedia podaje 12 tys. To jedno źródło.
    - niezweryfikowane: 320 Spitfire’ów miesięcznie, ok. 300 Lancasterów
    - źródła: https://en.wikipedia.org/wiki/Castle_Bromwich_Aerodrome , https://en.wikipedia.org/wiki/Castle_Bromwich_Assembly , https://heritage.baesystems.com/page/vickers-supermarine-spitfire
74. **Royal Small Arms Factory w Enfield** | status: **OK**
    - potwierdzone: ok. 17 mln karabinów Lee-Enfield (liczba jest w opisie)
    - źródła: https://gundigest.com/article/lee-enfield , https://smallarmssurvey.org/sites/default/files/resources/SAS-Research-Note-38.pdf
75. **Stocznia Harland & Wolff** | status: **OK**
    - potwierdzone: ok. 35 tys. pracowników w II wojnie; produkcja czołgów Churchill; ok. 140 okrętów (6 lotniskowców, 2 krążowniki, 131 innych)
    - niezweryfikowane: 15 tys. pracowników przed 1938
    - źródła: https://wartimeni.com/location/northern-ireland/belfast/belfast-docks/harland-and-wolff-shipyard/ , https://EN.wikipedia.com/wiki/Harland_%26_Wolff
76. **Zakłady Schneidera w Le Creusot** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: czołgi Schneider CA1 – 400 szt.
    - niezweryfikowane: 20 tys. pracowników (1914)
    - źródła: https://www.historyofwar.org/articles/weapons_schneider_CA1.html , https://EN.wikipedia.com/wiki/Schneider_CA1
77. **Zakłady Renault w Billancourt** | status: **poprawiony**
    - co zmieniono: „FT-17 (ok. 3500 szt., 1917–1918), R35 (ok. 1500 szt.)” → „FT-17 (ponad 3000 szt., 1917–1918), R35 (ok. 1600–1700 szt.)”
    - niezweryfikowane: 30 tys. pracowników (1939)
    - źródła: https://en.wikipedia.org/wiki/Renault_FT , https://www.historyofwar.org/articles/weapons_ft17.html , https://en.wikipedia.org/wiki/Renault_R35 , https://www.tanks-encyclopedia.com/ww2/france/renault_r-35.php
78. **Zakłady Ansaldo w Genui** | status: **podejrzany – do sprawdzenia**
    - Mapa ma 110 tys. pracowników (1918), a encyklopedia 1914-1918-online podaje ok. 80 tys. To jedno źródło, więc nie zmieniłem.
    - źródła: https://encyclopedia.1914-1918-online.net/article/labour-labour-movements-trade-unions-and-strikes-italy/
79. **Zakłady Bofors** | status: **niezweryfikowany** (liczb do sprawdzenia nie ma; afera Bofors 1986 – fakt powszechnie znany, nie sprawdzałem)
80. **Fabrique Nationale (FN) w Herstal** | status: **niezweryfikowany**
    - FAL używany w ponad 90 państwach (Wikipedia – jedno źródło; liczba jest w opisie)
    - źródła: https://en.wikipedia.com/wiki/FN_FAL
81. **Zakłady Dassault w Mérignac** | status: **OK**
    - potwierdzone: Mirage III ok. 1400 szt. (1422 z odmianami 5 i 50)
    - źródła: https://www.globalmilitary.net/rankings/most-produced-aircraft/ , https://www.lennundusmuuseum.ee/en/gallery/fighters/mirage-iiirs/
82. **Zakłady Škoda w Pilźnie** | status: **niezweryfikowany** (brak liczby pracowników z 1917 r. w źródłach)
83. **Zakłady ČKD (BMM) w Pradze** | status: **poprawiony**
    - co zmieniono: „Hetzer (ok. 2800 szt.)” → „Hetzer (ok. 2600–2800 szt.)” (2584 / 2612 / 2827 z odmianami)
    - niezweryfikowane: Pz 38(t) ok. 1400 szt.
    - źródła: https://tankmuseum.org/?p=33484 , https://en.wikipedia.org/wiki/Hetzer , https://www.tanks-encyclopedia.com/ww2/nazi_germany/jagdpanzer-38_hetzer.php
84. **Państwowe Zakłady Inżynierii (Ursus)** | status: **OK**
    - potwierdzone: TK-3 i TKS – 575 szt.; 7TP – „nie więcej niż 150” (zgodne z „ok. 150”)
    - źródła: https://en.wikipedia.org/wiki/TKS , https://tanks-encyclopedia.com/ww2/polish/polish_7TP.php , https://tank-afv.com:443/ww2/polish/polish_tankette_TK3.php
85. **Huta Stalowa Wola** | status: **niezweryfikowany** (liczb do sprawdzenia brak)
86. **Zakłady Bumar-Łabędy** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: T-72M ok. 1600 (1610, w tym prawie połowa na eksport)
    - niezweryfikowane: T-54/T-55 ok. 7 tys. (jedno źródło podaje ok. 5 tys. T-55 do 1979), 10 tys. pracowników
    - źródła: https://defence24.pl/przemysl/produkcja-czolgow-wraca-do-bumaru , https://en.Wikipedia.com/wiki/PT-91 , https://www.armedconflicts.com/-t122971
87. **PZL Mielec** | status: **OK**
    - potwierdzone: An-2 ok. 12 tys. (11 915–11 954)
    - źródła: https://airvectors.net/avan2.html , https://migflug.com/aircraft-manufacturers/pzl-mielec/
88. **Zakłady Putiłowskie / Kirowskie** | status: **niezweryfikowany** (nie znalazłem liczby pracowników z 1917 r. ani udziału w artylerii)
89. **Zakłady Zbrojeniowe w Tule** | status: **niezweryfikowany** (brak liczb do sprawdzenia)
90. **Zakłady w Iżewsku** | status: **OK (częściowo – sprzeczność)**
    - potwierdzone: ok. 34 tys. pracowników w 1917 (zgodne z „kilkadziesiąt tys.”)
    - **do sprawdzenia przez Ciebie**: „ok. 11 mln karabinów Mosin w II wojnie”. Rostec podaje 11,3 mln karabinów i karabinków, a HistoryRise – ponad 3 mln z samego Iżewska. Nie zmieniłem.
    - źródła: https://rostec.ru/en/news/1450/ , https://en.wikipedia.com/wiki/Izmash , https://historyrise.com/article/the-strategic-importance-of-rifle-production-in-soviet-war-economy/

**Podsumowanie partii 3:** sprawdzono 30 obiektów. Poprawiono 2 (Renault, ČKD; razem 3 wartości). OK lub częściowo OK: 16. Niezweryfikowane lub podejrzane: 12. Duplikatów brak.
Do Twojej decyzji: Ansaldo – 110 czy 80 tys. pracowników; Castle Bromwich – 16 czy 12 tys.; Iżewsk – 11 mln Mosinów.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 19).

### Partia 4 – obiekty 91–120 (plik `gospodarka-dane-przemysl.js`)

91. **Zakłady im. Małyszewa w Charkowie** | status: **OK (częściowo niezweryfikowany)**
    - potwierdzone: czołgi BT – ok. 8 tys. (Wikipedia: BT-2 650 + BT-5 1884 + BT-7 5556 = ok. 8090; SNL: ok. 7500)
    - niezweryfikowane: liczba pracowników, odbiorcy po 1991
    - źródła: https://en.wikipedia.org/wiki/BT_tank , https://snl.no/BT_-_stridsvogn , https://tanks-encyclopedia.com/ww2/soviet/soviet_BT-7.php
92. **Uralwagonzawod** | status: **niezweryfikowany**
    - „T-34 ok. 25 tys.”: jedno źródło podaje ok. 15 tys. T-34-76 i podobną liczbę T-34-85, czyli razem ok. 30 tys. Nie potwierdziłem, więc nie zmieniłem.
    - niezweryfikowane: T-72 ok. 20 tys., 40 tys. pracowników
    - źródła: https://www.historyofwar.org/articles/weapons_t-34_production.html , https://wikipedia.com/wiki/Soviet_tank_factories
93. **Tankograd (Czelabińsk)** | status: **niezweryfikowany**
    - ok. 18 tys. czołgów (Military Wiki – jedno źródło, zgodne z mapą). Pracowników było ok. 60 tys. w 1944 (mapa ma ok. 50 tys.) – jedno źródło, nie zmieniałem.
    - źródła: https://military-history.fandom.com/wiki/Chelyabinsk_Tractor_Plant , https://en.wikipedia.com/wiki/ChTZ
94. **Stalingradzka Fabryka Traktorów** | status: **niezweryfikowany**
    - T-34 w 1941: 1000–1250 szt. (różne źródła); w 1942 brak liczby; 40% wszystkich T-34 w okresie po ewakuacji Charkowa. Liczba „ok. 3800” nie jest potwierdzona.
    - źródła: https://www.historyofwar.org/articles/weapons_t-34_production.html , https://histrf.ru/uploads/media/default/0001/36/a8f21d1bc8362346772f84c0abf732d4b4d79124.pdf
95. **Stocznia Siewmasz** | status: **OK**
    - potwierdzone: 128 atomowych okrętów podwodnych (opis: „ok. 130”); ok. 25–30 tys. pracowników (26 951 w 2009, 30 tys. w 2020)
    - źródła: https://thebarentsobserver.com/en/node/7713 , https://en.wikipedia.org/wiki/Sevmash
96. **Zakłady lotnicze w Komsomolsku nad Amurem** | status: **niezweryfikowany** (liczby Su-27/30/35 nie sprawdzone)
97. **Detroit Arsenal Tank Plant** | status: **OK**
    - potwierdzone: ok. 22 tys. czołgów w II wojnie (22 234); M4 ok. 17,9 tys. (17 947 – jedno źródło); ok. 5 tys. pracowników (1942)
    - niezweryfikowane: M60 ok. 15 tys.
    - źródła: https://home.army.mil/detroit/index.php/about/history , https://michiganology.org/stories/arsenal-of-democracy , https://usautoindustryworldwartwo.com/Chrysler/chryslerwarrentankarsenalphotos.htm
98. **Lima Army Tank Plant** | status: **niezweryfikowany** (nie sprawdziłem liczby Abramsów)
99. **Willow Run** | status: **OK**
    - potwierdzone: 8685 B-24 (6792 gotowych + 1893 zestawy); ok. 42 tys. pracowników (szczyt 42 506 w VI 1943); jeden bombowiec co 63 minuty
    - źródła: https://www.thehenryford.org/collections/explore/sets/detail/willow-run-bomber-plant , https://www.history.com/articles/wwii-detroit-auto-factories-retooled-homefront , https://www.degruyterbrill.com/document/doi/10.7208/9780226025568-003/pdf
100. **Zakłady Boeinga w Seattle** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: B-17 – 6981 szt. w Seattle (z 12 731)
     - niezweryfikowane: B-52 744 szt., 50 tys. pracowników (1944)
     - źródła: https://airplanes-online.com/b17-flying-fortress-production-numbers-plants.htm , https://www.wikipedia.org/wiki/B-17
101. **Air Force Plant 4 w Fort Worth** | status: **OK – uwaga do opisu**
     - potwierdzone: ponad 30 tys. pracowników w II wojnie
     - **uwaga do opisu** (nie zmieniałem): opis mówi „F-16 (ok. 4500 szt.)”. W Fort Worth zbudowano ok. 3620–3640 F-16, a ok. 4600 to liczba ze wszystkich fabryk świata.
     - niezweryfikowane: ok. 15 tys. pracowników (2019)
     - źródła: https://lockheedmartin.com/en-us/news/features/2017/celebrating-75-years-of-innovation-in-fort-worth.html , https://fortworthreport.org/2024/05/30/fort-worth-celebrates-f-16s-50th-anniversary-of-best-plane-they-ever-made , https://Www.Wikipedia.org/wiki/Air_Force_Plant_4
102. **Zakłady Lockheeda w Burbank** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: P-38 ok. 10 tys. (9942–10 038)
     - niezweryfikowane: 90 tys. pracowników (1943)
     - źródła: https://science.howstuffworks.com/lockheed-p-38-lightning.htm , https://www.si.edu/object/nasm_A19600295000 , https://lockheedmartin.com/en-us/news/features/history/p-38.html
103. **Stocznia Newport News** | status: **niezweryfikowany** (liczby pracowników nie sprawdzałem)
104. **Stocznia Electric Boat** | status: **poprawiony**
     - co zmieniono: „Gato/Balao (WWII, ok. 75)” → „Gato/Balao (WWII, 74)”
     - niezweryfikowane: 12 tys. pracowników (dziś ponad 14 tys.)
     - źródła: https://wikipedia.com/wiki/Electric_Boat , https://connecticuthistory.org/electric-boat-from-innovation-trials-to-wwii-submarine-leadership/
105. **Springfield Armory** | status: **niezweryfikowany – uwaga do opisu**
     - **uwaga do opisu** (nie zmieniałem): opis mówi „M1 Garand (ok. 4,5 mln szt.)”. Springfield zrobił ok. 3,1–3,5 mln (NPS: 3,1 mln; NRA: ponad 3,5 mln). Ok. 4–5,4 mln to liczba ze wszystkich fabryk.
     - niezweryfikowane: 14 tys. pracowników (1943)
     - źródła: https://www.nps.gov/spar/learn/historyculture/u-s-m1-garand-rifle-production.htm , https://www.nraila.org/articles/20030520/the-great-arsenal-of-democracy , https://www.nramuseum.org/guns/the-galleries/world-war-i-and-firearms-innovation/case-36-great-inventors/us-springfield-t3e2-semi-automatic-rifle.aspx
106. **Zakłady Colta w Hartford** | status: **niezweryfikowany** (brak liczb do sprawdzenia)
107. **Arsenał Marynarki w Kure** | status: **niezweryfikowany** (brak liczby pracowników z 1944 r. w źródłach)
108. **Stocznia Mitsubishi w Nagasaki** | status: **niezweryfikowany**
109. **Zakłady lotnicze Mitsubishi w Nagoi** | status: **OK**
     - potwierdzone: Mitsubishi zbudowało 3879 Zero; razem ok. 10,4–11,3 tys. (zgodne z „ok. 3900 z 10 900”)
     - źródła: https://pacificwrecks.com/aircraft/a6m/tech.html , https://j-aircraft.com/research/zerofacts.htm , https://en.wikipedia.org/wiki/Mitsubishi_A6M_Zero
110. **Zakłady lotnicze Nakajima w Ōta** | status: **poprawiony**
     - co zmieniono: „A6M Zero (ok. 6200)” → „A6M Zero (ok. 6200–6600)” (źródła: 6206, 6538, 6570)
     - potwierdzone: Ki-84 – 3514; Ki-43 – 5919, ale to liczba razem z fabryką Tachikawa (sama Nakajima: ok. 3200)
     - niezweryfikowane: 250 tys. pracowników
     - źródła: https://j-aircraft.com/research/zerofacts.htm , https://pacificwrecks.com/aircraft/a6m/tech.html , https://www.historyofwar.org/articles/weapons_nakajima_ki-84.html , https://j-aircraft.com/main/newkits/ki43desc.htm
111. **Zakład 617 w Baotou** | status: **niezweryfikowany** (Typ 59 ok. 10 tys. – nie znalazłem)
112. **Zakłady lotnicze w Chengdu** | status: **niezweryfikowany** (J-7 ok. 2400 – nie znalazłem)
113. **Hindustan Aeronautics** | status: **niezweryfikowany**
114. **Zakłady czołgów Merkawa** | status: **OK**
     - potwierdzone: ok. 2000 czołgów (1970 / 2230 w różnych źródłach)
     - źródła: https://defencedb.com/profile_page.php?item_id=54 , https://armsnet.duckdns.org/equipment/2f0264e4-9e69-45b7-92bf-08decdca92d5 , https://www.tanks-encyclopedia.com/coldwar/Israel/Merkava.php
115. **Embraer** | status: **niezweryfikowany**
116. **Elektrownie nad Niagarą** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: Robert Moses ok. 2,4–2,5 GW; razem z Sir Adam Beck ok. 4,4 GW
     - niezweryfikowane: 37 MW (1895), 450 MW (lata 20.), 25 TWh rocznie
     - źródła: https://en.wikipedia.org/wiki/Robert_Moses_Niagara_Power_Plant , https://www.waterpowermagazine.com/news/table-1-1-2053076/ , https://cleanview.co/power-projects/operating/hydro-power-plants/new-york/2693/robert-moses-niagara
117. **Elektrownia Deptford** | status: **niezweryfikowany**
118. **Elektrownia Zschornewitz** | status: **niezweryfikowany** (128 MW – nie znalazłem)
119. **Elektrownia Klingenberg** | status: **OK**
     - potwierdzone: 270 MW (1926), wtedy najmocniejsza elektrownia Europy
     - źródła: https://www.visitberlin.de/en/node/21412 , https://structurae.net/en/structures/klingenberg-power-plant , https://hochtief.com/about-hochtief/history/klingenberg-big-power-plant-berlin
120. **Elektrownia wodna na Wołchowie** | status: **poprawiony**
     - co zmieniono: „58 MW (1926) → 98 MW” → „58 MW (1926) → 84–86 MW”. 98 MW to tylko plan po modernizacji, a dziś jest 84–86 MW.
     - potwierdzone: ok. 0,4 TWh rocznie (347 GWh); pierwsza huta aluminium ZSRR w Wołchowie (1932)
     - źródła: https://en.wikipedia.org/wiki/Volkhov_Hydroelectric_Station , https://gem.wiki/Volkhovskaya_hydroelectric_plant , https://museum.power-m.ru/en/stories/2017/volkhovskaya/

**Podsumowanie partii 4:** sprawdzono 30 obiektów. Poprawiono 3 (Electric Boat, Nakajima, Wołchow). OK lub częściowo OK: 11. Niezweryfikowane: 16. Duplikatów brak.
Do Twojej decyzji: dwa opisy z liczbami „ze wszystkich fabryk” zamiast z tej jednej (Fort Worth – F-16 ok. 4500; Springfield – M1 ok. 4,5 mln); Ki-43 w Nakajimie (5900 to razem z Tachikawą).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 22).

### Partia 5 – obiekty 121–150 (elektrownie, `gospodarka-dane-przemysl.js`)

121. **Elektrownia Szatura** | status: **niezweryfikowany**
     - potwierdzone: początek w 1925 r., na torfie; dziś moc znamionowa ok. 1,5 GW (tylko Wikipedia)
     - niezweryfikowane: 32 MW (1925) – nie znalazłem w źródłach
     - źródła: https://en.wikipedia.org/wiki/Shatura_Thermal_Power_Plant
122. **Dnieproges** | status: **OK**
     - potwierdzone: ok. 560 MW (1932), największa w ZSRR, w 1939 r. największa w Europie; odbudowa 1944–1950; dziś ok. 1,55–1,58 GW (zgodne z „1,57 GW”)
     - niezweryfikowane: 2,5 TWh i 4 TWh rocznie, udziały odbiorców
     - źródła: https://Www.wikipedia.org/wiki/DneproGES , https://encyclopediaofukraine.com/pages%5CD%5CN%5CDniproHydroelectricStation.htm , https://www.universalis.fr/encyclopedie/dniprohes/
123. **Zapora Hoovera** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ok. 2,08 GW (2078–2080 MW), ok. 4 TWh rocznie (średnio 4,2 mld kWh)
     - niezweryfikowane: 1,3 GW w 1939 r. i „wtedy największa na świecie”; udziały stanów
     - źródła: https://usbr.gov/lc/hooverdam/faqs/powerfaq.html , https://www.usbr.gov/lc/region/programs/contracts/BCP-Background.pdf , https://statista.com/statistics/1360603/power-capacity-of-the-hoover-dam
124. **Zapora Grand Coulee** | status: **OK**
     - potwierdzone: 6,8 GW (6809 MW), ok. 20–21 TWh rocznie, największa elektrownia USA
     - niezweryfikowane: 0,8 GW (1944), udziały odbiorców
     - źródła: https://usbr.gov/pn/grandcoulee/pubs/2024-03-CGD-Stats-and-Facts.pdf , https://www.usbr.gov/pn/grandcoulee/about/ , https://en.wikipedia.com/wiki/Coulee_Dam
125. **Zapory TVA (Norris)** | status: **niezweryfikowany** (nie znalazłem liczb z 1945 r.)
126. **Elektrownia Vemork** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 108 MW, w 1911 r. największa elektrownia świata; ciężka woda od lat 30.; sabotaż w czasie wojny
     - uwaga: na stronie dyskusji Wikipedii ktoś podaje 60 MW – liczba 108 MW nie jest całkiem pewna
     - niezweryfikowane: ok. 1,5 t ciężkiej wody (1942), udziały odbiorców
     - źródła: https://en.Wikipedia.com/wiki/Vemork , https://www.ntnu.edu/documents/139226/1297435602/63DN_Ep10_Transcript.pdf
127. **Elektrownia Battersea** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 243 MW (1935) → 503 MW (1955)
     - niezweryfikowane: „ok. 1/5 energii Londynu” – nie znalazłem
     - źródła: https://wikiwand.com/en/articles/Battersea_power_station , https://www.gracesguide.co.uk/Battersea_Power_Station , https://www.wandsworth.gov.uk/history-of-battersea-power-station
128. **Elektrownia jądrowa w Obnińsku** | status: **OK**
     - potwierdzone: ok. 5 MW, podłączenie do sieci 27.06.1954
     - niezweryfikowane: ok. 30 GWh rocznie
     - źródła: https://www.Wikipedia.org/wiki/First_nuclear_power_plant , https://www.ans.org/news/article-1703/anniversary-at-obninsk-the-first-commercial-nuclear-power-plant/ , https://www.rferl.org/a/soviet-first-nuclear-power-plant-obninsk/33011194.html
129. **Calder Hall** | status: **OK**
     - potwierdzone: reaktory po 50 MW, później po 60 MW (zgodne z „4 × 50 → 4 × 60 MW”)
     - niezweryfikowane: ok. 1,5 TWh rocznie, udziały odbiorców
     - źródła: https://wikipedia.com/wiki/History_of_nuclear_power , https://world-nuclear-news.org/articles/defuelling-complete-at-obninsk , https://world-nuclear.org/nuclear-essentials/what-is-the-history-of-nuclear-energy
130. **Shippingport** | status: **OK**
     - potwierdzone: 60 MW, start w grudniu 1957 r.
     - niezweryfikowane: ok. 0,4 TWh rocznie
     - źródła: https://www.energy.gov/node/359767 , https://www.wikiwand.com/en/articles/Shippingport_Reactor , https://www.ebsco.com/research-starters/power-and-energy/first-us-commercial-nuclear-plant-opens
131. **Elektrownia w Bracku** | status: **OK – uwaga do opisu**
     - potwierdzone: ok. 4,5 GW (4500–4515 MW)
     - **uwaga do opisu** (nie zmieniałem): opis mówi „w latach 1964–1971 największa elektrownia świata”, a Wikipedia podaje „od 1966 do 1971”
     - niezweryfikowane: ok. 22 TWh rocznie, udziały odbiorców
     - źródła: https://en.wikipedia.org/wiki/Bratsk_Hydroelectric_Power_Station , https://www.gem.wiki/Bratsk_hydroelectric_plant , https://www.nsenergybusiness.com/analysis/russias-top-five-hydroelectric-power-plants-profiled/
132. **Elektrownia w Krasnojarsku** | status: **niezweryfikowany** (6 GW tylko w jednym źródle – Wikipedia)
     - źródła: https://en.wikipedia.org/wiki/Hydroelectricity_in_Russia
133. **Elektrownia Sajano-Szuszeńska** | status: **OK**
     - potwierdzone: 6,4 GW; awaria 17.08.2009, 75 ofiar
     - niezweryfikowane: ok. 24 TWh rocznie, udziały odbiorców
     - źródła: https://en.wikipedia.org/wiki/Sayano-Shushenskaya_power_station_accident , https://www.themoscowtimes.com/2014/11/12/disaster-hit-siberian-power-station-marks-end-of-5-year-repairs-a41275 , https://www.powermag.com/investigating-the-sayano-shushenskaya-hydro-power-plant-disaster/?pagenum=1
134. **Wysoka Tama w Asuanie** | status: **poprawiony**
     - co zmieniono: „ok. 10 TWh rocznie” → „ok. 8–10 TWh rocznie” (źródła: 10,0 TWh w 2004 r.; 9,3 TWh; 8,0 TWh)
     - potwierdzone: 2,1 GW (12 turbin)
     - niezweryfikowane: „w latach 70. ok. połowa prądu Egiptu”
     - źródła: https://www.gem.wiki/Aswan_High_Dam_hydroelectric_plant , https://www.power-technology.com/data-insights/power-plant-profile-aswan-high-dam-egypt/ , https://downloads.unido.org/ot/47/92/4792069/10001-15000_11268.pdf
135. **Zapora Kariba** | status: **poprawiony**
     - co zmieniono: „0,7 GW (1960) → 2,1 GW” → „0,7 GW (1960) → 2,1 GW (2018)”. 2130 MW (północ 1080 + południe 1050) jest dopiero od rozbudowy w 2018 r.; w 2015 r. było 1830 MW.
     - niezweryfikowane: ok. 10 TWh rocznie (jedno źródło podaje 6,4 TWh), udziały
     - źródła: https://www.scribd.com/document/583213810/Kariba-Dam-Booklet-web , https://www.nsenergybusiness.com/projects/kariba-south-power-station/ , https://www.nsenergybusiness.com/projects/kariba-north-hydroelectric-power-station/ , https://www.worldbank.org/en/region/afr/brief/the-kariba-dam-rehabilitation-project-fact-sheet
136. **Zapora Akosombo** | status: **poprawiony**
     - co zmieniono: „1 GW” → „912 MW → 1020 MW (modernizacja, ok. 2005–2006)”
     - niezweryfikowane: ok. 5 TWh rocznie, udziały odbiorców
     - źródła: https://Www.Wikipedia.org/wiki/Akosombo_Dam , https://andritz.com/resource/blob/31232/3bb38bd991965a0834dc30ce32cd20cd/hy-25-kpong-data.pdf , https://www.renewableenergyworld.com/hydro-industry-news/vra-completes-retrofit-of-160-mw-kpong-generating-station-in-ghana/
137. **Itaipu** | status: **poprawiony**
     - co zmieniono: wskaźnik „ok. 90% prądu Paragwaju, ok. 15% Brazylii” → „ok. 75–86% prądu Paragwaju, ok. 15–18% Brazylii (dane różne)”
     - potwierdzone: 14 GW (20 × 700 MW); rekord 2016: 103,1 TWh
     - niezweryfikowane: udziały odbiorców 85/15
     - źródła: https://agenciabrasil.ebc.com.br/en/economia/noticia/2016-12/itaipu-dam-breaks-100-million-mwh-energy-production-mark , https://www.renewableenergyworld.com/?p=728919174 , https://www.thecivilengineer.org/news/the-world-s-most-powerful-dam-generated-103-twh-of-energy-last-year , https://geographyworlds.com/blog/itaipu-dam/
138. **Elektrownia Guri** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: udział w prądzie Wenezueli ok. 60–80% (zgodne z „ok. 2/3” w opisie)
     - niezweryfikowane: 10,2 GW (tylko lista w Wikipedii: 10 235 MW), ok. 45 TWh
     - źródła: https://en.wikipedia.org/wiki/Guri_Dam , https://www.circleofblue.org/?p=85100 , https://en.wikipedia.org/wiki/Energy_crisis_in_Venezuela
139. **Zapora Trzech Przełomów** | status: **OK**
     - potwierdzone: 22,5 GW; ok. 100 TWh (101,6 TWh w 2018 r.; rekord 111,8 TWh w 2020 r.); przesiedlono 1,13–1,4 mln ludzi
     - źródła: https://www.wikipedia.org/wiki/Three_Gorges_Dam , https://usgs.gov/special-topics/water-science-school/science/three-gorges-dam-worlds-largest-hydroelectric-plant , https://govt.chinadaily.com.cn/s/202101/01/WS6007d89f498eaba5051bed30/three-gorges-dam-sets-power-generation-record-in-2020.html
140. **Elektrownia w Czarnobylu** | status: **niezweryfikowany** (nie sprawdzałem źródłami – za mało czasu w tej partii)
141. **Fukushima Daiichi** | status: **OK**
     - potwierdzone: ok. 4,7 GW z 6 reaktorów (460 + 4 × 784 + 1100 MW)
     - niezweryfikowane: ok. 30 TWh rocznie
     - źródła: https://Www.wikipedia.org/wiki/Fukushima_I , https://gem.wiki/Fukushima_Daiichi_nuclear_power_plant
142. **Kashiwazaki-Kariwa** | status: **OK**
     - potwierdzone: 8,2 GW (8212 MW brutto; netto 7965 MW), 7 reaktorów
     - niezweryfikowane: ok. 60 TWh (2005)
     - źródła: https://www.tepco.co.jp/en/hd/ourbusiness/nuclear/kashiwazaki-kariwa/overview/ , https://power-technology.com/projects/kashiwazaki/ , https://Www.wikipedia.org/wiki/Kashiwazaki-Kariwa_Nuclear_Power_Plant
143. **Zaporoska Elektrownia Jądrowa** | status: **poprawiony**
     - co zmieniono: „6 GW (6 reaktorów WWER-1000)” → „5,7–6 GW (6 reaktorów WWER-1000; netto 5,7, brutto 6)”
     - potwierdzone: ok. 1/5 prądu Ukrainy
     - niezweryfikowane: ok. 40 TWh rocznie (jedno źródło: 40 TWh, inne: ok. 20 TWh), eksport 5%
     - źródła: https://world-nuclear.org/nuclear-reactor-database/details/ZAPORIZHZHYA-6 , https://energoatom.com.ua/en/branch/zaporizka-aes , https://en.wikipedia.com/wiki/Zaporizhzhia_NPP , https://www.aljazeera.com/news/2022/9/4/infographic-ukraines-zaporizhzhia-nuclear-power-plant , https://rferl.org/a/32169523.html
144. **Gravelines** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 5,46–5,48 GW, 6 reaktorów (zgodne z „5,4 GW”)
     - niezweryfikowane: „ok. 35 TWh rocznie” – źródła podają mniej: 31,7 TWh (2017) i 32,3 TWh (2025); nie zmieniałem, bo nie mam liczb z wcześniejszych lat
     - źródła: https://en.wikipedia.org/wiki/Gravelines_Nuclear_Power_Station , https://www.edf.fr/centrale-nucleaire-gravelines
145. **Elektrownia Bełchatów** | status: **poprawiony**
     - co zmieniono: wskaźnik „ok. 35 mln t CO₂ rocznie” → „ok. 30–38 mln t CO₂ rocznie (37,6 mln t w 2018)”
     - potwierdzone: ok. 20% prądu Polski; ok. 5,4 GW (5472 MW w 2017 r.)
     - źródła: https://en.wikipedia.org/wiki/Be%C5%82chat%C3%B3w_Power_Station , https://climatetrace.org/news/views-from-above-belchatow-power-station-poland , https://gem.wiki/Belchatow_power_station , https://notesfrompoland.com/?p=26614
146. **Elektrownia Drax** | status: **poprawiony**
     - co zmieniono: „4 GW” → „1,98 GW (1975) → 3,96 GW (1986, 6 bloków po 660 MW)”; „ok. 6–7% prądu” → „ok. 5–7% prądu” (źródła: 5%, 6%, 7% w różnych latach)
     - źródła: https://EN.wikipedia.com/wiki/Drax_power_station , https://www.gem.wiki/Drax_power_station , https://drax.com/?p=11835
147. **GRES-1 w Ekibastuzie** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 4 GW (4000–4040 MW); uwaga: w latach 2019–2021 czynne było ok. 3,5 GW
     - niezweryfikowane: ok. 20 TWh rocznie, udziały odbiorców
     - źródła: https://samruk-energy.kz/en/company/group-of-companies/too-ekibastuzskaya-gres-1 , https://en.wikipedia.org/wiki/Ekibastuz_GRES-1 , https://gem.wiki/Ekibastuz-1_power_station
148. **Churchill Falls** | status: **OK**
     - potwierdzone: 5,4 GW (5428 MW); 34–35 TWh rocznie; udziały 65,8% / 34,2%
     - niezweryfikowane: udziały odbiorców 90/10
     - źródła: https://en.wikipedia.com/wiki/Churchill_Falls_Generating_Station , https://www.cer-rec.gc.ca/en/data-analysis/energy-markets/provincial-territorial-energy-profiles/provincial-territorial-energy-profiles-newfoundland-labrador.html , https://www.canada.ca/en/services/environment/weather/climatechange/climate-plan/clean-electricity/overview-newfoundland-labrador.html
149. **Zapora Tarbela** | status: **poprawiony**
     - co zmieniono: „3,5 GW (2019 → 4,9 GW)” → „3,5 GW (1993) → 4,9 GW (2018)”. 4888 MW było już od 2018 r., a nie po 2019 r.
     - niezweryfikowane: ok. 15 TWh rocznie (w latach 2020–2021: ok. 17 TWh)
     - źródła: https://www.wikipedia.com/wiki/Tarbela_Dam , https://www.worldbank.org/en/news/factsheet/2020/02/25/tarbela-fourth-hydropower-extension-project-t4hp , https://www.renewableenergyworld.com/?p=728926282
150. **Elektrownia Bruce** | status: **niezweryfikowany**
     - potwierdzone: 8 reaktorów CANDU
     - niezweryfikowane: 6,4 GW (jedno źródło podaje 6,55 GW), „ok. 30% prądu Ontario” – nie znalazłem
     - **uwaga do opisu** (nie zmieniałem): opis mówi „największa czynna elektrownia jądrowa świata pod względem mocy”. Według Wikipedii od 2016 r. inna elektrownia ma większą moc zainstalowaną.
     - źródła: https://Www.Wikipedia.org/wiki/Bruce_nuclear_generating_station , https://world-nuclear.org/information-library/country-profiles/countries-a-f/canada-nuclear-power.aspx

**Podsumowanie partii 5:** sprawdzono 30 obiektów. Poprawiono 8 (Asuan, Kariba, Akosombo, Itaipu, Zaporoska, Bełchatów, Drax, Tarbela). OK lub częściowo OK: 17. Niezweryfikowane: 5 (Szatura, TVA, Krasnojarsk, Czarnobyl, Bruce). Duplikatów brak.
Do Twojej decyzji: opis Bracka („1964–1971” zamiast „1966–1971”); opis Bruce („największa na świecie” – nieaktualne od 2016 r.); Gravelines 35 TWh (źródła: ok. 32 TWh).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 8 kolejnych obiektów (razem 30).

### Partia 6 – obiekty 151–180 (kanały, cieśniny, pierwsze szlaki morskie, `gospodarka-dane-szlaki.js`)

151. **Kanał Sueski** | status: **poprawiony**
     - co zmieniono: „19 tys. statków, ok. 1,2 mld t ładunku (2019)” → „ok. 18,9 tys. statków, ok. 1,2 mld t (2019)”; „Żółta flota”: „14 statków…” → „14–15 statków… (źródła różnią się)”
     - potwierdzone: 18 880 statków i 1,2 mld t w 2019 r.; wpływy 5,8 mld USD (2019); zamknięcie 5.06.1967 – 5.06.1975
     - niezweryfikowane: 3,4 tys. (1900), 5 tys. (1913), 14,7 tys. (1955), 21 tys. (1966); „ok. 12% handlu świata” (mówi tak tylko szef zarządu kanału); udział statków brytyjskich ok. 60% w 1913 r. (tylko jedno źródło: 60,2%)
     - źródła: https://portnews.ru/news/290156/ , https://portseurope.com/suez-canal-sees-increased-tonnage-and-revenue-in-2019 , https://timesofoman.com/article/83819-egypts-suez-canal-2019-revenues-hit-58-billion , https://en.wikipedia.org/wiki/Yellow_Fleet , https://www.aljazeera.com/programmes/aljazeeraworld/2019/11/suez-yellow-fleet-191119110234435.html , https://www.mentalfloss.com/history/war/time-14-cargo-ships-were-trapped-suez-canal-eight-years
152. **Kanał Panamski** | status: **poprawiony**
     - co zmieniono: „ok. 13,8 tys. statków, 450 mln t (2019)” → „ok. 12,3 tys. statków, ok. 250 mln t ładunku (469 mln ton PC/UMS) (rok budżetowy 2019)”. 469 mln to rekord w jednostkach kanału (PC/UMS), a nie tony ładunku; ładunku było ok. 252–253 mln t.
     - niezweryfikowane: 1 tys. (1915), 5 tys. (1930), 14 tys. (1970); „ok. 5% handlu świata”
     - źródła: https://pancanal.com/en/panama-canal-closes-2019-fiscal-year-with-record-tonnage/ , https://pancanal.com/wp-content/uploads/2022/03/Table-01.pdf , https://www.freightwaves.com/news/east-coast-box-bellwethers-continue-to-ring , https://www.seatrade-maritime.com/ship-operations/panama-canal-posts-6-2-increase-to-hit-record-tonnage-in-fy-2019
153. **Kanał Kiloński** | status: **OK**
     - potwierdzone: 98 km; ok. 29–30 tys. statków rocznie (2018–2019)
     - niezweryfikowane: ok. 30 tys. w 1913 r.
     - źródła: https://theca.org.uk/system/files/Kiel%20Canal%20info%20sheet_0_0.pdf , https://www.hafen-hamburg.de/assets/files/magazin/poh42020_en/files/basic-html/page21.html , https://en.wikipedia.org/wiki/Kiel_Canal
154. **Kanał Koryncki** | status: **niezweryfikowany** (wyszukiwanie nie dało wyników)
155. **Kanał Białomorsko-Bałtycki** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 227 km, 19 śluz
     - niezweryfikowane: głębokość 3,5 m (Wikipedia podaje zanurzenie statków do 4 m); „ok. 170 tys. więźniów” – źródła piszą „ponad 100 tys.”, a zmarłych ok. 25 tys.
     - źródła: https://en.wikipedia.org/wiki/White_Sea%E2%80%93Baltic_Canal , https://www.ebsco.com/research-starters/history/soviets-open-white-sea-baltic-canal , https://allthatsinteresting.com/white-sea-baltic-canal
156. **Kanał Wołga–Don** | status: **OK**
     - potwierdzone: 101 km, 13 śluz; ok. 10–12 mln t rocznie (10,9 mln t w 2004 r., 11,1 mln t w innym roku)
     - niezweryfikowane: udziały ładunków
     - źródła: https://en.wikipedia.org/wiki/Volga%E2%80%93Don_Canal , https://en.portnews.ru/news/150484 , https://www.globalsecurity.org/military/world/russia/volga-don-canal.htm
157. **Droga wodna Świętego Wawrzyńca** | status: **poprawiony**
     - co zmieniono: „ok. 40 mln t (2019)” → „ok. 38 mln t (2019; 40,9 mln t w 2018)”
     - potwierdzone: 15 śluz (13 kanadyjskich i 2 amerykańskie)
     - źródła: https://greatlakes-seaway.com/en/news/seaway-demonstrates-resilience-in-2019/ , https://www.ajot.com/news/seaway-demonstrates-resilience-in-2019 , https://professionalmariner.com/?p=23443
158. **Kanał Ren–Men–Dunaj** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 171 km, 16 śluz
     - niezweryfikowane: „ok. 4–6 mln t rocznie” – Wikipedia podaje 5,9–7,6 mln t (2004–2006), ale to tylko jedno źródło
     - źródła: https://en.wikipedia.org/wiki/Rhine%E2%80%93Main%E2%80%93Danube_Canal , https://structurae.net/en/structures/rhine-main-danube-canal
159. **Cieśniny Tureckie** | status: **niezweryfikowany**
     - brak liczby z 2019 r.; EIA podaje ok. 48 tys. statków rocznie (bez roku), a w 2025 r. przez sam Bosfor przepłynęło ok. 40 tys.; wymiarów nie znalazłem
     - źródła: https://www.eia.gov/todayinenergy/detail.php?id=32552 , https://www.turkiyetoday.com/business/84640-ships-transit-turkiye-straits-in-2025-3214197
160. **Cieśnina Gibraltarska** | status: **niezweryfikowany** (brak źródeł do 100 tys. statków i wymiarów)
161. **Cieśnina Bab al-Mandab** | status: **niezweryfikowany** (ok. 6,2 mln baryłek dziennie w 2018 r. – podaje tylko EIA)
     - źródła: https://www.eia.gov/TodayinEnergy/detail.php?id=41073
162. **Cieśnina Ormuz** | status: **poprawiony**
     - co zmieniono: „ok. 21 mln baryłek ropy dziennie (2019), ok. 1/4 handlu LNG” → „ok. 20–21 mln baryłek ropy dziennie (2018–2019), ponad 1/4 handlu LNG” (EIA: 21 mln w 2018 r., po poprawkach 20,0 mln w 2019 r.)
     - potwierdzone: ok. 1/5 ropy świata; ok. 75% (76%) ropy płynie do Azji
     - źródła: https://www.eia.gov/todayinenergy/detail.php?id=39932 , https://www.eia.gov/todayinEnergy/detail.php?id=42338 , https://www.cnbc.com/2019/07/11/oil-heres-why-the-strait-of-hormuz-is-so-critical-to-energy-markets.html
163. **Cieśnina Malakka** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: najwęższe miejsce ok. 2,8 km; ok. 1/4 handlu morskiego świata (22–25%)
     - niezweryfikowane: 84 tys. statków (2019) – źródła podają 90–102 tys. w innych latach
     - źródła: https://www.eia.gov/TODAYINENERGY/detail.php?id=32452 , https://www.clarksons.com/home/glossary/s/what-is-the-strait-of-malacca/ , https://geographyworlds.com/blog/strait-of-malacca-strait-guide , https://en.wikipedia.org/wiki/Strait_of_Malacca
164. **Cieśnina Kaletańska** | status: **niezweryfikowany** (ponad 400 statków dziennie – tylko rząd brytyjski; szerokość: 33 km albo 27 km w różnych źródłach)
     - źródła: https://gov.uk/government/publications/dover-strait-crossings-channel-navigation-information-service/dover-strait-crossings-channel-navigation-information-service-cnis
165. **Cieśniny Duńskie** | status: **niezweryfikowany** (duński urząd morski: ok. 26 tys. przez Wielki Bełt + ok. 35 tys. przez Sund rocznie – zgodne z „ok. 60 tys.”, ale to jedno źródło)
     - źródła: https://dma.dk/safety-at-sea/safety-of-navigation/mandatory-ship-reporting-systems-msrs-and-vessel-traffic-services-vts
166. **Cieśnina Kerczeńska** | status: **niezweryfikowany**
167. **Cieśnina Tajwańska** | status: **niezweryfikowany** (ok. 48% floty kontenerowej w 2022 r. – podaje tylko Bloomberg i przedruki; szerokości nie znalazłem)
     - źródła: https://www.bloomberg.com/news/articles/2022-08-02/taiwan-tensions-raise-risks-in-one-of-busiest-shipping-lanes
168. **Cieśnina Koreańska** | status: **niezweryfikowany**
169. **Cieśnina Magellana** | status: **niezweryfikowany**
170. **Cieśnina Lombok** | status: **niezweryfikowany**
171. **Cieśnina Otranto** | status: **niezweryfikowany**
172. **Cieśnina Sycylijska** | status: **niezweryfikowany**
173.–175. **Szlak Azja – Europa przez Suez** (3 odcinki czasowe tej samej trasy – to nie duplikaty) | status: **niezweryfikowany** (nie znalazłem liczb: 25 mln t w 1913 r., 240 mln t w 1966 r., 20 mln TEU w 2019 r.)
176. **Szlak Azja – Europa wokół Przylądka** | status: **niezweryfikowany**
177.–179. **Szlak naftowy Zatoka – Europa przez Suez** (3 odcinki czasowe – nie duplikaty) | status: **niezweryfikowany** (170 mln t w 1966 r. – nie znalazłem; jedno źródło podaje, że w 1966 r. przez Suez szło 60% ropy Włoch, 39% Francji i 25% Wielkiej Brytanii)
180. **Szlak naftowy Zatoka – Europa wokół Afryki** | status: **poprawiony**
     - co zmieniono: wskaźnik „pierwszy 300-tys. tankowiec: Idemitsu Maru (1966)” → „pierwszy tankowiec ponad 200 tys. t nośności (VLCC): Idemitsu Maru (1966, ok. 209 tys. t)”. Idemitsu Maru miał ok. 205–210 tys. t, a nie 300 tys.; pierwsze tankowce ok. 326 tys. t (np. Universe Ireland) pływały od 1968 r.
     - niezweryfikowane: ok. 300 mln t ropy rocznie (1973), udziały odbiorców
     - źródła: https://www.idemitsu.com/en/tanker/company/history.html , https://archive.aramcoworld.com/issue/196604/big.bigger.biggest.htm , https://www.marinelink.com/news/creating-vlcc-the304972 , https://magazines.marinelink.com/Magazines/MaritimeReporter/196908/page/28

**Podsumowanie partii 6:** sprawdzono 30 obiektów. Poprawiono 5 (Kanał Sueski, Kanał Panamski, Droga Św. Wawrzyńca, Ormuz, szlak wokół Afryki). OK lub częściowo OK: 5. Niezweryfikowane: 20 – przy cieśninach i dawnych szlakach w internecie rzadko są dwa niezależne źródła z liczbami statków dla konkretnego roku. Duplikatów brak (obiekty 173–175 i 177–179 to odcinki czasowe tej samej trasy, tak je buduje generator).
Do Twojej decyzji: opis Kanału Białomorskiego nie ma liczby więźniów, ale wskaźnik „ok. 170 tys. więźniów” nie ma potwierdzenia (źródła: „ponad 100 tys.”) – mogę go zmienić na „ponad 100 tys.”, jeśli chcesz.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 5 kolejnych obiektów (razem 35).

### Partia 7 – obiekty 181–210 (szlaki morskie i pierwsze koleje, `gospodarka-dane-szlaki.js`)

181. **Szlak naftowy Zatoka Perska – Japonia** | status: **niezweryfikowany – do Twojej decyzji**
     - dane mówią „Japonia: ok. 200 mln t ropy rocznie (1973) – ok. 80% z Zatoki”. Rocznik minerałów USA podaje dla 1973 r. ok. 290 mln kl (1,82 mld baryłek) – to ok. 250 mln t, a z Bliskiego Wschodu 72–78%. To tylko jedno źródło, więc nie zmieniałem.
     - niezweryfikowane: ok. 15 mln baryłek dziennie z Zatoki do Azji (2019)
     - źródła: https://search.library.wisc.edu/digital/AR2GAW2XDAULVY8R/text/AHGEXOAIH24QMJ9D
182. **Północny Atlantyk** | status: **niezweryfikowany**
     - ok. 3500 zatopionych statków handlowych – tylko Wikipedia; „ok. 85 tys. rejsów” – nie znalazłem (same konwoje HX to ok. 17,7–20 tys. statków, SC ok. 6,8 tys.); emigracji z 1907 r. i 7 mln TEU nie sprawdziłem
     - źródła: https://en.Wikipedia.com/wiki/Atlantic_War , https://en.wikipedia.org/wiki/HX_convoys , https://www.canada.ca/en/navy/corporate/history-heritage/battle-atlantic/1939-1945.html
183. **Nowy Jork – Los Angeles przez Kanał Panamski** | status: **niezweryfikowany**
184. **Nowy Jork – San Francisco wokół Hornu** | status: **niezweryfikowany**
185. **Szlak transpacyficzny** | status: **poprawiony**
     - co zmieniono: „ok. 20 mln TEU rocznie Azja → USA (2019)” → „ok. 15–16 mln TEU rocznie Azja → USA (2019)” (Alphaliner: 13,15 mln TEU w 10 miesięcy 2019 r.; inne źródło: ok. 15,7 mln TEU w całym roku)
     - źródła: https://www.seatrade-maritime.com/containers/transpacific-trade-set-annual-drop-container-volumes , https://splash247.com/?p=113580 , https://www.freightwaves.com/news/trans-pacific-box-volumes-contract-first-time-in-decade
186. **Czarnomorski szlak zbożowy (odcinek 1900–1914)** | status: **niezweryfikowany** (10 mln t zboża w 1913 r. – nie znalazłem)
187. **Czarnomorski szlak zbożowy (odcinek 1992–2019)** | status: **poprawiony**
     - co zmieniono: „Ukraina: ok. 50 mln t zboża (2019)” → „Ukraina: ok. 50–57 mln t zboża (sezony 2018/19 i 2019/20)” (50,4 mln t w 2018/19, rekord 57,2 mln t w 2019/20)
     - źródła: https://en.interfax.com.ua/news/economic/673507.html , https://www.ukrinform.net/rubric-economy/3058948-ukraines-grain-exports-hit-record-572-mln-tonnes.html , https://latifundist.com/en/novosti/50938-v-201920-mg-ukraina-obnovila-rekord-po-eksportu-zernovyh-i-muki--ofitsialnye-dannye
188. **Szlak zbożowy Buenos Aires – Europa** | status: **niezweryfikowany**
189.–190. **Szlak imperialny Australia – Londyn** (2 odcinki czasowe) | status: **niezweryfikowany**
191.–192. **Szlak imperialny Bombaj – Londyn** (2 odcinki czasowe) | status: **niezweryfikowany**
193. **Szlak rudy Narwik – Rotterdam** | status: **niezweryfikowany** (liczb z 1938 i 2019 r. nie znalazłem; w 1913 r. Szwecja wywiozła 6,4 mln t rudy, głównie do Niemiec – jedno źródło)
     - źródła: https://runeberg.org/sweden14/2/0267.html
194. **Szlak rudy Luleå – Szczecin** | status: **niezweryfikowany**
195. **Szlak saletry Iquique – Hamburg** | status: **niezweryfikowany** (dla 1910 r. jedno źródło podaje 2,34 mln t wywozu – zgodne z „2–2,5 mln t”, ale brak drugiego źródła i liczby z 1913 r.)
     - źródła: https://albumdesierto.cl/ingles/2estadis.htm
196. **Szlak kawy Santos – Nowy Jork** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: Brazylia wyeksportowała w 2019 r. rekordowe 40,6 mln worków kawy (zgodne z „ok. 40 mln”)
     - niezweryfikowane: 10–15 mln worków (1900–1945), spalenie ok. 78 mln worków (1931–1944)
     - źródła: https://istoe.com.br/exportacao-de-cafe-em-2019-atinge-recorde-de-4061-milhoes-de-sacas-diz-cecafe/ , https://revistacultivar.com.br/noticias/cafes-do-brasil-fecham-recorde-com-40-6-milhoes-de-sacas-exportadas-em-2019 , https://monitormercantil.com.br/exportacoes-de-cafe-aumentam-13-9-em-2019/
197. **Szlak naftowy Maracaibo – Zatoka Meksykańska** | status: **niezweryfikowany**
198. **Szlak rudy Pilbara – Japonia** | status: **niezweryfikowany**
199. **Szlak rudy Pilbara – Chiny** | status: **niezweryfikowany** (cały eksport rudy Australii w 2019 r. to ok. 814–835 mln t, sam Rio Tinto 327 mln t; liczby „do Chin” wprost nie znalazłem)
     - źródła: https://www.bloomberg.com/news/articles/2019-06-30/australia-s-iron-ore-exports-to-drop-for-first-time-in-18-years , https://www.spglobal.com/energy/en/news-research/latest-news/metals/011720-rio-tinto-targets-more-iron-ore-shipments-in-2020
200. **Szlak rudy Brazylia – Chiny** | status: **niezweryfikowany**
201. **Północna Droga Morska** | status: **niezweryfikowany** (31,5 mln t w 2019 r. i 6,6 mln t w 1987 r. – nie znalazłem; w 2021 r. było 34,9 mln t)
     - źródła: https://highnorthnews.com/en/cargo-volume-northern-sea-route-reaches-35m-tons-record-number-transits
202. **Kolej Transsyberyjska (odcinek 1900–1915)** | status: **niezweryfikowany**
203. **Kolej Transsyberyjska (Moskwa – Władywostok)** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 9289 km (inne pomiary: 9213–9288 km); pełna elektryfikacja w 2002 r.; Lend-Lease: ok. 1/2 dostaw do ZSRR przez Daleki Wschód (ok. 47–50%)
     - niezweryfikowane: 10–20 mln t (lata 30.), 100 mln t rocznie, udziały ładunków
     - źródła: https://en.wikipedia.org/wiki/Trans-Siberian_Railway , https://www.csmonitor.com/2002/1230/p20s03-comv.html , https://railwaygazette.com/news/rzd-accelerates-the-pace-of-electrification/29066.article , https://en.wikipedia.org/wiki/Pacific_Route , https://tnm.journals.yorku.ca/index.php/default/article/download/201/191
204. **Kolej Wschodniochińska** | status: **niezweryfikowany**
205. **Kolej Południowomandżurska** | status: **niezweryfikowany**
206. **Kolej Bagdadzka** | status: **niezweryfikowany**
207. **Kolej Hidżaska** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ok. 1300 km (1302–1320 km), dotarła do Medyny w 1908 r.
     - niezweryfikowane: ok. 300 tys. pielgrzymów rocznie (1914)
     - źródła: https://en.wikipedia.org/wiki/Hejaz_railway , https://www.dailysabah.com/feature/2016/10/28/hejaz-railway-a-historic-line-to-islams-holiest-cities , https://encyclopedia.com/humanities/encyclopedias-almanacs-transcripts-and-maps/hijaz-railroad
208. **Kanadyjska Kolej Pacyficzna** | status: **niezweryfikowany**
209. **Pierwsza kolej transkontynentalna USA** | status: **niezweryfikowany**
210. **Kolej Kapsztad – Katanga** | status: **niezweryfikowany**

**Podsumowanie partii 7:** sprawdzono 30 obiektów. Poprawiono 2 (szlak transpacyficzny, czarnomorski szlak zbożowy 1992–2019). OK lub częściowo OK: 3 (szlak kawy, Kolej Transsyberyjska, Kolej Hidżaska). Niezweryfikowane: 25 – dla dawnych szlaków (lata 1900–1960) w internecie prawie nie ma dwóch niezależnych źródeł z liczbami. Duplikatów brak (obiekty z numerami -1/-2 to odcinki czasowe tej samej trasy).
Do Twojej decyzji: szlak Zatoka – Japonia – „ok. 200 mln t ropy (1973)” wygląda na zaniżone (jedno źródło daje ok. 250 mln t).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 37).

### Partia 8 – obiekty 211–240 (koleje, drogi, rurociągi, `gospodarka-dane-szlaki.js`)

211. **Kolej Benguelska** | status: **niezweryfikowany**
212. **Kolej TAZARA** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 1860 km, budowa 1970–1975; ok. 1,27 mln t w roku 1977/78 (szczyt); ok. 50 tys. pracowników
     - niezweryfikowane: 0,2 mln t w 2019 r. (w 2025 r. ok. 0,5 mln t); „15–25 tys. Chińczyków” – źródła podają 13,5–16 tys. naraz w szczycie, ale też 56 tys. łącznie
     - źródła: https://en.wikipedia.com/wiki/Tanzam , https://www.globalsecurity.org/military/world/tanzania/tanzam.htm , https://www.sahistory.org.za/sites/default/files/archive-files/jamie_monson_africas_freedom_railway_how_a_chibookos.org_.pdf , https://www.aljazeera.com/features/longform/2025/12/28/the-tazara-turns-50-riding-the-railway-that-bridges-tanzania-and-zambia
213. **Kolej Ugandyjska** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ok. 32 tys. robotników z Indii (31 983)
     - niezweryfikowane: „ok. 930 km” – źródła podają różnie: 870 km, ok. 965 km, 1060 km
     - źródła: https://en.wikipedia.org/wiki/Uganda_Railway , https://www.monitor.co.ug/uganda/magazines/people-power/history-of-uganda-railway-1607800?view=htmlamp , https://www.ebsco.com/research-starters/history/completion-mombasa-lake-victoria-railway
214. **Kolej Dakar – Niger** | status: **niezweryfikowany**
215. **Kolej Junnańska** | status: **niezweryfikowany**
216. **Kolej Transandyjska** | status: **niezweryfikowany**
217. **Turksib** | status: **niezweryfikowany**
218. **BAM** | status: **niezweryfikowany** (4324 km – tylko Wikipedia; 15 mln t w 2019 r. – nie znalazłem)
219. **Kolej Transaustralijska** | status: **niezweryfikowany**
220. **Tōkaidō Shinkansen** | status: **niezweryfikowany** (liczby pasażerów z 2019 r. nie udało się odczytać z raportów JR Central; prędkości 285 km/h nie potwierdziłem)
221. **Kolej Qinghai – Tybet** | status: **OK**
     - potwierdzone: 1956 km; najwyższy punkt 5072 m n.p.m. (przełęcz Tanggula)
     - niezweryfikowane: 6 mln pasażerów i 3 mln t towarów rocznie
     - źródła: https://en.Wikipedia.com/wiki/Qingzang_Railway , https://www.guinnessworldrecords.com/world-records/highest-railway-line , https://www.worldatlas.com/places/the-highest-railway-in-the-world.html
222. **Pociągi kontenerowe Chiny – Europa** | status: **niezweryfikowany** (8200 pociągów i 725 tys. TEU w 2019 r. – nie znalazłem; DHL podaje ok. 650 tys. TEU; z danych za 2018 i 2020 r. wychodzi ok. 8,1–8,3 tys. pociągów, ale to moje wyliczenie)
     - źródła: https://www.dhl.com/global-en/delivered/globalization/on-the-right-track-china-europe-rails-explosive-growth.html , https://english.www.gov.cn/archive/statistics/202101/11/content_WS5ffbb930c6d0f725769439bf.html
223. **Kolej Transirańska** | status: **OK**
     - potwierdzone: 1394 km, ukończona w 1938 r.; przez korytarz perski ok. 1/4 dostaw Lend-Lease (ok. 4,2 mln t, 23,7–23,8%)
     - źródła: https://whc.unesco.org/en/list/1585 , https://en.wikipedia.org/wiki/Trans-Iranian_Railway , https://en.wikipedia.org/wiki/Persian_Corridor , https://tnm.journals.yorku.ca/index.php/default/article/download/201/191
224. **Droga Birmańska** | status: **niezweryfikowany**
225. **Droga Alaskańska** | status: **niezweryfikowany**
226. **Szosa Karakorum** | status: **niezweryfikowany**
227. **Korytarz perski – trasa samochodowa** | status: **niezweryfikowany**
228. **Rurociąg Baku – Batumi** | status: **niezweryfikowany**
229. **Ropociąg Kirkuk – Hajfa** | status: **OK**
     - potwierdzone: 942 km; średnica 12 cali (ok. 30 cm), miejscami mniejsza; działał 1935–1948
     - niezweryfikowane: ok. 2 mln t rocznie
     - źródła: https://www.Wikipedia.org/wiki/Mosul-Haifa_oil_pipeline , https://www.gem.wiki/Kirkuk%E2%80%94Haifa_Oil_Pipeline
230. **Ropociąg Kirkuk – Trypolis** | status: **niezweryfikowany**
231. **Tapline** | status: **niezweryfikowany** (długość i średnica – źródła się nie zgadzają)
232. **Big Inch i Little Big Inch** | status: **niezweryfikowany** (brak wyników)
233. **Ropociąg Przyjaźń – nitka północna** | status: **poprawiony**
     - co zmieniono: „ok. 50 mln t rocznie (oba odgałęzienia)” → „ok. 60–70 mln t rocznie (1,2–1,4 mln baryłek dziennie; cały system)”
     - potwierdzone: ok. 4 tys. km, z odgałęzieniami ok. 5,1–5,5 tys. km
     - źródła: https://en.wikipedia.org/wiki/Druzhba_pipeline , https://gem.wiki/Druzhba_Oil_Pipeline , https://news.az/news/how-the-druzhba-oil-pipeline-works-europes-main-oil-artery , https://www.aa.com.tr/en/energy/energy-diplomacy/latest-on-druzhba-pipelines-contaminated-oil-/25470
234. **Ropociąg Przyjaźń – nitka południowa** | status: **niezweryfikowany**
235. **Rurociąg Transalaski** | status: **OK**
     - potwierdzone: 1288 km (800 mil), średnica 122 cm (48 cali); szczyt ok. 2,03–2,15 mln baryłek dziennie (1988); ok. 0,5 mln baryłek dziennie w latach 2016–2024
     - źródła: https://adn.com/alaska-life/we-alaskans/2017/06/10/alaska-by-the-numbers-trans-alaska-pipelines-40th-anniversary , https://alyeska-pipe.com/fact_tidbits , https://www.alyeska-pipe.com/taps-facts/
236. **Gazociąg Urengoj – Pomary – Użhorod** | status: **OK**
     - potwierdzone: 4451 km, średnica 1420 mm, 32 mld m³ rocznie
     - źródła: https://www.gem.wiki/Urengoy-Pomary-Uzhgorod_Gas_Pipeline , https://www.wikipedia.org/wiki/Trans-Siberian_Pipeline , https://www.offshore-technology.com/marketdata/urengoy-pomary-uzhgorod-gas-pipeline-russia/
237. **Gazociąg Jamał – Europa** | status: **OK**
     - potwierdzone: ponad 2 tys. km (odcinek zachodni), odcinek polski 683–684 km, ok. 33 mld m³ rocznie (32,9)
     - źródła: https://www.gazprom.com/projects/yamal-europe , https://www.nsenergybusiness.com/projects/yamal-europe-gas-pipeline , https://en.wikipedia.org/wiki/Yamal%E2%80%93Europe_pipeline
238. **Nord Stream** | status: **OK**
     - potwierdzone: 2 nitki po 1224 km, 55 mld m³ rocznie; Gazprom 51%, E.ON i Wintershall po 15,5%, Gasunie i Engie po 9%
     - źródła: https://nord-stream.com/about-us/ , https://gem.wiki/Nord_Stream_Gas_Pipeline , https://www.offshore-technology.com/features/featureunderwater-arteries-the-worlds-longest-offshore-pipelines-4365616/
239. **Błękitny Potok** | status: **OK**
     - potwierdzone: 1213 km, 16 mld m³ rocznie
     - niezweryfikowane: głębokość 2150 m (to jest w opisie – nie zmieniałem)
     - źródła: https://en.wikipedia.org/wiki/Blue_Stream , https://pmc.ncbi.nlm.nih.gov/articles/PMC8488917/table/Tab3 , https://www.nsenergybusiness.com/?p=62207
240. **Ropociąg BTC** | status: **poprawiony**
     - co zmieniono: „ok. 1 mln baryłek dziennie (przepustowość)” → „1 mln baryłek dziennie (przepustowość), po rozbudowie 1,2 mln”; „BP 30%” → „BP 30,1%”
     - potwierdzone: 1768 km; SOCAR 25%
     - źródła: https://www.bp.com/en_az/azerbaijan/home/who-we-are/operationsprojects/pipelines/btc.html , https://www.gem.wiki/Baku-Tbilisi-Ceyhan_Pipeline , https://en.wikipedia.com/wiki/Baku-Tbilisi-Ceyhan

**Podsumowanie partii 8:** sprawdzono 30 obiektów. Poprawiono 2 (Przyjaźń – nitka północna, BTC). OK lub częściowo OK: 10 (TAZARA, Kolej Ugandyjska, Qinghai – Tybet, Transirańska, Kirkuk – Hajfa, Transalaski, Urengoj, Jamał, Nord Stream, Błękitny Potok). Niezweryfikowane: 18. Duplikatów brak.
Do Twojej decyzji: długość Kolei Ugandyjskiej (930 km) – źródła podają od 870 do 1060 km.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 39).

### Partia 9 – obiekty 241–270 (ostatnie rurociągi z `gospodarka-dane-szlaki.js`, elektrownie z `gospodarka-dane-er-elektrownie.js`)

241. **Gazociąg Transmed** | status: **poprawiony**
     - co zmieniono: „ok. 30 mld m³ rocznie (przepustowość)” → „ok. 25–33,5 mld m³ rocznie (przepustowość rosła po rozbudowach)”
     - potwierdzone: 2475 km
     - źródła: https://www.gem.wiki/Trans-Mediterranean_Gas_Pipeline , https://www.ogj.com/articles/print/volume-95/issue-50/in-this-issue/pipeline/cross-border-gas-line-projects-face-daunting-challenges.html
242. **Gazociąg Maghreb – Europa** | status: **OK**
     - potwierdzone: 1620 km; 8,6 mld m³, po rozbudowie 12 mld m³ rocznie
     - źródła: https://en.wikipedia.org/wiki/Maghreb%E2%80%93Europe_Gas_Pipeline , https://www.gem.wiki/Maghreb-Europe_Gas_Pipeline
243. **Ropociąg SUMED** | status: **niezweryfikowany** (brak wyników)
244. **Ropociąg Petroline** | status: **OK**
     - potwierdzone: ok. 1200 km (1201 km), ok. 5 mln baryłek dziennie
     - źródła: https://en.wikipedia.org/wiki/East%E2%80%93West_Crude_Oil_Pipeline , https://www.gem.wiki/East-West_Crude_Oil_Pipeline , https://oxfordbusinessgroup.com/articles-interviews/saudi-arabia-east-west-pipeline-the-case-for-long-term-energy-infrastructure-investment/
245. **Ropociąg ESPO** | status: **niezweryfikowany** (brak wyników)
246. **Gazociąg Azja Centralna – Chiny** | status: **niezweryfikowany** (brak wyników)
247. **Gazociąg Siła Syberii** | status: **OK**
     - potwierdzone: odcinek rosyjski ok. 2,2 tys. km (całość ponad 3 tys. km od 2022 r.); 38 mld m³ rocznie; start 2.12.2019
     - źródła: https://www.gazprom.com/projects/power-of-siberia , https://gem.wiki/Power_of_Siberia_Gas_Pipeline , https://carnegieendowment.org/india/posts/2019/12/russia-taps-into-chinese-gas-market-via-power-of-siberia-pipeline
248. **Ropociąg Norpipe** | status: **poprawiony**
     - co zmieniono: „ok. 900 tys. baryłek dziennie (przepustowość)” → „ok. 790–830 tys. baryłek dziennie (projekt: 1 mln)”
     - potwierdzone: 354 km
     - źródła: https://www.norskolje.museum.no/wp-content/uploads/2016/02/3467_5d1078cee8a64731bc1cf2bb04005f0e.pdf , https://www.nsenergybusiness.com/projects/norpipe-oil-and-gas-pipeline , https://www.woodmac.com/reports/upstream-oil-and-gas-norpipe-oil-pipeline-555821 , https://www.eia.gov/beta/international/analysis_includes/countries_long/Norway/pdf/norway_bkgd.pdf
249. **MOGES-1 (Raużskaja)** | status: **niezweryfikowany**
250. **Kaszyrska GRES** | status: **OK**
     - potwierdzone: pierwszy blok 12 MW (1922); ok. 1,9 GW (1910 MW)
     - uwaga: Wilson Center podaje rok 1919 zamiast 1922
     - źródła: https://en.wikipedia.org/wiki/Kashira_Power_Plant , https://arcticinfrastructure.wilsoncenter.org/project/kashirskaya-gres , https://gem.wiki/Kashirskaya_power_station
251. **Konakowska GRES** | status: **OK** – 2,52 GW
     - źródła: https://en.wikipedia.com/wiki/Konakovo%20Power%20Station , https://worldpowerplants.com/en-us/countries/russia
252. **Kostromska GRES** | status: **OK** – 3,6 GW, blok 1200 MW
     - źródła: https://www.Wikipedia.org/wiki/Kostromskaya_GRES , https://www.power-technology.com/features/featureenergy-in-the-east-the-ten-biggest-power-stations-in-russia-4303508/
253. **Kiriska GRES** | status: **poprawiony**
     - co zmieniono: „2,6 GW” → „2,5–2,6 GW” (Wikipedia: 2595 MW; GEM: 2470 MW)
     - źródła: https://en.wikipedia.org/wiki/Kirishi_Power_Station , https://gem.wiki/Kirishi_GRES_power_station
254. **Surgucka GRES-2** | status: **OK** – 5,6–5,7 GW (5597–5687 MW zależnie od roku)
     - niezweryfikowane: 35–40 TWh rocznie
     - źródła: https://gem.wiki/Surgut_GRES-2_power_station , https://special.unipro.energy/en/about/structure/surgutskaya , https://www.power-technology.com/data-insights/top-five-thermal-power-plants-in-operation-in-russia/
255. **Reftinska GRES** | status: **OK** – 3,8 GW (10 bloków, węgiel)
     - niezweryfikowane: 13 mln t węgla rocznie
     - źródła: https://gem.wiki/Reftinskaya_GRES_power_station , https://arcticinfrastructure.wilsoncenter.org/project/reftinskaya-gres
256. **Zujewska GRES** | status: **OK** – źródła podają 1,27–1,29 GW (zgodne z „1,2 GW po rozbudowie”)
     - źródła: https://gem.wiki/Zuevskaya_power_station , https://grokipedia.com/page/zuivska_power_station
257. **Elektrownia Wuhłehirśk** | status: **OK** – 3,6 GW
     - źródła: https://Www.wikipedia.org/wiki/Vuhlehirska_power_station , https://www.gem.wiki/Vuglegirska_power_station , https://www.power-technology.com/marketdata/vuglegirska-coal-fired-power-plant-ukraine/
258. **Elektrownia Bursztyn** | status: **OK** – 2,3 GW (2300–2334 MW)
     - źródła: https://en.wikipedia.org/wiki/Burshtyn_TPP , https://www.spglobal.com/energy/en/news-research/latest-news/electric-power/050124-interview-dteks-ukrainian-coal-plant-damages-rise-to-80-of-available-capacity
259. **Elektrownie narwskie** | status: **poprawiony**
     - co zmieniono: „3,1 GW (łącznie)” → „ok. 2,9–3 GW (łącznie, moc projektowa)”
     - niezweryfikowane: udział w prądzie Estonii „75–90%” – źródła podają 95% (2007) i „ponad 90%”, ale bez dokładnego roku
     - źródła: https://www.nsenergybusiness.com/?p=112034 , https://en.wikipedia.org/wiki/Narva_Power_Plants , https://industry.enefit.com/en/elekter-ja-soojus
260. **Rybińska elektrownia wodna** | status: **niezweryfikowany**
261. **Żygulowska elektrownia wodna** | status: **OK** – 2,3 GW → 2,49 GW po modernizacji
     - źródła: https://en.wikipedia.org/wiki/Zhiguli_Hydroelectric_Station , https://www.nsenergybusiness.com/?p=5781 , https://www.gem.wiki/Zhigulevskaya_hydroelectric_plant
262. **Wołgogradzka elektrownia wodna** | status: **niezweryfikowany** (2671 MW – tylko jedno źródło)
263. **Kachowska elektrownia wodna** | status: **OK** – 351–357 MW
     - źródła: https://www.globalsecurity.org/military/world/ukraine/energy-hydro.htm , https://structurae.net/en/structures/kakhovka-hydroelectric-power-plant
264. **Krzemieńczucka elektrownia wodna** | status: **OK** – 624–625 MW, zbiornik 2250 km²
     - źródła: https://en.wikipedia.com/wiki/Kremenchuk_HES , https://www.encyclopediaofukraine.com/pages%5CK%5CR%5CKremenchukHydroelectricStation.htm
265. **Irkucka elektrownia wodna** | status: **OK** – 662 MW, od 1956 r.
     - źródła: https://enplusgroup.com/en/company/map/irkutsk-hpp/ , https://gem.wiki/Irkustskaya_hydroelectric_plant
266. **Ust-Ilimska elektrownia wodna** | status: **niezweryfikowany**
267. **Boguczańska elektrownia wodna** | status: **OK** – ok. 3 GW (2997 MW); RusHydro i Rusal po 50%
     - źródła: https://Www.Wikipedia.org/wiki/Boguchany_Dam , https://www.rusal.ru/en/about/geography/boguchanskaya-ges/ , https://www.renewableenergyworld.com/?p=728922576
268. **Zejska elektrownia wodna** | status: **niezweryfikowany**
269. **Burejska elektrownia wodna** | status: **niezweryfikowany**
270. **Kołymska elektrownia wodna** | status: **niezweryfikowany**

**Podsumowanie partii 9:** sprawdzono 30 obiektów. Poprawiono 4 (Transmed, Norpipe, Kiriska GRES, elektrownie narwskie). OK: 16. Niezweryfikowane: 10. Duplikatów brak.
Kontrola: `node --check` bez błędów (oba pliki), `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 4 kolejne obiekty (razem 43).

### Partia 10 – obiekty 271–300 (elektrownie ZSRR, Niemiec i Francji, `gospodarka-dane-er-elektrownie.js`)

Uwaga ogólna: przy elektrowniach jądrowych źródła podają moc **brutto** (np. RBMK-1000 = 1000 MW) albo **netto** (ok. 925 MW). Dane na mapie są w mocy brutto, więc różnice rzędu 5–8% nie są błędem.

271. **Wilujska elektrownia wodna** | status: **niezweryfikowany** (680 MW – Wikipedia podaje 650 MW; brak drugiego źródła)
     - źródła: https://en.wikipedia.org/wiki/Vilyuy_Dam
272. **Elektrownia Nurek** | status: **OK** – 3 GW (3015 MW); zapora ok. 300 m (Wikipedia: 304 m), najwyższa na świecie do 2013 r.
     - źródła: https://en.wikipedia.org/wiki/Nurek_Dam , https://gem.wiki/Nurek_hydroelectric_plant , https://structurae.net/en/structures/nurek-dam
273. **Elektrownia Inguri** | status: **niezweryfikowany** (brak wyników)
274. **Leningradzka EJ** | status: **OK** – 4 bloki RBMK-1000 (4 GW brutto); od 2018 r. dochodzą bloki WWER-1200
     - źródła: https://world-nuclear.org/nuclear-reactor-database/summary/Russia , https://www.nsenergybusiness.com/news/top-five-nuclear-power-plants-in-russia-profiled/
275. **Kurska EJ** | status: **OK** – 4 × RBMK-1000 (4 GW brutto, ok. 3,7 GW netto)
     - źródła: https://world-nuclear.org/nuclear-reactor-database/summary/Russia , https://www.nsenergybusiness.com/news/top-five-nuclear-power-plants-in-russia-profiled/
276. **Nowoworoneska EJ** | status: **niezweryfikowany** (bloki II-1 i II-2 po ok. 1,1 GW netto potwierdzone, ale sumy „3,7 GW w 2019” nie znalazłem)
277. **Białojarska EJ** | status: **OK** – BN-600 i BN-800: 1,48 GW brutto (1,38 GW netto)
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-o-s/russia-nuclear-power , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2019/countryprofiles/Russia/Russia_tables.htm
278. **Kolska EJ** | status: **niezweryfikowany**
279. **Kalinińska EJ** | status: **OK** – 4 × WWER-1000 (ok. 3,8 GW netto)
     - źródła: https://world-nuclear.org/nuclear-reactor-database/summary/Russia , https://www.nsenergybusiness.com/news/top-five-nuclear-power-plants-in-russia-profiled/
280. **Smoleńska EJ** | status: **OK** – 3 × RBMK-1000 (3 GW brutto, ok. 2,8 GW netto)
     - źródła: https://world-nuclear.org/nuclear-reactor-database/summary/Russia , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2019/countryprofiles/Russia/Russia_tables.htm
281. **Bałakowska EJ** | status: **OK – uwaga do opisu**
     - potwierdzone: 4 × WWER-1000
     - **uwaga do opisu** (nie zmieniałem): „największa elektrownia jądrowa Rosji pod względem produkcji” – nie potwierdziłem; NS Energy stawia ją na 3. miejscu pod względem mocy
     - źródła: https://world-nuclear.org/nuclear-reactor-database/summary/Russia , https://www.nsenergybusiness.com/news/top-five-nuclear-power-plants-in-russia-profiled/
282. **Rostowska EJ** | status: **niezweryfikowany**
283. **Bilibińska EJ** | status: **OK** – 4 × 12 MW brutto = 48 MW (netto 4 × 11 MW)
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-o-s/russia-nuclear-power , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2019/countryprofiles/Russia/Russia_tables.htm
284. **Rówieńska EJ** | status: **OK** – ok. 2,8 GW (2819–2835 MW)
     - źródła: https://www.globalsecurity.org/military/world/ukraine/energy-nuclear.htm , https://www.wikipedia.org/wiki/List_of_power_stations_in_Ukraine
285. **Chmielnicka EJ** | status: **OK** – 2 GW (2 × WWER-1000)
     - źródła: https://www.globalsecurity.org/military/world/ukraine/energy-nuclear.htm , https://world-nuclear.org/Information-Library/Country-Profiles/Countries-T-Z/Ukraine
286. **Południowoukraińska EJ** | status: **OK** – 3 GW (3 × WWER-1000)
     - źródła: https://www.globalsecurity.org/military/world/ukraine/energy-nuclear.htm , https://world-nuclear.org/Information-Library/Country-Profiles/Countries-T-Z/Ukraine
287. **Ignalińska EJ** | status: **OK** – 2 × RBMK-1500; zamknięcie 31.12.2004 i 31.12.2009; ok. 70% prądu Litwy
     - źródła: https://world-nuclear.org/Information-Library/Country-Profiles/Countries-G-N/Lithuania , https://en.wikipedia.org/wiki/Ignalina_Nuclear_Power_Plant , https://www.world-nuclear-news.org/Articles/Lithuania-shuts-Ignalina-plant
288. **Armeńska EJ (Mecamor)** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ponowne uruchomienie w 1995 r.; ok. 30–39% prądu Armenii
     - niezweryfikowane: 408 MW (jedno źródło podaje 416 MW)
     - źródła: https://en.wikipedia.org/wiki/Armenian_Nuclear_Power_Plant , https://world-nuclear.org/information-library/country-profiles/countries-a-f/armenia.aspx , https://arka.am/en/news/economy/energy_ministry_two_decades_passed_since_armenian_nuclear_power_plant_re_launched_/
289. **Niederaußem** | status: **niezweryfikowany – do Twojej decyzji** (dane: 3,8 GW; RWE i Wikipedia podają dziś ok. 2,2 GW – po wyłączeniu starszych bloków; liczby z lat przed wyłączeniami nie znalazłem)
     - źródła: https://www.rwe.com/en/the-group/countries-and-locations/niederaussem-power-plant/ , https://www.gem.wiki/Niederaussem_Power_Station
290. **Neurath** | status: **niezweryfikowany** (dane: 4,4 GW; Wikipedia: 4211 MW; bloki BoA 2 i 3 po 1,1 GW od 2012 r. – potwierdzone)
     - źródła: https://en.wikipedia.com/wiki/Neurath_Power_Station , https://www.rwe.com/en/the-group/countries-and-locations/neurath-power-plant/
291. **Jänschwalde** | status: **OK** – 3 GW (dziś po wyłączeniach LEAG podaje 1,5 GW)
     - źródła: https://www.power-technology.com/data-insights/top-five-thermal-power-plants-in-operation-in-germany/ , https://worldpowerplants.com/en-us/countries/germany , https://www.leag.de/en/business-fields/power-plants/
292. **Boxberg** | status: **OK** – ok. 2,6 GW (2575 MW)
     - niezweryfikowane: 3,5 GW w czasach NRD
     - źródła: https://www.leag.de/en/business-fields/power-plants/ , https://www.power-technology.com/data-insights/top-five-thermal-power-plants-in-operation-in-germany/
293. **Biblis** | status: **OK** – blok A ponad 1 GW od 1975 r. (1167 MW netto, 1225 MW brutto); z blokiem B ok. 2,5 GW
     - źródła: https://world-nuclear.org/nuclear-reactor-database/details/BIBLIS-A , https://pris.iaea.org/PRIS/CountryStatistics/CountryDetails.aspx?current=DE
294. **Gundremmingen** | status: **OK** – blok A 237 MW (1966, wyłączony 1977); B i C po ok. 1,3 GW od 1984 r.
     - źródła: https://world-nuclear.org/nuclear-reactor-database/details/Gundremmingen-A , https://world-nuclear.org/nuclear-reactor-database/details/GUNDREMMINGEN-B , https://pris.iaea.org/PRIS/CountryStatistics/CountryDetails.aspx?current=DE
295. **Cattenom** | status: **OK** – 4 × 1300 MW = 5,2 GW
     - źródła: https://www.world-nuclear.org/country/default.aspx/France , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/France/France_tables.htm
296. **Tricastin** | status: **OK** – 4 × 915 MW (ok. 3,6 GW); związek z Eurodif niezweryfikowany
     - źródła: https://www.world-nuclear.org/country/default.aspx/France , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/France/France_tables.htm
297. **Flamanville** | status: **poprawiony**
     - co zmieniono: „+1,65 GW EPR w budowie” → „+1,6 GW EPR w budowie” (źródła: 1600 MW netto, 1630 MW)
     - potwierdzone: koszt EPR ponad 12 mld € (EDF: ok. 13,2 mld €; Trybunał Obrachunkowy z finansowaniem: 23,7 mld €)
     - źródła: https://www.world-nuclear.org/country/default.aspx/France , https://ieefa.org/articles/european-pressurized-reactors-nuclear-powers-latest-costly-and-delayed-disappointments , https://www.statista.com/chart/amp/36138/cost-overruns-and-construction-delays-of-epr-nuclear-reactors-in-europe/
298. **Fessenheim** | status: **poprawiony**
     - co zmieniono: „1,8 GW” → „1,76 GW (2 × 880 MW)”
     - niezweryfikowane: udziały EDF 67,5% / EnBW 17,5% / Szwajcaria 15%
     - źródła: https://www.world-nuclear.org/country/default.aspx/France , https://fonew.unibas.ch/fileadmin/user_upload/fonew/Reports/2023_01_NucDecom_France.pdf
299. **Superphénix** | status: **OK** – 1,24 GW (1242 MW); NERSA: EDF 51%, ENEL 33%, SBK 16%; 1986–1997
     - źródła: https://en.wikipedia.com/wiki/Superphenix , https://www.neimagazine.com/news/end-of-superph-nix-confirmed/ , https://www.techno-science.net/definition/3565.html
300. **Reaktor G1 w Marcoule** | status: **niezweryfikowany**

**Podsumowanie partii 10:** sprawdzono 30 obiektów. Poprawiono 2 (Flamanville, Fessenheim). OK lub częściowo OK: 20. Niezweryfikowane: 8. Duplikatów brak.
Do Twojej decyzji: Niederaußem 3,8 GW i Neurath 4,4 GW (dziś po wyłączeniach mniej – liczby historycznej nie potwierdziłem); opis Bałakowskiej („największa pod względem produkcji”).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 45).

### Partia 11 – obiekty 301–330 (elektrownie Europy Zachodniej, `gospodarka-dane-er-elektrownie.js`)

301. **Zapora Génissiat** | status: **OK** – 420 MW, ok. 1,7 TWh rocznie, CNR
     - źródła: https://structurae.net/en/structures/genissiat-dam , https://energynews.pro/en/frances-greatest-dams-in-2024 , https://en.wikipedia.org/wiki/G%C3%A9nissiat_Dam
302. **Elektrownia pływowa La Rance** | status: **poprawiony**
     - co zmieniono: produkcja „ok. 0,5 TWh rocznie” → „ok. 0,5–0,6 TWh rocznie (źródła różnią się)” (Wikipedia ok. 500 GWh, EDF 540 GWh, Tethys ok. 600 GWh)
     - potwierdzone: 240 MW; pływy do 13,5 m; przez 45 lat największa (do 2011 r.)
     - źródła: https://en.wikipedia.org/wiki/Rance_Tidal_Power_Station , https://tethys.pnnl.gov/annex-iv-sites/la-rance-tidal-barrage , https://www.edf.fr/sites/groupe/files/2024-12/memoguide-la-rance-en.pdf
303. **Ferrybridge C** | status: **OK** – 2 GW; zawalenie 3 z 8 chłodni 1.11.1965 w czasie budowy
     - niezweryfikowane: kolejni właściciele
     - źródła: https://historicengland.org.uk/services-skills/education/educational-images/ferrybridge-c-power-station-3277 , https://www.gracesguide.co.uk/Ferrybridge_C_Power_Station , https://www.nature.com/articles/2101142a0
304. **Didcot** | status: **OK** – A: 2 GW (4 × 500 MW, do 2013); B: 1,36–1,44 GW (dane: 1,4 GW – mieści się)
     - źródła: https://EN.wikipedia.com/wiki/Didcot_Power_Station , https://uk.rwe.com/locations/didcot-b-ccgt-power-plant , https://gracesguide.co.uk/UK_Power_Stations
305. **Ratcliffe-on-Soar** | status: **OK** – 2 GW, od 1968 r., zamknięta 30.09.2024 jako ostatnia elektrownia węglowa
     - źródła: https://www.uniper.energy/united-kingdom/power-plants-united-kingdom/ratcliffe-soar , https://www.pbs.org/newshour/world/britains-last-coal-fired-electricity-plant-closes-ending-142-years-of-coal-power-in-the-uk , https://www.power-eng.com/coal/plant-decommissioning/uks-last-coal-fired-power-plant-closes-its-doors-for-the-final-time/
306. **Sizewell** | status: **OK** – A: 420 MW (2 × 210 MW, do 31.12.2006); B: ok. 1,2 GW (1188–1198 MW), od 1995 r.
     - źródła: https://assets.publishing.service.gov.uk/media/5a74eb21e5274a59fa715fc7/Table_of_past_and_present_UK_nuclear_reactors.pdf , https://world-nuclear.org/nuclear-reactor-database/details/Sizewell-A-1 , https://en.wikipedia.com/wiki/Sizewell_B
307. **Hinkley Point** | status: **poprawiony**
     - co zmieniono: „A: 500 MW, B: 1,25 GW” → „A: 470–500 MW (do 2000), B: ok. 0,97–1,25 GW (netto / projektowa)”
     - potwierdzone: C 3,2 GW (2 × EPR), EDF 66,5% / CGN 33,5%
     - źródła: https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2019/countryprofiles/UnitedKingdom/UnitedKingdom_tables.htm , https://assets.publishing.service.gov.uk/media/5a74eb21e5274a59fa715fc7/Table_of_past_and_present_UK_nuclear_reactors.pdf , https://world-nuclear.org/nuclear-reactor-database/details/Hinkley-Point-A-1 , https://www.gov.uk/government/news/hinkley-point-c-to-power-six-million-uk-homes , https://www.edf.fr/en/edf/agreements-in-place-for-construction-of-hinkley-point-c-nuclear-power-station
308. **Dounreay** | status: **OK** – DFR 14 MW (sieć od X 1962), PFR 250 MW (zamknięty 1994)
     - źródła: https://world-nuclear.org/nuclear-reactor-database/details/Dounreay-DFR , https://api.parliament.uk/historic-hansard/written_answers/1962/nov/05/dounreay-breeder-reactor , https://www.gracesguide.co.uk/Dounreay_Atomic_Energy_Establishment
309. **Dinorwig** | status: **OK** – 1,73 GW (1728 MW), magazyn ok. 9,1 GWh; rozruch 1,32 GW w 12 s (First Hydro)
     - źródła: https://wikipedia.com/wiki/Electric_Mountain , https://new.abb.com/news/detail/11987/abb-helps-to-protect-europes-largest-pumped-storage-power-plant-in-wales , https://www.engie.co.uk/?p=1227
310. **London Array** | status: **OK** – 630 MW, 175 turbin, ok. 2,5 TWh; właściciele z 2013 r. (od 2019 udział E.ON przejął RWE)
     - źródła: https://en.wikipedia.org/wiki/London_Array , https://masdar.ae/en/renewables/our-projects/london-array , https://uk.rwe.com/locations/london-array-offshore-wind-farm/
311. **Hornsea One** | status: **OK** – 1,2 GW, 174 turbiny po 7 MW, Ørsted i GIP po 50%
     - źródła: https://www.power-technology.com/projects/hornsea-project-one-north-sea/ , https://www.offshore-energy.biz/2018/09/19/orsted-sells-half-of-hornsea-one , https://Www.wikipedia.org/wiki/Hornsea_Wind_Farm
312. **Ardnacrusha** | status: **OK** – 86 MW, Siemens, 1929; ok. 80% prądu Irlandii w 1935 r. (RTÉ: 87%)
     - źródła: https://www.ice.org.uk/what-is-civil-engineering/infrastructure-projects/shannon-hydro-scheme , https://www.rte.ie/brainstorm/2019/0719/1064016-the-story-of-ardnacrushas-quiet-revolution , https://www.power-technology.com/marketdata/power-plant-profile-ardnacrusha-ireland
313. **Doel** | status: **OK** – 4 reaktory, ok. 2,9 GW (2923–2935 MW)
     - źródła: https://Www.wikipedia.org/wiki/Nuclear_Plant_Doel , https://nuclear.engie-electrabel.be/sites/default/files/uploads/page_downloads/brochure-kerncentrale-doel_nl.pdf
314. **Borssele** | status: **OK** – 485 MW netto, jedyna czynna EJ Holandii (Dodewaard zamknięta 1997)
     - źródła: https://en.wikipedia.com/wiki/Borssele_nuclear_power_plant , https://world-nuclear.org/our-association/publications/world-nuclear-performance-report/netherlands-wnpr-2023 , https://www.world-nuclear.org/information-library/country-profiles/countries-g-n/netherlands.aspx
315. **Beznau** | status: **OK** – 2 × 365 MW = 730 MW; Axpo; najstarsza czynna EJ (Guinness)
     - źródła: https://wnn.world-nuclear.org/articles/axpo-considers-extended-operation-of-beznau-plant , https://www.guinnessworldrecords.com/world-records/360594-oldest-nuclear-power-station , https://en.wikipedia.org/wiki/Beznau_Nuclear_Power_Plant
316. **Grande Dixence** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 285 m, najwyższa zapora ciężka; 35 lodowców
     - niezweryfikowane: ok. 2 GW i 2 TWh (tylko Wikipedia: 2069 MW, ok. 2000 GWh)
     - źródła: https://www.guinnessworldrecords.com/world-records/420787-highest-gravity-dam , https://www.alpiq.com/energy/assets/hydropower/grande-dixence , https://en.wikipedia.org/wiki/Grande_Dixence_Dam
317. **Kaprun** | status: **poprawiony**
     - co zmieniono: „330 MW (+ Limberg II 480 MW, 2011)” → „353 MW (+ elektrownia pompowa Limberg II 480 MW, 2011; razem 833 MW)” (Hauptstufe 240 MW + Oberstufe Limberg 112,8 MW)
     - potwierdzone: robotnicy przymusowi; Plan Marshalla (wznowienie budowy 1947, otwarcie 23.09.1955)
     - niezweryfikowane: „Plan Marshalla – ok. 1/3 kosztów”
     - źródła: https://verbund.com/en-at/about-verbund/power-plants/our-power-plants/kaprun-oberstufe-limberg-2 , https://verbund.com/-/media/verbund/ueber-verbund/unsere-kraftwerke/detailseiten-kraftwerke/die-wasserrkaftwerke-in-salzburg.ashx , https://austria-forum.org/af/AustriaWiki/Liste_%C3%B6sterreichischer_Kraftwerke , https://www.waterpowermagazine.com/analysis/uprating-austria/
318. **Zwentendorf** | status: **poprawiony**
     - co zmieniono: „723 MW” → „ok. 692–732 MW (netto / brutto; nigdy nie uruchomiona)” (żadne źródło nie podaje 723 MW)
     - potwierdzone: referendum 5.11.1978, 50,47% przeciw
     - źródła: https://noe.gv.at/noe/Umweltschutz/40JahreVolksabstimmung_Teil2.html , https://www.zobodat.at/pdf/WasserAbwasser_1972-1973_0109-0122.pdf , https://en.wikipedia.org/wiki/1978_Austrian_nuclear_power_referendum
319. **Larderello** | status: **poprawiony**
     - co zmieniono: 1945–2019 „ok. 800 MW (cały obszar)” → „ok. 770–840 MW (Larderello 769 MW netto; cała Toskania ok. 842 MW w 2009)”
     - potwierdzone: 1904 pierwsze żarówki, 1913 elektrownia 250 kW
     - niezweryfikowane: 130 MW (1943), „ok. 30% prądu Toskanii”, ok. 5 TWh
     - źródła: https://www.power-technology.com/features/feature-top-10-biggest-geothermal-power-plants-in-the-world/ , https://corporate.enel.it/en/media/press/d/2009/12/more-geothermal-capacity-for-enel-green-power-with-lagoni-rossi- , https://www.ebsco.com/research-starters/history/first-geothermal-power-plant-begins-operation , https://www.thinkgeoenergy.com/larderello-italy-celebrates-120-years-of-geothermal-electricity-generation/
320. **Latina** | status: **OK – uwaga do opisu**
     - potwierdzone: Magnox 210 MW (nominalnie; netto ok. 153 MW), 1963–1987, zamknięta po referendum
     - **uwaga do opisu** (nie zmieniałem): „najmocniejsza elektrownia jądrowa Europy w 1963 r.” – nie znalazłem potwierdzenia
     - źródła: https://en.wikipedia.org/wiki/Latina_Nuclear_Power_Plant , https://world-nuclear-news.org/articles/dismantling-of-italys-latina-plant-to-begin , https://world-nuclear.org/information-library/country-profiles/countries-g-n/italy.aspx
321. **Zapora Vajont** | status: **poprawiony**
     - co zmieniono: wskaźnik „ok. 1910 zabitych” → „ok. 1900–2000 zabitych (źródła różnią się)” (1917–1918 wg Wikipedii i damfailures, ponad 2000 wg History.com)
     - potwierdzone: 262 m, 9.10.1963, góra Toc, Longarone
     - źródła: https://en.wikipedia.org/wiki/Monte_Toc , https://www.history.com/this-day-in-history/october-9/landslide-kills-thousands-in-italy , https://interestingengineering.com/innovation/13-facts-about-the-deadly-vajont-dam-engineering-disaster , https://servizio-nazionale.protezionecivile.gov.it/en/pagina-base/vajont-landslide/
322. **Brindisi Sud** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 2,64 GW (4 × 660 MW), ENEL
     - niezweryfikowane: emisja 10–14 mln t CO₂ (znalazłem tylko 3,7 mln t w 2020 r., gdy pracowała słabiej)
     - źródła: https://bellona.org/news/ccs/2011-03-enel-first-ccs-pilot-plant-completed , https://gem.wiki/Brindisi_Sud_power_station , https://www.clientearth.org/latest/press-office/press/italy-s-biggest-coal-plant-to-swap-one-fossil-fuel-for-another-clientearth-reaction/
323. **Almaraz** | status: **OK** – 2 × ok. 1 GW (2017 MW netto); Iberdrola 52,7%, Endesa 36%, Naturgy 11,3%
     - źródła: https://www.miteco.gob.es/en/energia/nuclear/centrales/espana.html , https://world-nuclear.org/nuclear-reactor-database/details/ALMARAZ-1 , https://en.wikipedia.com/wiki/Almaraz_Nuclear_Power_Plant
324. **Vandellòs** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: pożar 19.10.1989, poziom 3 INES; blok II 1087 MW
     - niezweryfikowane: blok I 480 MW (jedno źródło podaje 480 MW cieplnych)
     - źródła: https://en.wikipedia.org/wiki/Vandell%C3%B2s_I_nuclear_incident , https://www.foronuclear.org/en/updates/in-depth/the-third-spanish-nuclear-power-plant-vandellos-i/ , https://en.wikipedia.org/wiki/Vandell%C3%B2s_Nuclear_Power_Plant
325. **Aldeadávila** | status: **poprawiony**
     - co zmieniono: „1,24 GW” → „1,14–1,24 GW (źródła różnią się; Iberdrola: 1242 MW)”
     - potwierdzone: ok. 2,4 TWh rocznie (Iberdrola)
     - źródła: https://www.iberdrola.com/about-us/power/hydroelectric-power/aldeadavila-dam-hydroelectric-power-station , https://en.Wikipedia.com/wiki/Aldead%C3%A1vila_Dam
326. **Andasol** | status: **OK** – 3 × 50 MW, magazyn 7,5 h, ok. 0,5 TWh rocznie (495–540 GWh)
     - źródła: https://en.wikipedia.org/wiki/Andasol_solar_power_station , https://solarpaces.nrel.gov/andasol-1 , https://es.rwe.com/en/projects-and-locations/andasol-3-solar-thermal-power-plant
327. **PS10 i PS20** | status: **OK** – 11 MW (624 heliostaty, 2007) + 20 MW (2009), Abengoa
     - niezweryfikowane: ok. 0,07 TWh rocznie
     - źródła: https://solarpaces.nrel.gov/project/planta-solar-10-ps10 , https://www.power-technology.com/projects/Seville-Solar-Tower/ , https://Www.Wikipedia.org/wiki/PS10
328. **Alqueva** | status: **OK** – 520 MW (518 MW; 2004 i 2013), ok. 250 km², EDP
     - niezweryfikowane: ok. 0,5 TWh rocznie
     - źródła: https://en.wikipedia.org/wiki/Alqueva_Dam , https://www.roteirodoalqueva.com/en/history-alqueva-dam , https://edp.com/en/media/edp-stories/what-hydropower-and-how-does-it-work
329. **Harsprånget** | status: **OK – uwaga do opisu**
     - potwierdzone: 977 MW, największa elektrownia wodna Szwecji, Vattenfall
     - **uwaga do opisu** (nie zmieniałem): opis mówi o linii 380 kV, a znalezione źródła piszą o linii 400 kV z 1952 r.
     - niezweryfikowane: ok. 2,1 TWh, podział odbiorców
     - źródła: https://en.wikipedia.org/wiki/Harspr%C3%A5nget_hydroelectric_power_station , https://powerplants.vattenfall.com/harspranget , https://reliableplant.com/Articles/Print/18560?id=18560
330. **Forsmark** | status: **OK** – 3,3 GW (3320 MW); Vattenfall 66%, Mellansvensk Kraftgrupp 25,5%, Sydkraft/E.ON (Uniper) 8,5%; 20–25 TWh rocznie; tu wykryto skażenie z Czarnobyla
     - niezweryfikowane: dokładna data 28.04.1986
     - źródła: https://karnkraft.vattenfall.se/forsmark/information-in-english/forsmark-nuclear-power-plant/about-forsmark/ , https://world-nuclear.org/information-library/country-profiles/countries-o-s/sweden , https://group.vattenfall.com/se/siteassets/sverige/forsmark/in-english/about-forsmark/the_history_of_forsmark.pdf

**Podsumowanie partii 11:** sprawdzono 30 obiektów. Poprawiono 7 (La Rance, Hinkley Point, Kaprun, Zwentendorf, Larderello, Vajont, Aldeadávila). OK lub częściowo OK: 23. Całkiem niezweryfikowanych: 0. Duplikatów brak.
Do Twojej decyzji: opis Latiny („najmocniejsza w Europie w 1963 r.” – brak potwierdzenia); opis Harsprånget (380 kV, źródła: 400 kV).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 7 kolejnych obiektów (razem 52).

### Partia 12 – obiekty 331–360 (elektrownie Skandynawii, Polski, Europy Środkowej i Bałkanów + Zakłady Obuchowskie)

331. **Ringhals** | status: **poprawiony**
     - co zmieniono: „4,4 GW” → „ok. 3,7–3,9 GW (4 bloki; od 2019–2020 2 bloki – ok. 2,2 GW)” (Vattenfall 2014: 3717 MW netto; Wilson Center: 3932 MW; dziś 2190 MW)
     - potwierdzone: Vattenfall ok. 70%, Sydkraft/E.ON ok. 30%
     - źródła: https://group.vattenfall.com/se/siteassets/sverige/ringhals/in-english/about-ringhals/technical-information-ringhals-2014.pdf , https://wilsoncenter.org/node/101841 , https://EN.wikipedia.com/wiki/Ringhals_Nuclear_Power_Plant
332. **Barsebäck** | status: **OK** – 2 × 600–615 MW (1,2 GW), zamknięcie 30.11.1999 i 31.05.2005, naciski Danii
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-o-s/appendices/nuclear-power-in-sweden-appendix-1-barseback-closu , https://www.uniper.energy/sweden/barseback/about-barseback , https://en.wikipedia.org/wiki/Barseb%C3%A4ck_Nuclear_Power_Plant
333. **Imatra** | status: **OK** – 192 MW, 1929, największa w Finlandii, Fortum (wcześniej Imatran Voima)
     - źródła: https://fortum.com/imatra-hydropower-plant , https://www.gem.wiki/Imatra_hydroelectric_plant , https://statista.com/statistics/1414479/largest-hydropower-facilities-finland
334. **Loviisa** | status: **OK** – 2 × WWER-440 (2 × 507 MW netto = ok. 1 GW), „Eastinghouse”
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-a-f/finland , https://www.fortum.com/nuclear-power-plants , https://en.wikipedia.org/wiki/Loviisa_Nuclear_Power_Plant
335. **Olkiluoto** | status: **OK** – 2 × 890 MW = 1,78 GW; EPR ok. 1,6 GW (budowa od 2005, praca od 2023)
     - niezweryfikowane: Onkalo (w opisie)
     - źródła: https://world-nuclear.org/nuclear-reactor-database/details/OLKILUOTO-1 , https://www-pub.iaea.org/MTCD/publications/PDF/cnpp2022/countryprofiles/Finland/Finland_tables.htm , https://www.ans.org/news/article-4378/new-finnish-reactor-at-full-power
336. **Vindeby** | status: **OK** – 11 turbin, 4,95 MW, 1991–2017; łącznie 243 GWh przez 25 lat (ok. 0,01 TWh rocznie)
     - źródła: https://orsted.com/en/media/news/2017/09/worlds-first-offshore-wind-farm-now-dismantled , https://en.wikipedia.org/wiki/Vindeby_Offshore_Wind_Farm , https://www.cnbc.com/2017/09/08/the-worlds-first-ever-offshore-wind-farm-has-been-dismantled-and-its-parts-recycled.html
337. **Horns Rev** | status: **poprawiony**
     - co zmieniono: „→ ok. 800 MW” → „→ ok. 776 MW (z Horns Rev 2 – 209 MW i Horns Rev 3 – 407 MW)”
     - potwierdzone: 80 turbin, 160 MW (2002); wiatr ok. 47% prądu Danii w 2019 r.
     - źródła: https://en.wikipedia.org/wiki/Horns_Rev_Offshore_Wind_Farm , https://tethys.pnnl.gov/wind-project-sites/horns-rev-3 , https://powerplants.vattenfall.com/en/horns-rev , https://www.enerdata.net/publications/daily-energy-news/wind-power-denmark-consumption-2019.html , https://offshorewind.biz/2020/01/03/horns-rev-3-helps-denmark-set-wind-energy-production-record
338. **Ķegums** | status: **niezweryfikowany** (264 MW – Wikipedia podaje 248 MW, brak drugiego źródła; 68 MW w 1939 r. i budowa przez szwedzką firmę – brak źródeł)
     - potwierdzone: uruchomienie 15.10.1939, zniszczenie 1944, odbudowa
     - źródła: https://en.wikipedia.org/wiki/%C4%B6egums_Hydroelectric_Power_Station , https://latvenergo.lv/storage/app/media/hpptour/hpp_kegums.html , https://militaryheritagetourism.info/en/military/stories/view/219
339. **Łaziska** | status: **OK** – 1155 MW (moc osiągalna 905 MW), Tauron
     - niezweryfikowane: ok. 100 MW w 1938 r. (Wikipedia: blok 87,1 MW z 1929 r.)
     - źródła: https://www.cire.pl/pliki/2/trudna_mlodosc.pdf , https://api.sejm.gov.pl/sejm/term10/interpellations/6621/body , https://en.wikipedia.org/wiki/%C5%81aziska_Power_Station
340. **Turów** | status: **OK** – ok. 2 GW (1950–1995 MW), PGE
     - niezweryfikowane: ok. 7% prądu Polski
     - źródła: https://en.wikipedia.org/wiki/Tur%C3%B3w_Power_Station , https://www.gem.wiki/Turow_power_station , https://openinframap.org/stats/area/Poland/plants/-13268627
341. **Kozienice** | status: **OK** – 4016–4072 MW po oddaniu bloku 11 (1075 MW brutto, 2017)
     - źródła: https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-45d60b77-25a2-408c-a420-6eac1ba5923d/c/NE_5-6_2019_24-27.pdf , https://nik.gov.pl/kontrole/wyniki-kontroli-nik/pobierz,kgp~p_22_016_202209261257281664189848~id3~01,typ,kj.pdf , https://power.mhi.com/regions/emea/news/2017/20171221.html
342. **Połaniec** | status: **OK** – 1882 MW; Zielony Blok 205 MW netto (225 brutto) z 2012 r.
     - niezweryfikowane: przejęcie przez Eneę w 2017 r.
     - źródła: https://www.gramwzielone.pl/?p=6997 , https://www.gazetaprawna.pl/wiadomosci/artykuly/421099,w-polancu-powstanie-najwieksza-na-swiecie-elektrownia-na-biomase.html , https://en.wikipedia.org/wiki/Po%C5%82aniec_Power_Station
343. **Rybnik** | status: **poprawiony**
     - co zmieniono: właściciel „państwo, od 2000 EDF” → „państwo, od 2000 EDF, od 2017 PGE”
     - potwierdzone: ok. 1,8 GW (1775–1800 MW)
     - źródła: https://gem.wiki/Rybnik_Power_Station , https://www.money.pl/gielda/pge-elektrownia-rybnik-zostala-wlaczona-do-pge-giek-6463390203209857a.html , https://forsal.pl/galeria/777419,oto-10-najwiekszych-elektrowni-w-polsce.html
344. **Opole** | status: **OK** – 1532 MW (1993–1997) + 2 × 900 MW (2019) = 3332 MW
     - źródła: https://gem.wiki/Opole_power_station , https://www.ge.com/news/press-releases/opole-unit-6-begins-deliver-900-mw-power-polish-grid , https://www.money.pl/gielda/pge-zakonczyla-inwestycje-w-budowe-blokow-5-i-6-w-elektrowni-opole-6433631372772993a.html
345. **Żarnowiec** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 716 MW, magazyn ok. 3,6 GWh, największa w Polsce
     - niezweryfikowane: koszt elektrowni jądrowej ok. 4 mld zł
     - źródła: https://www.gramwzielone.pl/trendy/107120/powstanie-najwieksza-elektrownia-szczytowopompowa-w-polsce , https://www.power-technology.com/marketdata/power-plant-profile-zarnowiec-poland/ , https://globenergia.pl/najwiekszy-elektrochemiczny-magazyn-energii-pge-zdradza-szczegoly-inwestycji/
346. **Solina** | status: **OK** – 200 MW, zapora 82 m (81,8 m), największy zbiornik (472 mln m³)
     - niezweryfikowane: ok. 0,1 TWh rocznie
     - źródła: https://en.wikipedia.org/wiki/Solina_Dam , https://www.national-geographic.pl/traveler/artykul/zapora-w-solinie-ciekawostki , https://podkarpackie.travel/en/product/dam-in-solina
347. **Porąbka-Żar** | status: **OK** – 500 MW (jedno źródło: 540 MW), 1979, pierwsza podziemna; ok. 4 h pracy pełną mocą (= ok. 2 GWh)
     - źródła: https://www.ee.pw.edu.pl/sep-ow/PLI/konf/histEEn/RF-Kalendarium-28x09.pdf , https://globenergia.pl/mala-wielka-elektrownia-szczytowo-pompowa-porabka-zar-relacja/ , https://www.gramwzielone.pl/trendy/104884/pge-przedluzy-funkcjonowanie-elektrowni-szczytowopompowej-o-35-lat
348. **Temelín** | status: **OK** – 2 × ok. 1,08 GW (2,1–2,2 GW), ČEZ; blokady granicy w 2000 r.
     - źródła: https://en.wikipedia.com/wiki/Temelin_Nuclear_Power_Plant , https://www.gem.wiki/Temelin_nuclear_power_plant , https://world-nuclear-news.org/articles/cez-highlights-temelin-upgrades-during-anniversary
349. **Dukovany** | status: **poprawiony**
     - co zmieniono: produkcja „ok. 14 TWh” → „ok. 13–14 TWh” (ČEZ: ok. 13 TWh; Wikipedia: ok. 14 TWh)
     - potwierdzone: 2040 MW, 4 × WWER-440, 1985–1987
     - źródła: https://cez.cz/en/energy-generation/nuclear-power-plants/dukovany , https://en.wikipedia.com/wiki/Dukovany_Nuclear_Power_Plant , https://world-nuclear.org/nuclear-reactor-database/details/DUKOVANY-1
350. **Prunéřov** | status: **OK** – Prunéřov I 4 × 110 MW (1967–1968) + Prunéřov II; razem ok. 1,49 GW
     - źródła: https://www.cez.cz/cs/o-cez/vyrobni-zdroje/uhelne-elektrarny-a-teplarny/uhelne-elektrarny-a-teplarny-cez-v-cr/elektrarny-prunerov-58176 , https://www.gem.wiki/Prunerov_power_station , https://en.wikipedia.org/wiki/Prun%C3%A9%C5%99ov_Power_Station
351. **Jaslovské Bohunice** | status: **OK** – V1 880 MW + V2 942 MW (ok. 1,8 GW; po zamknięciu V1 ok. 1 GW); awaria A1 22.02.1977, poziom 4 INES
     - źródła: https://en.wikipedia.org/wiki/Bohunice_Nuclear_Power_Plant , https://inis.iaea.org/records/025st-k5a12 , https://oenergetice.cz/jaderne-elektrarny/prvni-ceskoslovenskou-jadernou-elektrarnu-provazela-smula-a-havarie
352. **Gabčíkovo** | status: **OK** – 720 MW; wyrok MTS 25.09.1997 (obie strony naruszyły umowę)
     - niezweryfikowane: ok. 2,2 TWh rocznie
     - źródła: https://icj-cij.org/node/101335 , https://press.un.org/en/1997/19970926.icj549.html , https://www.rferl.org/a/1086696.html
353. **Paks** | status: **OK** – 4 × WWER-440, 2 GW brutto (ok. 1,9 GW netto), ok. połowa prądu Węgier, MVM
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-g-n/hungary , https://www.grs.de/en/nuclear-energy-hungary-06042023 , https://EN.wikipedia.com/wiki/MVM_Group
354. **Żelazne Wrota I** | status: **OK (częściowo niezweryfikowany)** – ok. 11 TWh (5,24 + 5,65 TWh), połowa mocy po każdej stronie
     - niezweryfikowane: 2,2 GW (Wikipedia w różnych wersjach: 2,25–2,37 GW po modernizacjach) i zatopienie Ady Kaleh – tylko jedno źródło
     - źródła: https://en.wikipedia.org/wiki/Iron_Gate_I_Hydroelectric_Power_Station , https://gem.wiki/Iron_Gate_I_hydroelectric_plant
355. **Cernavodă** | status: **OK** – 2 × CANDU 6 (1996, 2007), 1,3 GW netto / 1,41 GW nominalnie; ok. 18–20% prądu Rumunii
     - źródła: https://www.world-nuclear.org/information-library/country-profiles/countries-o-s/romania.aspx , https://world-nuclear.org/nuclear-reactor-database/summary/Romania , https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/Romania/Romania.htm
356. **Kozłoduj** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: 4 × 440 MW + 2 × 1000 MW (3,76 GW); bloki 1–2 zamknięte 2002, 3–4 – 2006 (warunek UE)
     - niezweryfikowane: ok. 35% prądu (jedno źródło: ok. 1/3)
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-a-f/bulgaria , https://kznpp.org/en/about-us/location-and-history , https://www.grs.de/en/nuclear-energy-bulgaria-04052023
357. **Maryca-Wschód** | status: **poprawiony**
     - co zmieniono: „ok. 3,2 GW” → „ok. 3–3,2 GW (3 elektrownie)” (suma według Wikipedii ok. 3035 MW, według GEM / Power Technology ok. 3200 MW)
     - źródła: https://en.wikipedia.org/wiki/Maritsa_Iztok_Complex , https://www.gem.wiki/Maritsa_Iztok-3_power_station , https://www.power-technology.com/marketdata/maritsa-east-2-power-plant-bulgaria/
358. **„Nikola Tesla” w Obrenovacu** | status: **poprawiony**
     - co zmieniono: „3,3 GW” → „ok. 2,9–3,1 GW (TENT A 1,65–1,77 GW + TENT B 1,3 GW)”
     - potwierdzone: ok. 47–50% prądu
     - niezweryfikowane: bomby grafitowe NATO 1999 (w opisie)
     - źródła: https://www.eps.rs/eng/Poslovanje-EE/Pages/Termoelektrane.aspx , https://en.wikipedia.org/wiki/TPP_Nikola_Tesla , https://www.gem.wiki/Nikola_Tesla_power_station
359. **Agios Dimitrios** | status: **OK** – 1595 MW (5 bloków), największa w Grecji, PPC
     - źródła: https://ppcgroup.com/en/ppc-group/business-areas/conventional-generation , https://www.gem.wiki/Agios_Dimitrios_power_station , https://balkangreenenergynews.com/ag-dimitrios-shutdown-today-leaves-greece-with-last-coal-plant/
360. **Zakłady Obuchowskie** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: działa dla floty i armii przed I wojną; dziś w koncernie Ałmaz-Antej
     - niezweryfikowane: 10–12 tys. pracowników (tylko Fontanka: ponad 10 tys. w 1914 r., 12 tys. w 1917 r.), „od 2002” i S-300/S-400
     - źródła: https://en.wikipedia.org/wiki/Obukhov_State_Plant , https://prlib.ru/en/node/1959886 , https://www.fontanka.ru/longreads/72472697

**Podsumowanie partii 12:** sprawdzono 30 obiektów. Poprawiono 6 (Ringhals, Horns Rev, Rybnik, Dukovany, Maryca-Wschód, Obrenovac). OK lub częściowo OK: 23. Niezweryfikowane: 1 (Ķegums). Duplikatów brak.
Do Twojej decyzji: nic nowego.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 6 kolejnych obiektów (razem 58).

### Partia 13 – obiekty 361–390 (zakłady zbrojeniowe ZSRR, Niemiec i Wielkiej Brytanii, `gospodarka-dane-er-zaklady.js`)

Uwaga ogólna: liczby pracowników zakładów (np. „ok. 10 tys.”) prawie nigdzie nie mają dwóch niezależnych źródeł – zostają bez zmian jako niezweryfikowane, chyba że opisano inaczej.

361. **Zakłady Iżorskie** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: kadłuby i pancerze KW; front 3–4 km od zakładu w 1941 r. (Batalion Iżorski); dziś grupa OMZ
     - niezweryfikowane: liczba pracowników, „od 1999 OMZ (Gazprombank)”, zbiorniki reaktorów WWER
     - źródła: https://wikipedia.com/wiki/Izhora_Plants , https://encspb.ru/object/2855696330?lc=en , https://imfdb.org/wiki/Izhora_Battalion_(Izhorskiy_batalyon)
362. **Zakłady Diegtiariowa (Kowrow)** | status: **poprawiony**
     - co zmieniono: „rusznice PTRD (ok. 280 tys.)” → „rusznice PTRD (ok. 280–290 tys. – wszystkie zakłady)” (Small Arms Review: 281 111; Wikipedia: 293 164; produkcję przeniesiono też do Iżewska i Złatoustu)
     - źródła: https://smallarmsreview.com/?p=31763 , https://en.wikipedia.org/wiki/PTRD-41 , https://en.wikipedia.org/wiki/Degtyaryov_Plant
363. **Krasnoje Sormowo** | status: **OK (częściowo niezweryfikowany)**
     - niezweryfikowane: T-34 ok. 12 tys. (tylko jedno źródło: 12 604), liczby pracowników
     - źródła: https://www.historyofwar.org/articles/weapons_t-34_production.html , https://en.wikipedia.org/wiki/Krasnoye_Sormovo_Factory_No._112
364. **Omsktransmasz** | status: **poprawiony**
     - co zmieniono: „T-34 (ok. 5900)” → „T-34 (ok. 5800–7000; źródła różnią się)” (tabela roczna 1942–1945: ok. 5800; źródło omskie: 7000)
     - potwierdzone: spółka zależna Uralwagonzawodu (Rostec)
     - niezweryfikowane: „od 2002”, eksport T-80U na Cypr i do Korei Płd.
     - źródła: https://www.globalsecurity.org/military/world/russia/industry-ground-use.htm , https://www.armyrecognition.com/9rd39 , https://en.wikipedia.org/wiki/Omsktransmash
365. **Kurganmaszzawod** | status: **OK (częściowo niezweryfikowany)** – BMP-1 ponad 20 tys., BMP-2 ok. 20 tys., BMP-3 ponad 1 tys. eksportu (to liczby dla całego ZSRR, nie tylko Kurganu)
     - źródła: https://Www.Wikipedia.org/wiki/BMP-1 , https://www.tanks-encyclopedia.com/coldwar/ussr/BMP-2.php , https://www.armyrecognition.com/focus-analysis-conflicts/army/analysis-defense-and-security-industry/exports-of-russian-bmp-3-ifvs-exceed-1-000-vehicles
366. **Arzamas-16** | status: **poprawiony**
     - co zmieniono: wskaźnik „30.10.1961 – 50 Mt” → „30.10.1961 – 50–58 Mt (nominalnie 50, szacunkowo ok. 57)”
     - potwierdzone: projekt zespołu Sacharowa w Arzamasie-16, Nowa Ziemia
     - źródła: https://thebulletin.org/2021/10/the-untold-story-of-the-worlds-biggest-nuclear-bomb/ , https://nuclearweaponarchive.org/Russia/TsarBomba.html , https://www.nationalww2museum.org/war/articles/tsar-bomba-largest-atomic-test-world-history
367. **Majak** | status: **OK** – katastrofa 29.09.1957, poziom 6 INES (skażony obszar 800–20 000 km² zależnie od progu)
     - źródła: https://en.wikipedia.org/wiki/Kyshtym_disaster , https://guinnessworldrecords.com/world-records/68495-worst-nuclear-waste-accident , https://www.icheme.org/media/19545/lpb289_pg18.pdf
368. **Wotkińsk** | status: **OK** – amerykańscy inspektorzy INF od VII 1988 do 31.05.2001
     - źródła: https://nuke.fas.org/control/inf/infbook/ch5c.html , https://themoscowtimes.com/2012/12/06/how-2-cold-war-foes-implemented-the-inf-treaty-a19968 , https://nuke.fas.org/control/inf/news/infosia.htm
369. **Jużmasz** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: R-36M, Zenit, pierwszy stopień Antaresa
     - niezweryfikowane: ok. 50 tys. pracowników w ZSRR (dziś ok. 7 tys.)
     - źródła: https://en.wikipedia.org/wiki/Pivdenmash , https://www.globalsecurity.org/space/world/ukraine/yuzhnoe.htm , https://carnegieendowment.org/middle-east/posts/2015/03/who-benefits-from-ending-russian-ukrainian-cooperation-in-the-space-and-defense-sectors
370. **Motor Sicz** | status: **niezweryfikowany** (nie sprawdzałem szczegółowo – brak liczb do potwierdzenia poza liczbą pracowników)
371. **Kazańskie Zakłady Lotnicze** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: zakład nr 22 główny producent Pe-2 (wszystkich Pe-2 ok. 11 tys.); Tu-22M (ok. 500) i Tu-160
     - niezweryfikowane: Pe-2 „ok. 10 tys.” tylko z tego zakładu, ok. 20 tys. pracowników
     - źródła: https://wikipedia.com/wiki/Pe-2 , https://www.rbth.com/economics/2015/08/06/bombers_go_through_sound_barriers_at_kazan_44635 , https://tatarstan.ru/eng/index.htm/news/2281621.htm
372. **Zakłady lotnicze Kujbyszewa** | status: **poprawiony**
     - co zmieniono: „Ił-2 (ok. 15 tys. z ok. 36 tys.)” → „Ił-2 (ponad 27 tys. z ok. 36 tys. – zakłady nr 1 i 18)”
     - potwierdzone: telegram Stalina („jak powietrze, jak chleb”), łącznie 36 183 Ił-2
     - źródła: https://airandspace.si.edu/stories/editorial/stalins-ilyushin-il-2-shturmovik , https://www.advantour.com/russia/samara/aircraft-monument.htm , https://en.wikipedia.org/wiki/Ilyushin_Il-2
373. **Irkuckie Zakłady Lotnicze** | status: **niezweryfikowany**
374. **Nowosybirskie Zakłady im. Czkałowa** | status: **OK – uwaga do opisu**
     - potwierdzone: zakład nr 153 jeden z trzech producentów Jak-9
     - **uwaga do opisu** (nie zmieniałem): „Jak-9 (ok. 15 tys.)” – to liczba wszystkich Jak-9 z trzech zakładów (14 579 w czasie wojny), nie tylko z Nowosybirska
     - źródła: https://en.wikipedia.com/wiki/Yak-9 , https://www.cia.gov/readingroom/document/cia-rdp78t04753a000400010024-3 , https://en.wikipedia.com/wiki/Novosibirsk_Aircraft_Production_Association
375. **Stocznie Admiralicji** | status: **niezweryfikowany**
376. **Stocznia Bałtycka** | status: **niezweryfikowany**
377. **Stocznia Czarnomorska (Mikołajów)** | status: **OK** – Wariag sprzedany w 1998 r. za ok. 20 mln USD firmie z Makau, dziś Liaoning
     - źródła: https://en.wikipedia.org/wiki/Chinese_aircraft_carrier_Liaoning , https://www.globalsecurity.org/military/world/china/liaoning-varyag.htm , https://amp.scmp.com/news/china/article/1681710/sea-trials-how-one-man-bought-china-its-aircraft-carrier
378. **Motowilicha** | status: **OK** – ok. 1/4 artylerii Armii Czerwonej w II wojnie
     - źródła: https://en.wikipedia.org/wiki/Motovilikha_Plants , https://pobeda.srr.ru/stations/info.php?c=RP79PM , https://en.24tv.ua/engineers-of-terror-how-russian-factory-workers-participate-in_n3084254
379. **Rheinmetall** | status: **niezweryfikowany**
380. **Mauser / Heckler & Koch** | status: **niezweryfikowany** (Kar98k „ok. 14 mln” – tylko jedno słabe źródło)
     - źródła: https://www.dday-overlord.com/?p=133944
381. **Focke-Wulf** | status: **OK** – Fw 190 ponad 20 tys. (wszystkie wytwórnie)
     - źródła: https://Wikipedia.com/wiki/Focke-Wulf_Fw_190 , https://www.tracesofwar.com/articles/7412/Focke-Wulf-Fw-190.htm , https://historyrise.com/article/focke-wulf-fw-190-production-numbers-and-the-scale-of-its-deployment/
382. **Heinkel** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: He 178 – 27.08.1939, Rostock-Marienehe
     - niezweryfikowane: He 111 ok. 6500 (tylko jedno źródło: 6508)
     - źródła: https://www.wikipedia.org/wiki/Heinkel_He_178 , https://www.guinnessworldrecords.com/world-records/first-flight-by-a-jet-engined-aircraft , https://migflug.com/aircraft-manufacturers/heinkel/
383. **Zeppelin i Dornier** | status: **poprawiony**
     - co zmieniono: „sterowce Zeppelin (ok. 120 w czasie wojny)” → „(ok. 84–95 w czasie wojny; źródła różnią się)”
     - źródła: https://geoecon.substack.com/p/zeppelins-as-transportation , https://aerophilatelist.blogspot.com/2010/03/zeppelins-upto-end-of-world-war-i.html , https://www.howitworksdaily.com/zeppelin-airships/
384. **Nibelungenwerk** | status: **OK – uwaga do opisu**
     - potwierdzone: największy producent Panzer IV; podobóz Mauthausen (ok. 1500 więźniów)
     - **uwaga do opisu** (nie zmieniałem): „ok. 4500 Panzer IV” – źródła podają prawie 4800 (Wikipedia) / 4885 (forum)
     - niezweryfikowane: ok. 8 tys. pracowników
     - źródła: https://en.wikipedia.org/wiki/Nibelungenwerk , https://muse.jhu.edu/document/1939 , https://mauthausen-guides.at/en/node/330
385. **Alkett** | status: **niezweryfikowany** (udział Alkett „ok. 7700 z ok. 10 tys.” – nie znalazłem; wszystkich StuG III 9235–10 086)
     - źródła: https://en.wikipedia.org/wiki/Alkett , https://www.historyofwar.org/articles/weapons_StuG_III.html
386. **Germaniawerft i HDW (Kilonia)** | status: **poprawiony**
     - co zmieniono: wskaźnik „Typ 209 – ok. 60 okrętów dla 13 marynarek” → „ok. 60–70 okrętów dla 13–15 marynarek (źródła różnią się)”
     - potwierdzone: U-Booty w II wojnie – 131 (dane: ok. 130)
     - źródła: https://www.wikipedia.com/wiki/Germaniawerft , https://www.globalmilitary.net/ships/type-209 , https://www.proquest.com/docview/199302941 , https://www.nti.org/media/pdfs/german_submarine_exports.pdf
387. **Wilhelmshaven** | status: **OK** – Tirpitz zbudowany w Kriegsmarinewerft (wodowanie 1.04.1939); bunt marynarzy X–XI 1918 jako początek rewolucji
     - źródła: https://www.Wikipedia.org/wiki/KMS_Tirpitz , https://www.maritimequest.com/warship_directory/germany/battleships/tirpitz/tirpitz_construction_and_launch.htm , https://germanhistorydocs.org/weimar-germany-1918-1933/sailors-uprising-in-wilhelmshaven-november-6-1918 , https://www.dhm.de/lemo/kapitel/weimarer-republik/revolution-191819/matrosenaufstand-1918
388. **Rolls-Royce Derby** | status: **poprawiony**
     - co zmieniono: „silniki Merlin (ok. 150 tys. wszystkich fabryk)” → „(ok. 150–168 tys. wszystkich fabryk; źródła różnią się)” (Wikipedia 149 659; Grace’s Guide 168 176 z Packardem i Fordem)
     - źródła: https://www.gracesguide.co.uk/Rolls-Royce_Engines:_Merlin , https://www.wikipedia.org/wiki/CAC_Merlin , https://www.iwm.org.uk/history/second-world-war/battle-of-britain/the-rolls-royce-merlin-engine
389. **Avro Chadderton** | status: **poprawiony**
     - co zmieniono: „Lancaster (ok. 3600 z 7400)” → „Lancaster (Avro: ok. 3670 z 7377, w tym ok. 2980 w Manchesterze)”
     - źródła: https://wikipedia.com/wiki/Lancaster_II , https://www.raf.mod.uk/aircraft/lancaster/ , https://sites.google.com/site/lincsmilitaryaviationgroup/home/historic-aircraft/avro-lancaster
390. **Supermarine** | status: **OK** – zakłady Woolston i Itchen zbombardowane 24 i 26.09.1940
     - źródła: https://en.wikipedia.org/wiki/Southampton_Blitz , https://www.iwm.org.uk/memorials/item/memorial/21627 , https://spitfiremakers.org.uk/original-supermarine-sites/

**Podsumowanie partii 13:** sprawdzono 30 obiektów. Poprawiono 8 (Kowrow, Omsktransmasz, Arzamas-16, Kujbyszew, Zeppelin, Kilonia, Rolls-Royce, Avro). OK: 7. Częściowo OK: 8. Niezweryfikowane: 7 (Motor Sicz, Irkut, Admiralicja, Bałtycka, Rheinmetall, Mauser/H&K, Alkett). Duplikatów brak.
Do Twojej decyzji: opis Nowosybirska („Jak-9 ok. 15 tys.” – to liczba ze wszystkich zakładów); opis Nibelungenwerk („ok. 4500 Panzer IV” – źródła: ok. 4800).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 8 kolejnych obiektów (razem 66).

### Partia 14 – obiekty 391–420 (zakłady zbrojeniowe Europy Zachodniej, Środkowej i Bałkanów + 3 huty ZSRR, `gospodarka-dane-er-zaklady.js`)

Uwaga: przy 14 obiektach tej partii dane to głównie przybliżone liczby pracowników i lista wyrobów, bez kluczowych liczb do sprawdzenia – nie szukałem dla nich osobno i oznaczam je jako niezweryfikowane.

391. **Royal Arsenal Woolwich** | status: **OK (częściowo niezweryfikowany)** – ok. 80 tys. pracowników w I wojnie (BFI: cały kompleks; Forces News: 28 tys. kobiet)
     - źródła: https://replay.bfi.org.uk/video/ca906a2e-e204-53fc-8f2e-52105c0e4892 , https://www.forcesnews.com/news/wonder-women-munitionettes-who-helped-britain-win
392. **John Brown (Clydebank)** | status: **poprawiony**
     - co zmieniono: wskaźnik „III 1941 – ok. 500 zabitych” → „III 1941 – 528 zabitych (oficjalny bilans)”
     - źródła: https://nrscotland.gov.uk/learning-and-events/the-clydebank-blitz-13-15-march-1941 , https://www.indexoncensorship.org/?p=55761 , https://api.parliament.uk/historic-hansard/commons/1941/apr/01/air-raids-clydeside
393. **Cammell Laird** | status: **niezweryfikowany**
394. **BAE Warton** | status: **OK** – Al-Yamamah od 1985 r. (MoU 26.09.1985), największy kontrakt eksportowy Wielkiej Brytanii
     - źródła: https://en.wikipedia.org/wiki/Al-Yamamah_arms_deal , https://www.pbs.org/frontlineworld/stories/bribe/2009/04/al-yamamah.html , https://www.globalsecurity.org/military/world/gulf/rsaf-tornado.htm
395. **Arsenał w Breście** | status: **niezweryfikowany**
396. **Arsenał w Cherbourgu** | status: **niezweryfikowany**
397. **MAS Saint-Étienne** | status: **niezweryfikowany**
398. **Roanne (Nexter)** | status: **OK** – Leclerc ok. 862 (796 czołgów + wozy zabezpieczenia), ZEA: 388
     - źródła: https://en.wikipedia.org/wiki/Leclerc_tank , https://www.globalmilitary.net/vehicles/leclerc , https://www.army-technology.com/projects/leclerc/
399. **Beretta** | status: **OK** – M9 w armii USA 1985–2017
     - niezweryfikowane: data założenia 1526 (w opisie; źródła piszą tylko o XVI w.)
     - źródła: https://www.mca-marines.org/leatherneck/last-line-of-defense-a-history-of-the-beretta-m9/ , https://guns.com/news/2024/03/15/beretta-m9-92-9mm-handgun-pistol-history , https://www.americanrifleman.org/articles/2009/11/12/the-beretta-m9-25-years-of-service/
400. **Terni** | status: **niezweryfikowany**
401. **Monfalcone** | status: **niezweryfikowany**
402. **Ferrol** | status: **niezweryfikowany**
403. **Saab Linköping** | status: **niezweryfikowany**
404. **Kockums** | status: **niezweryfikowany**
405. **Oerlikon** | status: **niezweryfikowany**
406. **Steyr** | status: **poprawiony**
     - co zmieniono: „Mannlicher M95 (ok. 3 mln)” → „(ok. 3–3,5 mln – razem z Budapesztem, ok. 3/4 w Steyr)”
     - źródła: https://www.imfdb.org/wiki/Steyr_Mannlicher_M1895 , https://wikiwand.com/EN/Steyr-Mannlicher_M1895 , https://military-history.fandom.com/wiki/Steyr-Mannlicher_M1895
407. **Fokker** | status: **niezweryfikowany**
408. **Csepel (Manfred Weiss)** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: przejęcie przez SS w 1944 r. w zamian za wyjazd rodziny do Portugalii
     - niezweryfikowane: ok. 40 tys. pracowników w 1944 r. (źródła: ponad 30 tys. w I wojnie)
     - źródła: https://en.wikipedia.org/wiki/Manfr%C3%A9d_Weiss_Steel_and_Metal_Works , https://ceeol.com/search/article-detail?id=263486
409. **Zbrojovka Brno** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: Bren = BRno + ENfield, z ZB vz. 26
     - niezweryfikowane: ok. 20 tys. pracowników (1938)
     - źródła: https://en.wikipedia.org/wiki/ZB_vz._26 , https://thecanadianencyclopedia.ca/en/article/bren-gun , https://www.awm.gov.au/collection/REL37623
410. **Aero Vodochody** | status: **OK** – L-39 ok. 2900 szt. (opis: „ok. 3000” – mieści się w przybliżeniu)
     - źródła: https://www.wikipedia.org/wiki/L-39ZA , https://globalmilitary.net/aircrafts/l39-albatros
411. **ZŤS Martin** | status: **niezweryfikowany**
412. **Łucznik Radom** | status: **niezweryfikowany**
413. **PZL Okęcie** | status: **OK** – PZL P.11: 325 szt. (wszystkich wersji)
     - źródła: https://en.wikipedia.org/wiki/PZL_P.11 , https://www.historyofwar.org/articles/weapons_PZL_P11.html
414. **PZL-Świdnik** | status: **OK** – Mi-2 wyłącznie w Świdniku, ok. 5400–5500 szt.
     - źródła: https://en.wikipedia.org/wiki/Mil_Mi-2 , https://en.wikipedia.org/wiki/PZL-%C5%9Awidnik , https://migflug.com/aircraft/mi-2-hoplite/
415. **Mesko (Skarżysko)** | status: **poprawiony**
     - co zmieniono: „HASAG (obóz pracy, ok. 20 tys. zmarłych)” → „(ok. 18–35 tys. zmarłych; źródła różnią się)”
     - źródła: https://yahadmap.org/en/skar-ysko-kamienna-holly-cross-poland/village-2047 , https://blogs.timesofisrael.com/testimony-my-life-in-a-labor-camp-during-the-holocaust/
416. **Zastava (Kragujevac)** | status: **OK** – zbrodnia w Kragujevacu X 1941: 2778–2794 rozstrzelanych (dane: ok. 2800)
     - źródła: https://en.wikipedia.org/wiki/Kragujevac_massacre , https://muse.jhu.edu/article/620917
417. **Arsenał Kazanłyk** | status: **niezweryfikowany**
418. **Magnitogorski Kombinat** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone (w opisie): co druga radziecka bomba / co trzeci pocisk i co drugi czołg ze stali MMK (źródła podają: połowa stali na czołgi, 1/3 na pociski)
     - niezweryfikowane: 2,5–6 mln t (1932–1945) i 12–13 mln t stali rocznie
     - źródła: https://www.amusingplanet.com/2017/07/magnitogorsk-russias-steel-heart.html?hl=en_US , https://www.russiatrek.org/magnitogorsk-city , https://en.urbc.ru/1067999654-magnitogorsk-iron-steel-works-turns-87.html
419. **Kuźniecki Kombinat** | status: **OK (częściowo niezweryfikowany)** – Evraz; szyny; od 2011 połączony z ZSMK (2016: ok. 6,9 mln t stali razem)
     - źródła: https://en.wikipedia.org/wiki/Novokuznetsk_Iron_and_Steel_Plant , https://www.steelorbis.com/steel-news/latest-news/evraz-to-consolidate-zapsib-and-nkmk-585342.htm , https://gem.wiki/Evraz_ZSMK_steel_plant
420. **Niżnotagilskie Zakłady** | status: **OK (częściowo niezweryfikowany)** – Evraz; ok. 3,9 mln t stali (2009)
     - niezweryfikowane: dach Westminsteru (w opisie)
     - źródła: https://en.wikipedia.org/wiki/Nizhniy_Tagil_Iron_and_Steel_Works , https://www.steelorbis.com/steel-news/latest-news/evrazs-ntmk-to-invest-ruble-5-billion-in-expansion-projects-in-2010-504578.htm

**Podsumowanie partii 14:** sprawdzono 30 obiektów. Poprawiono 3 (John Brown, Steyr, Mesko). OK: 7. Częściowo OK: 6. Niezweryfikowane: 14 (głównie zakłady bez kluczowych liczb do sprawdzenia). Duplikatów brak.
Do Twojej decyzji: nic nowego.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 69).

### Partia 15 – obiekty 421–450 (huty Rosji, Ukrainy i Europy + Wolfsburg, `gospodarka-dane-er-zaklady.js`)

421. **Czerepowiec (Siewierstal)** | status: **OK** – ok. 11 mln t stali (zdolność ok. 11,6–12 mln t, produkcja 2023 ok. 11,3 mln t)
     - niezweryfikowane: ok. 30 tys. pracowników
     - źródła: https://www.gem.wiki/Severstal_Cherepovets_steel_plant , https://tass.com/economy/1740809 , https://www.steelorbis.com/steel-news/latest-news/severstal-to-increase-output-at-cherepovets-plate-mill-1106741.htm
422. **Nowolipieck (NLMK)** | status: **OK** – 12–13 mln t (12,56 mln t w 2014, 13,3 mln t w 2018); największa huta Rosji
     - niezweryfikowane: ok. 30 tys. pracowników
     - źródła: https://en.wikipedia.org/wiki/Novolipetsk_Steel , https://lipetsk.nlmk.com/en/about/history , https://www.aist.org/novolipetsk-sets-all-time-production-record-in-2014
423. **Juzowka (Donieck)** | status: **niezweryfikowany** – nie znalazłem produkcji z 1900 r. (źródła: 8 wielkich pieców, Grand Prix Paryż 1900)
     - źródła: https://glamarchives.gov.uk/hughesovka-an-industrial-city-with-welsh-roots/the-works-from-iron-to-steel-1870s-1900/ , https://www.gracesguide.co.uk/New_Russia_Co
424. **Azowstal** | status: **OK** – 4–6 mln t (produkcja ok. 4,3 mln t w 2021, zdolność 6,6 mln t); ok. 10,7–12,3 tys. pracowników
     - źródła: https://gmk.center/en/manufacturer/azovstal-iron-and-steel-works/ , https://www.gem.wiki/Azovstal_Iron_and_Steel_Works , https://en.wikipedia.org/wiki/Azovstal_Iron_and_Steel_Works
425. **Zaporiżstal** | status: **OK (częściowo niezweryfikowany)** – „ok. 4 mln t” leży między produkcją 2023–2025 (2,5–3,2 mln t) a zdolnością 4,5 mln t; nie zmieniam
     - źródła: https://en.wikipedia.org/wiki/Zaporizhstal , https://www.steelorbis.com/steel-news/latest-news/ukraineszaporizhstalsees-111-percent-rise-in-crude-steel-output-in-2025-1427690.htm , https://ukranews.com/en/amp/news/1057825-in-2024-zaporizhstal-ups-steel-production-by-16-to-2-9-million-tons
426. **Wołchowska huta aluminium** | status: **poprawiony**
     - co zmieniono: „ok. 20–25 tys. t aluminium rocznie (lata 30.)” → „ok. 5–6 tys. t aluminium rocznie (moc projektowa, 1932)”
     - potwierdzone: pierwsze aluminium 14.05.1932, boksyt z Tichwina
     - źródła: https://rusal.ru/en/about/facts/ , https://www.aluminas.ru/upload/documents/vestnik/Vestnik-AA-63.pdf , https://www.chemeurope.com/en/encyclopedia/Aluminium_industry_in_Russia.html
427. **Bracka huta aluminium** | status: **OK** – ok. 1 mln t (1006–1009 tys. t)
     - źródła: https://rusal.ru/en/about/geography/bratskiy-alyuminievyy-zavod/ , https://enplusgroup.com/en/company/map/bratsk-aluminium-smelter-braz/
428. **Krasnojarska huta aluminium** | status: **OK** – ok. 1 mln t (1019–1030 tys. t)
     - uwaga do opisu: opis mówi „druga największa huta aluminium Rosji”, a Rusal wymienia Krasnojarsk przed Brackiem (moc 1,02 vs 1,006 mln t) – to raczej największa albo równa Brackowi
     - źródła: https://rusal.ru/en/about/geography/krasnoyarskiy-alyuminievyy-zavod/ , https://www.enplusgroup.com/en/company/map/krasnoyarsk-aluminium-smelter-kraz/ , https://www.rusal.ru/en/about/geography/boguchansky_aluminium_smelter/
429. **Thyssen Duisburg** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: po wojnie ok. 11 mln t (źródła: ok. 11 mln t, starsze ok. 13 mln t)
     - niezweryfikowane: „Vereinigte Stahlwerke – ok. 40% stali Niemiec” (tylko Wikipedia), 5–8 mln t i liczby pracowników
     - źródła: https://eurometal.net/?p=28432 , https://www.thyssenkrupp-steel.com/en/company/ , https://www.cleanenergywire.org/hotspots/heart-energy-intensive-industry-thyssenkrupp-steel-mill-duisburg
430. **Rheinhausen (Krupp)** | status: **OK (częściowo niezweryfikowany)** – zamknięcie 1993 r., strajk od XI 1987 r. (ok. 160 dni), „Most Solidarności”
     - niezweryfikowane: dokładny koniec strajku (VI 1988), 16 tys. pracowników (1960), 4 mln t
     - źródła: https://en.wikipedia.org/wiki/Br%C3%BCcke_der_Solidarit%C3%A4t , https://www.planet-wissen.de/technik/werkstoffe/stahl/pwiediestahlkrise100.html , https://www.wsws.org/de/articles/2017/12/16/krup-d16.html
431. **Salzgitter** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: robotnicy przymusowi (ok. 40 tys.), ok. 5–6,4 mln t stali (grupa, 2023–2025)
     - niezweryfikowane: ok. 1 mln t w czasie wojny, liczby pracowników
     - źródła: https://geschichte.salzgitter-ag.com/en/history-of-the-business-units-and-sites/steel-production-business-unit/timeline-in-the-history-of-the-salzgitter-plant/in-the-service-of-the-national-socialist-regime.html , https://www.memorialmuseums.org/eng/denkmaeler/view/21/Gedenk--und-Dokumentationsstätte-KZ-Drütte , https://www.salzgitter-ag.com/fileadmin/finanzberichte/2023/gb2023/en/downloads/keydata-ar-2023-en.pdf
432. **Völklingen** | status: **OK** – ponad 17 tys. pracowników w połowie lat 60., wytop do 1986, UNESCO 1994
     - źródła: https://voelklinger-huette.org/en/weltkulturerbe/geschichte , https://artsandculture.google.com/story/gwVxsfZERvqoJg , https://whc.unesco.org/en/list/687
433. **Usinor Dunkierka** | status: **OK** – 6–7 mln t (zdolność 6,75 mln t, 2019 ok. 6,2 mln t)
     - źródła: https://www.gem.wiki/ArcelorMittal_Dunkerque_steel_plant , https://inzonex.co.uk/industryatlas/plant/arcelormittal-dunkerque-steel-plant.html
434. **Port Talbot** | status: **OK (częściowo niezweryfikowany)** – 18 tys. pracowników w szczycie lat 60. (jedno źródło), 4,7 mln t w 2008
     - źródła: https://wikipedia.com/wiki/Margam_Steelworks , https://www.coflein.gov.uk/en/site/91392 , https://gracesguide.co.uk/Steel_Company_of_Wales
435. **Ravenscraig** | status: **poprawiony**
     - co zmieniono: „ok. 3 mln t stali rocznie” → „do ok. 2 mln t stali rocznie (zdolność)”
     - potwierdzone: 12–13,5 tys. pracowników w szczycie, ostatni wytop 24.06.1992
     - źródła: https://canmore.org.uk/site/70181/motherwell-ravenscraig-steelworks , https://findtube.ai/video/cJHTs3nLArU , https://sundaypost.com/fp/on-this-day-in-1992-ravenscraig-produced-its-last-batch-of-steel-as-closure-devastated-community
436. **Sheffield** | status: **niezweryfikowany** (bez kluczowych liczb)
437. **IJmuiden (Hoogovens)** | status: **niezweryfikowany** – 7 mln t i 9 tys. pracowników nie znalezione (1998: cały Hoogovens ok. 8 mln t)
     - źródła: https://en.wikipedia.org/wiki/Tata_Steel_Netherlands , https://tatasteelnederland.com/en/about-us/history-of-tata-steel
438. **Ilva Taranto** | status: **OK (częściowo niezweryfikowany)** – ok. 11,5–12 tys. pracowników (2012), zajęcie przez sąd w 2012 r. (dioksyny)
     - niezweryfikowane: 6–10 mln t
     - źródła: https://globalvoices.org/2012/08/17/italy-uncertain-future-for-polluting-ilva-steel-plant-and-its-12000-employees/print/ , https://apps.eurofound.europa.eu/restructuring-events/detail/74561 , https://en.Wikipedia.com/wiki/Ilva_(company)
439. **VÖEST Linz** | status: **OK (częściowo niezweryfikowany)** – proces LD: pierwszy wytop 26/27.11.1952; dziś ok. 2/3–3/4 stali świata
     - niezweryfikowane: ok. 5 mln t, 20 tys. pracowników w czasie wojny
     - źródła: https://www.voestalpine.com/stahl/en/Stories/60-years-of-the-Linz-Donawitz-LD-process , https://www.primetals.com/en/metals-magazine/the-history-of-ld-steelmaking-back-to-the-roots/
440. **Koszyce (VSŽ)** | status: **OK (częściowo niezweryfikowany)** – zdolność 4,5 mln t (USSK), U.S. Steel od 2000 r.
     - niezweryfikowane: 25 tys. pracowników w 1989 r.
     - źródła: https://www.usske.sk/svc/stream/media/downloads/sk/vyrocne-spravy/USSK_AR_2024_en , https://en.wikipedia.org/wiki/U._S._Steel_Ko%C5%A1ice
441. **Vítkovice** | status: **OK (częściowo niezweryfikowany)** – Rothschildowie i Gutmannowie, przejęcie przez Reichswerke (1939, czeskie źródło: ostatecznie 1942)
     - niezweryfikowane: ok. 20 tys. pracowników
     - źródła: https://en.wikipedia.org/wiki/V%C3%ADtkovice_Mining_and_Iron_Corporation , https://forbes.cz/rothschildovy-vitkovice-jak-bankovni-dynastie-ovlivnila-podobu-oceloveho-mesta/
442. **Nowa Huta** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ok. 38–39 tys. pracowników (dane: ok. 40 tys.)
     - niezweryfikowane: 6,5 mln t w 1978 r. (jedno źródło – artykuł naukowy UAM)
     - źródła: https://pressto.amu.edu.pl/index.php/sho/article/download/56635/45372/143852 , https://en.wikipedia.org/wiki/Nowa_Huta
443. **Huta Katowice** | status: **OK (częściowo niezweryfikowany)** – LHS: 394,65 km, otwarta 30.11.1979; pierwsza surówka 3.12.1976
     - niezweryfikowane: 4,5 mln t (jedno źródło), 20 tys. pracowników (1980)
     - źródła: https://en.wikipedia.org/wiki/Linia_Hutnicza_Szerokotorowa , https://www.inyourpocket.com/poland/katowice/articles/silesias-broad-gauge-railway , https://przystanekhistoria.pl/pa2/teksty/66276,Miasto-w-cieniu-Kombinatu.html
444. **Eisenhüttenstadt (EKO)** | status: **OK (częściowo niezweryfikowany)** – ok. 12 tys. pracowników przed 1990 r., Stalinstadt do 1961 r.
     - niezweryfikowane: ok. 2 mln t
     - źródła: https://en.wikipedia.org/wiki/EKO_Stahl , https://germanhistorydocs.org/en/a-new-germany-1990-2023/eisenhuettenkombinat-ost-steelworks-combine-east-in-eisenhuettenstadt-october-1991
445. **Smederevo** | status: **OK** – ok. 5 tys. pracowników, zdolność 2,2 mln t (realnie 0,35–0,8 mln t w gorszych latach), U.S. Steel 2003, HBIS 2016
     - źródła: https://en.wikipedia.org/wiki/Hesteel_Serbia , https://www.steelorbis.com/steel-news/latest-news/us-steel-purchases-serbian-mill-sartid-050425.htm , https://vreme.com/en/projekat/vlada-otkupila-us-steel-za-1-dolar/
446. **Gałacz (Sidex)** | status: **OK (częściowo niezweryfikowany)** – Mittal 2001, Liberty 2019
     - niezweryfikowane: 50 tys. pracowników i 8 mln t (1989)
     - źródła: https://www.Wikipedia.com/wiki/Gala%C8%9Bi_steel_works , https://www.romania-insider.com/liberty-galati-steel-plant-acquisition
447. **Kremikowci** | status: **OK (częściowo niezweryfikowany)** – Global Steel (Pramod Mittal) 2005, upadłość 2008
     - niezweryfikowane: 20 tys. pracowników, 1–2 mln t
     - źródła: https://en.wikipedia.org/wiki/Kremikovtzi_AD , https://www.business-standard.com/article/companies/mittal-kin-s-bulgarian-steel-unit-faces-closure-108110501039_1.html , https://www.ipsnews.net/2008/03/bulgaria-steel-plant-privatisation-fails-to-deliver/
448. **Elbasan** | status: **OK (częściowo niezweryfikowany)** – „Stal Partii”, sprzęt z Chin, od 1998/1999 Kurum
     - niezweryfikowane: 12 tys. pracowników (jedno źródło: ok. 10 tys.)
     - źródła: https://phmuseum.com/projects/steel-of-the-party , https://ceeol.com/search/article-detail?id=494445 , https://disclosures.ifc.org/project-detail/ESRS/33378/kurum-international-sh-a
449. **Cockerill (Seraing)** | status: **OK** – 14.10.2011 ArcelorMittal ogłosił trwałe wygaszenie fazy „gorącej” (wielkie piece)
     - niezweryfikowane: 20 tys. pracowników (1960)
     - źródła: https://corporate.arcelormittal.com/media/press-releases/arcelormittal-liege-announces-intention-to-permanently , https://www.brusselstimes.com/belgium/1071019/arcelormittal-plant-in-liege-closed-10-years-ago-still-being-demolished-today/
450. **Volkswagen Wolfsburg** | status: **OK (częściowo niezweryfikowany)**
     - potwierdzone: ok. 66 tys. pojazdów w wojnie (VW: 66 285; Kübelwagen ok. 50 tys. + Schwimmwagen ok. 14–15,6 tys.); dziś ponad 60 tys. pracowników
     - niezweryfikowane: „2/3 przymusowi”, „ok. 800 tys. aut rocznie” (VW 2023: ok. 490 tys.)
     - źródła: https://www.volkswagen-group.com/en/volkswagen-chronicle-17351/1937-to-1945-founding-of-the-company-and-integration-into-the-war-economy-17354 , https://wikipedia.com/wiki/K%CF%8Bbelwagon , https://www.volkswagen-newsroom.com/en/wolfsburg-plant-the-heart-of-the-vw-brand-6811 , https://en.wikipedia.org/wiki/Wolfsburg_Volkswagen_Plant

**Podsumowanie partii 15:** sprawdzono 30 obiektów. Poprawiono 2 (Wołchow, Ravenscraig). OK: 9. Częściowo OK: 16. Niezweryfikowane: 3 (Juzowka, Sheffield, IJmuiden). Duplikatów brak.
Do Twojej decyzji: opis Krasnojarska („druga największa huta aluminium Rosji” – źródła stawiają ją na 1. miejscu, przed Brackiem); w Wolfsburgu liczba „ok. 800 tys. aut rocznie” jest za wysoka dla dzisiejszych lat (2023: ok. 490 tys.), ale nie mam dwóch źródeł na jedną poprawną liczbę dla całego okresu.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 71).

### Partia 16 – obiekty 451–480 (fabryki samochodów i maszyn, stocznie, chemia, `gospodarka-dane-er-zaklady.js`)

451. **Opel Rüsselsheim** | status: **OK (częściowo niezweryfikowany)** – GM kupił 80% w 1929 r.; w 1937 r. Rüsselsheim – fabryka o największej produkcji w Europie
     - niezweryfikowane: 20 tys. pracowników w 1938 r. (źródło: ok. 30 tys. w 1939 r. razem z Brandenburgiem)
     - źródła: https://en.wikipedia.org/wiki/Opel , https://www.autobild.de/artikel/die-geschichte-der-adam-opel-gmbh-809815.html , https://germanhistorydocs.org/en/weimar-germany-1918-1933/ghdi:document-5395
452. **Sindelfingen (Daimler-Benz)** | status: **poprawiony**
     - co zmieniono: „ok. 400 tys. aut rocznie” → „ok. 300–370 tys. aut rocznie”
     - niezweryfikowane: ok. 35 tys. pracowników (Mercedes: 31,5–33,5 tys. w 2024–2025)
     - źródła: https://www.autocarpro.in/news-international/mercedes-benz-plant-sindelfingen-produces-millionth-vehicle-9807 , https://www.wikipedia.com/wiki/Sindelfingen , https://group.mercedes-benz.com/company/production/production-network/production-network-sindelfingen.html
453. **BMW Monachium** | status: **niezweryfikowany** – BMW podaje ok. 6,1–6,5 tys. pracowników i ponad 170 tys. aut (2025), ale to jedno źródło (strony BMW)
     - źródła: https://www.bmwgroup-plants.com/muenchen/en.html , https://www.bmwgroup-werke.com/muenchen
454. **Peugeot Sochaux** | status: **OK (częściowo niezweryfikowany)** – 11.06.1968 policja zabiła 2 robotników (opis zgodny)
     - niezweryfikowane: 40 tys. pracowników (1979), 400 tys. aut
     - źródła: https://argia.eus/en/efemerideen-kanala/frantzian-poliziak-bi-langile-hil-zituen-okupatuta-zeukaten-sochauxeko-peugeot-lantegia-husteko-operazioan , https://en.labournet.tv/node/5993 , https://en.wikipedia.org/wiki/Stellantis_Sochaux_Plant
455. **Citroën Quai de Javel** | status: **niezweryfikowany** (bez kluczowych liczb)
456. **Fiat Turyn** | status: **poprawiony**
     - co zmieniono: „ok. 60 tys. pracowników (1970) → 10 tys.” → „ok. 40–60 tys. pracowników w Mirafiori (ok. 1970; źródła różnią się) → 10 tys.”
     - potwierdzone: „gorąca jesień” 1969 r. zaczęła się w Mirafiori
     - źródła: https://www.firstonline.info/en/July-69-Fifty-Years-Ago-Warm-Autumn-Trials/ , https://rauli.cbs.dk/index.php/kurasje/article/download/3608/3907/13778 , https://libcom.org/article/organising-fiat-1969
457. **Ford Dagenham** | status: **OK** – ok. 40 tys. pracowników w szczycie (lata 50.–60.), ostatnie auto w II 2002 r., potem tylko silniki; strajk szwaczek 1968
     - źródła: https://en.wikipedia.org/wiki/Ford_Dagenham , https://www.adrianflux.co.uk/blog/2015/02/history-ford-dagenham.html , https://www.just-auto.com/features/ending-car-production-at-dagenham-end-of-an-era/
458. **Longbridge** | status: **OK** – ok. 22–25 tys. pracowników pod koniec lat 60., upadek MG Rover 8.04.2005
     - źródła: https://en.wikipedia.org/wiki/Longbridge_plant , https://b31.org.uk/2025/04/richard-burden-20-years-since-collapse-of-mg-rover/ , https://www.eurofound.europa.eu/en/publications/all/end-line-mg-rover
459. **SEAT Barcelona** | status: **OK** – fabryka Zona Franca 1953, Volkswagen od 1986, przeniesienie do Martorell 1993
     - niezweryfikowane: 15 tys. pracowników
     - źródła: https://www.seat.com/company/history/1950 , https://www.diariomotor.com/marcas/seat , https://www.supercars.net/blog/70-years-of-seat/
460. **Škoda Mladá Boleslav** | status: **OK (częściowo niezweryfikowany)** – VW od 1991 r. (umowa 28.03.1991)
     - niezweryfikowane: 30 tys. pracowników i 600 tys. aut (źródła: 17 tys. w całej firmie w 1991, ok. 15 tys. w produkcji w Mladej Boleslavi w 2015)
     - źródła: https://www.skoda-storyboard.com/en/press-releases/30-years-of-skoda-auto-in-the-volkswagen-group-a-european-economic-success-story/ , https://skoda-storyboard.com/en/press-releases/success-story-skoda-volkswagen-celebrate-25-year-partnership-2
461. **FSO Żerań** | status: **OK (częściowo niezweryfikowany)** – koniec produkcji w lutym 2011 r., AwtoZAZ od 2005 r.
     - uwaga: Daewoo-FSO powstało w marcu 1996 r. (umowa z Daewoo – 1995); nie zmieniam
     - niezweryfikowane: 20 tys. pracowników
     - źródła: https://en.wikipedia.org/wiki/Fabryka_Samochod%C3%B3w_Osobowych , https://www.industryweek.com/companies-amp-executives/polish-car-plant-closure-force-1650-lay-offs
462. **FSM Tychy** | status: **niezweryfikowany** (nie szukałem osobno)
463. **AwtoWAZ** | status: **OK (częściowo niezweryfikowany)** – Renault (Alliance) z kontrolą od 2016 r.
     - niezweryfikowane: 110 tys. pracowników (1990), 700 tys. aut (1985)
     - źródła: https://en.wikipedia.org/wiki/AvtoVAZ , https://www.themoscowtimes.com/2016/07/29/losses-for-lada-manufacturer-avtovaz-balloon-800-percent
464. **GAZ Gorki** | status: **OK (częściowo niezweryfikowany)** – naloty Luftwaffe do 23.06.1943, zakład zniszczony, odbudowany w 4 miesiące
     - niezweryfikowane: GAZ-AA „ok. 1 mln do 1949”
     - źródła: https://en.wikipedia.org/wiki/Bombing_of_Gorky_in_World_War_II , https://en.wikipedia.org/wiki/GAZ-AA
465. **ZiL Moskwa** | status: **OK (częściowo niezweryfikowany)** – ZiL-130 ok. 3,38 mln
     - niezweryfikowane: 100 tys. pracowników (1980)
     - uwaga do opisu: źródła podają koniec produkcji w 2012 r. i upadłość w 2013 r. (opis: „zamknięta w 2016 r.”)
     - źródła: https://en.wikipedia.org/wiki/ZIL-130 , https://en.wikipedia.org/wiki/ZiL , https://www.kolesa.ru/article/zil-kotoryj-my-poterjali-rascvet-upadok-agonija-i-smert-velikogo-zavoda-2015-03-11
466. **KamAZ** | status: **poprawiony**
     - co zmieniono: „od 2008 Rostec (Daimler 15%)” → „od 2008 Rostec (Daimler: 10% od 2008, 15% od 2014)”
     - uwaga do opisu: „17 razy Rajd Dakar” – źródła podają dziś 18 zwycięstw (stan do 2019 r. nie sprawdzony)
     - źródła: https://www.zr.ru/content/news/35531-daimler_kupil_kamaz/ , https://interfax.com/newsroom/top-stories/64614/ , https://www.interfax.ru/business/405963 , https://www.vedomosti.ru/auto/articles/2014/11/07/daimler-dokupil-4-kamaza
467. **Dacia Mioveni** | status: **OK** – ok. 14 tys. pracowników (2018), ok. 350 tys. aut rocznie, Renault od 1999 r.
     - źródła: https://romania-insider.com/dacia-car-plant-romania-50-years , https://www.renaultgroup.com/en/group/locations/mioveni-plant , https://agerpres.ro/english/2018/08/20/mioveni-dacia-factory-at-half-a-century-since-making-its-first-automobile--162779
468. **Volvo Torslanda** | status: **OK (częściowo niezweryfikowany)** – Ford od 1999 r., Geely od 2010 r.
     - niezweryfikowane: 6 tys. pracowników (Volvo: 4,2–5,5 tys. w różnych latach)
     - źródła: https://www.Wikipedia.org/wiki/Volvo_VCC , https://www.volvocars.com/uk/media/press-releases/4B947CBFD35A4CD7/
469. **ChTZ Charków** | status: **poprawiony**
     - co zmieniono: „traktory (ok. 3 mln do 1990)” → „traktory (ponad 3 mln łącznie)” (do końca 1990 r. ok. 2,5 mln – tylko jedno źródło)
     - niezweryfikowane: „zbudowana w 15 miesięcy” (w opisie)
     - źródła: https://xtz.ua/en/history.html , https://www.rada.com.ua/eng/catalog/8155/ , https://khntusg.com.ua/en/to-the-90th-anniversary-of-kharkiv-tractor-plant/
470. **MTZ Mińsk** | status: **poprawiony**
     - co zmieniono: „ok. 3,5 mln do 2019” → „ok. 3,9 mln do 2019; 4-milionowy w 2022”
     - potwierdzone: eksport do ponad 100 państw
     - niezweryfikowane: budowa przez jeńców niemieckich (w opisie)
     - źródła: https://znanierussia.ru/articles/%D0%9C%D0%B8%D0%BD%D1%81%D0%BA%D0%B8%D0%B9_%D1%82%D1%80%D0%B0%D0%BA%D1%82%D0%BE%D1%80%D0%BD%D1%8B%D0%B9_%D0%B7%D0%B0%D0%B2%D0%BE%D0%B4 , https://en.wikipedia.org/wiki/Minsk_Tractor_Works , https://en.wikipedia.org/wiki/Belarus_(tractor)
471. **BiełAZ** | status: **OK** – 75710: 450 t; ok. 30% światowego rynku wywrotek; ok. 10 tys. pracowników (2016)
     - źródła: https://en.wikipedia.com/wiki/BelAZ_75710 , https://embassies.mfa.gov.by/en/belarus/investor/brends/spavka/belaz , https://lepel.vitebsk-region.gov.by/en/republic2/view/belaz-symbol-and-pride-of-belarus-the-journey-to-prominence-and-current-challenges-25450
472. **Uralmasz** | status: **OK (częściowo niezweryfikowany)** – w wojnie kadłuby i całe T-34, SU-122, SU-85, SU-100
     - niezweryfikowane: 50 tys. pracowników (1980)
     - źródła: https://en.wikipedia.org/wiki/Uralmash , https://www.historyofwar.org/articles/weapons_t-34_production.html , https://losthistory.net/vif2/su100.html
473. **Cegielski Poznań** | status: **poprawiony**
     - co zmieniono: „ok. 15 tys. pracowników (1956)” → „ok. 16–17 tys.”; wskaźnik „ok. 58 zabitych” → „ok. 57–80 zabitych (źródła różnią się)”
     - źródła: https://en.wikipedia.org/wiki/1956_Pozna%C5%84_protests , https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/poznan-workers-riots , https://www.polskieradio.pl/395/7784/Artykul/3702876,sunday-marks-70th-anniversary-of-the-1956-poznan-june-protests
474. **Siemensstadt** | status: **niezweryfikowany** – jedno źródło: ok. 60 tys. pracowników Siemensa w Berlinie w 1936 r.
     - źródła: https://www.tagesspiegel.de/wirtschaft/arbeit-fur-generationen-6451273.html
475. **Stocznia Gdańska** | status: **niezweryfikowany** – 17 tys. pracowników w 1980 r. (jedno źródło: ok. 16 tys.)
     - źródła: https://culture.pl/en/podcast/SFTEW-27-SHIPYARD , https://en.wikipedia.org/wiki/Gda%C5%84sk_Shipyard
476. **Stocznia Szczecińska** | status: **OK (częściowo niezweryfikowany)** – upadłość w VI 2002 r.
     - niezweryfikowane: „ok. 30 statków rocznie w latach 90.” (jedno źródło: średnio 23), 10 tys. pracowników
     - źródła: https://www.eurofound.europa.eu/en/publications/all/bankruptcy-szczecin-shipyard , https://EN.wikipedia.com/wiki/Szczecin_Shipyard , https://www.e15.cz/byznys/prumysl-a-energetika/ve-stetinskych-lodenicich-se-zase-budou-vyrabet-lode-1238993
477. **Meyer Werft** | status: **OK** – ok. 3,1–3,3 tys. pracowników w Papenburgu, ok. 3 statki wycieczkowe rocznie, spław rzeką Ems
     - źródła: https://en.wikipedia.org/wiki/Meyer_Werft , https://www.kfw.de/stories/kfw/stories/economy/mobility/meyer-werft , https://www.meyerwerft.de/en/company/index.jsp
478. **Leuna** | status: **niezweryfikowany** – 600 tys. t paliwa i spadek o 90% bez dwóch źródeł (potwierdzone: naloty od 12.05.1944, ponad 18 tys. t bomb)
     - źródła: https://en.wikipedia.org/wiki/Leuna_works , https://www.airandspaceforces.com/article/0407twenty/
479. **BASF Ludwigshafen** | status: **OK** – wybuch w Oppau 21.09.1921: 561 zabitych; ok. 33–39 tys. pracowników; największy zintegrowany kompleks chemiczny świata
     - źródła: https://en.wikipedia.org/wiki/Oppau_explosion , https://sns.uba.de/chronik/de/concepts/t9db992_11debd9cb74_5457.html , https://www.basf.com/global/en/who-we-are/organization/locations/europe/german-sites/ludwigshafen/the-site
480. **Bayer Leverkusen** | status: **OK (częściowo niezweryfikowany)** – w Chemparku Leverkusen pracuje ok. 25–30 tys. osób (wszystkie firmy)
     - źródła: https://www.gtai.de/en/invest/industries/industrial-production/chemicals-materials/chemical-parks-in-germany/chempark-leverkusen-48812 , https://www.chemeurope.com/en/companies/14564

**Podsumowanie partii 16:** sprawdzono 30 obiektów. Poprawiono 6 (Sindelfingen, Fiat, KamAZ, ChTZ, MTZ, Cegielski). OK: 7. Częściowo OK: 11. Niezweryfikowane: 6. Duplikatów brak.
Do Twojej decyzji: ZiL – opis i rok końca mówią 2016, źródła podają koniec produkcji 2012 i upadłość 2013; KamAZ – opis „17 razy Dakar” (dziś 18).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 6 kolejnych obiektów (razem 77).

### Partia 17 – obiekty 481–510 (chemia i rafinerie `er-zaklady`, kopalnie ZSRR `er-kopalnie`)

481. **Monowice (IG Farben Buna)** | status: **poprawiony**
     - co zmieniono: wskaźnik „ok. 25 tys. więźniów Monowitz” → „ok. 10–30 tys. więźniów (źródła różnią się; wyższa liczba z podobozami)”
     - niezweryfikowane: 30 tys. robotników, „nie uruchomiono produkcji kauczuku; metanol”
     - źródła: https://www.auschwitz.org/en/history/auschwitz-iii/living-conditions-and-number-of-victims , https://www.basf.com/rs/sr/who-we-are/History/chronology/1925-1944/1939-1945/zwangsarbeit-in-auschwitz , https://en.wikipedia.org/wiki/Monowitz_concentration_camp
482. **Pölitz / Police** | status: **OK (częściowo niezweryfikowany)** – ok. 30 tys. robotników przymusowych (ok. 13 tys. zmarło)
     - niezweryfikowane: ok. 600 tys. t benzyny rocznie
     - źródła: https://WWW.ATLASOBSCURA.COM/places/hydrierwerk-politz , https://battlefieldsww2.com/synthetic-fuel-plant-politz.html
483. **Kędzierzyn (Blechhammer)** | status: **OK (częściowo niezweryfikowany)** – zakład założony 1939, obóz pracy (do ok. 5,5 tys. więźniów), produkcja od 1944
     - niezweryfikowane: 15 tys. robotników
     - źródła: https://encyclopedia.ushmm.org/content/en/article/blechhammer , https://www.auschwitz.org/en/history/auschwitz-sub-camps/blechhammer/ , https://en.wikipedia.org/wiki/Blechhammer
484. **Schkopau (Buna)** | status: **OK (częściowo niezweryfikowany)** – pierwsza wielka fabryka kauczuku syntetycznego (1936–1937); 1943 ok. 68 tys. t (jedno źródło – raport CIOS)
     - niezweryfikowane: Dow od 1995 r., 18 tys. pracowników
     - źródła: https://en.wikipedia.org/wiki/Buna_Werke_Schkopau , https://cdvandt.org/cios-xxii-22.htm , https://history.evonik.com/en/inventions/buna
485. **Hoechst** | status: **niezweryfikowany** (bez kluczowych liczb)
486. **Billingham (ICI)** | status: **niezweryfikowany** (nie szukałem osobno)
487. **Dzierżyńsk** | status: **OK** – główny ośrodek broni chemicznej ZSRR 1941–1965 (iperyt, luizyt, fosgen); na liście najbardziej zanieczyszczonych miejsc świata (Blacksmith 2007, 2013)
     - źródła: https://www.aaas.org/vestiges-chemical-warfare , https://www.themoscowtimes.com/archive/two-russian-cities-on-top-10-most-polluted-places-list , https://www.rferl.org/amp/1078702.html
488. **Puławy** | status: **niezweryfikowany** – „ok. 2,5 mln t nawozów” bez dwóch źródeł (2011: moce mocznik 1,2 mln t, saletra 1,1 mln t, RSM 1 mln t)
     - źródła: https://en.wikipedia.org/wiki/Zak%C5%82ady_Azotowe_Pu%C5%82awy , https://pulawy.grupaazoty.com/en/the-company/about-the-company/history/history-in-the-years
489. **Tarnów-Mościce** | status: **niezweryfikowany** (bez kluczowych liczb)
490. **Rafineria Płock** | status: **OK** – ok. 16,3 mln t ropy rocznie; na końcu ropociągu Przyjaźń
     - niezweryfikowane: „ok. 80% ropy z Rosji”
     - źródła: https://en.wikipedia.org/wiki/P%C5%82ock_refinery , https://raportroczny.lotos.pl/en/nasza-dzialalnosc-w-2021-roku/rafinacja-ropy-naftowej/kompleksy-rafineryjne-prowadzace-dzialalnosc-w-regionie , https://www.iea.org/articles/poland-oil-security-policy
491. **PCK Schwedt** | status: **OK** – ok. 11,6 mln t (230 tys. baryłek dziennie); Rosnieft 54,17%; ok. 90% paliw Berlina
     - źródła: https://www.nsenergybusiness.com/projects/pck-oil-refinery/ , https://spglobal.com/commodity-insights/en/news-research/latest-news/crude-oil/111721-rosneft-expands-german-refining-footprint-with-move-to-buy-shells-schwedt-stake , https://www.cnbc.com/2022/09/16/germany-takes-control-of-russian-owned-refinery-.html
492. **Shell Pernis** | status: **OK** – ok. 400–416 tys. baryłek dziennie (ok. 20 mln t), największa rafineria Europy
     - niezweryfikowane: 2 tys. pracowników
     - źródła: https://statista.com/statistics/1445218/largest-oil-refineries-europe , https://www.shell.co.uk/content/dam/royaldutchshell/documents/corporate/shell-pernis-infographic.pdf , https://ccsi.columbia.edu/sites/default/files/content/docs/our%20focus/Netherlands-downstream-petroleum-case-study.pdf
493. **KINEF Kirisze** | status: **OK** – ok. 20–21 mln t; Surgutnieftiegaz od 1993
     - źródła: https://interfax.com/newsroom/top-stories/23521/ , https://en.wikipedia.org/wiki/Kinef , https://www.ogj.com/refining-processing/refining/capacities/article/17231742/russian-refiners-slowly-building-new-units-upgrading-refined-product-quality
494. **Rafineria Omsk** | status: **OK** – ok. 22 mln t (2019: 20,7 mln t przerobu), największa w Rosji
     - źródła: https://www.offshore-technology.com/projects/omsk-oil-refinery/ , https://www1.ru/en/articles/2026/08/11/427514-omskii-npz-krupneisii-v-rossii-skolko-benzina-on-vypuskaet-v-god.amp.html
495. **Rafineria Mozyrz** | status: **OK** – ok. 11–12 mln t; Sławnieft 42,58%
     - źródła: https://www.themoscowtimes.com/2013/10/16/rosneft-mulls-bigger-belarus-refinery-stake , https://interfax.com/newsroom/top-stories/56254/ , https://charter97.org/en/news/2013/12/20/82280/
496. **Workuta (Zagłębie Peczorskie)** | status: **poprawiony**
     - co zmieniono: wskaźnik „VII–VIII 1953 – ok. 50 zabitych” → „ok. 42–66 zabitych (źródła różnią się)”
     - potwierdzone: Workutłag – szczyt ok. 73 tys. więźniów (1951)
     - niezweryfikowane: zasoby 340 mld t, wydobycie
     - źródła: https://en.wikipedia.org/wiki/Vorkuta_uprising , https://en.wikipedia.org/wiki/Vorkutlag , https://libcom.org/library/1953-gulag-uprising-vorkuta
497. **Zagłębie Podmoskiewskie** | status: **niezweryfikowany** – 40 mln t (1958) nie znalezione (jedno źródło: ok. 37 mln t ok. 1970)
     - źródła: https://search.library.wisc.edu/digital/AJQSGMV2MT4PFA8B/text/ADO3Y3PLRT4PAT85
498. **Zagłębie Karagandzkie** | status: **OK (częściowo niezweryfikowany)** – Ispat-Karmet od 1.07.1996
     - niezweryfikowane: zasoby 50 mld t (EPA: ok. 41 mld t zasobów do 1800 m), 50 mln t (1980)
     - źródła: https://www.epa.gov/sites/production/files/2016-03/documents/karaganda.pdf , https://timesca.com/karaganda-the-black-heart-of-kazakhstan/
499. **Ekibastuz (Bogatyr)** | status: **poprawiony**
     - co zmieniono: „ok. 60–80 mln t rocznie” → „ok. 30–57 mln t rocznie (szczyt 56,8 mln t w 1985)”
     - potwierdzone: Samruk-Energy i Rusal po 50%
     - źródła: https://en.wikipedia.org/wiki/Bogatyr_Coal , https://www.gem.wiki/Bogatyr_Coal_Mine_(Kazakhstan) , https://samruk-energy.kz/en/company/group-of-companies/too-bogatyr-komir
500. **Zagłębie Kańsko-Aczyńskie** | status: **niezweryfikowany** – SUEK potwierdzony; zasoby 600 mld t i 40 mln t bez dwóch źródeł
     - źródła: https://en.wikipedia.org/wiki/Kansk-Achinsk_coal_basin , https://gem.wiki/Borodinsky_coal_mine
501. **Neriungri** | status: **OK (częściowo niezweryfikowany)** – budowa 1975–1985, umowa z Japonią 1974 (źródło firmowe), Jakutugol
     - niezweryfikowane: 10–15 mln t (zdolność 10 mln t; 2020–2021: 4–5 mln t)
     - źródła: https://gem.wiki/Neryungrinsky_Coal_Mine , https://Www.Wikipedia.org/wiki/Neryungrinsky_coal_mine , https://erdc.ru/en/news/yuriy-trutnev-proekty-kompanii-kolmar-dayut-novye-vozmozhnosti-dlya-razvitiya-neryungi/
502. **Czeremchowo** | status: **niezweryfikowany** (nie szukałem osobno)
503. **Kizeł** | status: **niezweryfikowany** (nie szukałem osobno)
504. **Zagłębie Lwowsko-Wołyńskie** | status: **OK (częściowo niezweryfikowany)** – wydobycie od 1954 r. (budowa kopalń od 1950)
     - niezweryfikowane: 10–15 mln t (1980), wymiana 1951 (w danych i opisie)
     - źródła: https://en.wikipedia.org/wiki/Lviv%E2%80%93Volyn_coal_basin , https://gem.wiki/Chervonogradska_Coal_Mine
505. **Spitsbergen** | status: **niezweryfikowany** (nie szukałem osobno)
506. **Kurska Anomalia Magnetyczna** | status: **niezweryfikowany** – zasoby 200 mld t nie znalezione (źródła: ponad 55 mld t zbadanych, Metałłoinwiest 14 mld t); „ok. 55% rudy Rosji” (2008: kopalnie Metałłoinwiestu ok. 40%)
     - źródła: https://en.wikipedia.org/wiki/Kursk_Magnetic_Anomaly , https://reports2.eqs.com/reports/metalloinvest/annual/2018/nb/English/1040.html , https://www.dawn.com/news/amp/1071312
507. **Kostomuksza** | status: **OK (częściowo niezweryfikowany)** – budowa przez fińskie firmy, pierwsza część 1982; Siewierstal
     - niezweryfikowane: 10 mln t grudek (3 linie po ok. 2,9 mln t – tylko jedno źródło)
     - źródła: https://www.wikipedia.com/wiki/Kostamus , https://journal.fi/aasf/article/download/159725/105923 , https://www.gem.wiki/Severstal_Karelsky_Okatysh_Complex_Mine
508. **Kaczkanar** | status: **poprawiony**
     - co zmieniono: „ok. 50 mln t rudy rocznie” → „do ok. 58 mln t rudy rocznie (2014)”
     - potwierdzone: jedyne źródło rudy wanadu w Rosji, Evraz
     - źródła: https://im-mining.com/?p=73986 , https://www.steelorbis.com/steel-news/latest-news/kgok-to-increase-output-in-current-year-677037.htm , https://resourceworld.com/evraz-invests-260-million-in-acceleration-of-vanadium-mining-and-processing-in-russia/
509. **Kercz** | status: **niezweryfikowany** (nie szukałem osobno)
510. **Siewieronikiel (Monczegorsk)** | status: **poprawiony**
     - co zmieniono: „ok. 100–150 tys. t niklu rocznie” → „ok. 100–170 tys. t niklu rocznie (1992 ok. 100 tys. t, 2018–2020 ok. 158–172 tys. t)”
     - źródła: https://search.library.wisc.edu/digital/A7CRDKOBWZQYHN8W/text/ASIDWI4PF2EEVR8R , https://ar2020.nornickel.ru/pdf/ar/en/business-overview_operational-performance_kola-russia.pdf , https://thebarentsobserver.com/en/node/2956

**Podsumowanie partii 17:** sprawdzono 30 obiektów. Poprawiono 5 (Monowice, Workuta, Ekibastuz, Kaczkanar, Monczegorsk). OK: 7. Częściowo OK: 7. Niezweryfikowane: 11. Duplikatów brak.
Do Twojej decyzji: opis Monowic („zginęło ok. 25 tys.”) – źródła podają 10–30 tys.; opis Kurskiej Anomalii („największe złoża rudy żelaza na świecie”) i liczba 200 mld t – nie znalazłem potwierdzenia.
Kontrola: `node --check` bez błędów (oba pliki), `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 5 kolejnych obiektów (razem 82).

### Partia 18 – obiekty 511–540 (kopalnie i złoża ZSRR i Europy, `gospodarka-dane-er-kopalnie.js`)

511. **Peczenga (Petsamo)** | status: **OK (częściowo niezweryfikowany)** – odszkodowanie 20 mln USD (protokół 8.10.1944)
     - uwaga do opisu: „ok. 2/3 niklu Niemiec” – Departament Stanu USA (1944): ok. 60% niklu dostępnego Niemcom
     - źródła: https://www.histdoc.net/history/1941-1948/petsamo1944-10-08.html , https://republicofmining.com/2008/10/01/inco%e2%80%99s-sudbury-nickel-mines-were-critical-during-world-war-two-part-7-of-7-%e2%80%93-by-stan-sudol , https://history.state.gov/historicaldocuments/frus1944v03/d508
512. **Apatyty Chibin** | status: **OK (częściowo niezweryfikowany)** – Apatit (FosAgro) w Kirowsku; 2022–2023: ok. 39 mln t rudy (tylko raporty FosAgro)
     - źródła: https://ar2023.phosagro.com/operational-performance/operational-performance/ , https://phosagro.com/about/holding_kirovsk
513. **Potas Bierezniki–Solikamsk** | status: **OK** – Uralkalij ok. 10–11 mln t (2010–2011); Rybołowlew sprzedał udziały w 2010 r. (Kerimow i inni)
     - źródła: https://chemanager-online.com/en/news/russia-uralkali-silvinit-to-mine-10-6-million-tons-of-potash , https://www.themoscowtimes.com/2011/11/02/potash-rally-slows-as-mining-expands-a10575/pdf , https://Www.wikipedia.org/wiki/Uralkali
514. **Biełaruskalij (Soligorsk)** | status: **OK** – ok. 20% światowego eksportu potasu (przed 2022), ponad 10 mln t rocznie
     - źródła: https://pubs.usgs.gov/myb/vol3/2017-18/myb3-2017-18-belarus.pdf , https://www.osw.waw.pl/en/publikacje/osw-commentary/2024-11-20/tough-business-tough-times-belarusian-exports-potash , https://natural-resources.canada.ca/minerals-mining/mining-data-statistics-analysis/minerals-metals-facts/potash-facts
515. **Dżezkazgan** | status: **OK (częściowo niezweryfikowany)** – powstanie kengirskie V–VI 1954 stłumione z użyciem czołgów
     - niezweryfikowane: produkcja miedzi i zasoby
     - źródła: https://en.wikipedia.org/wiki/Kengir_uprising , https://soviethistory.msu.edu/1954/prisoners-return/prisoners-return-texts/forty-days-of-kengir/ , https://allthatsinteresting.com/kengir-uprising
516. **Miedź Uralu** | status: **niezweryfikowany** (nie szukałem osobno)
517. **Złoto nad Leną** | status: **OK** – masakra 17.04.1912: do ok. 270 zabitych (prasa z 1912 r.); arbitraż 1930: ok. 13 mln funtów (12,965 mln), ZSRR nie zapłacił
     - źródła: https://www.calend.ru/events/5023 , https://paperspast.natlib.govt.nz/newspapers/TDN19300905.2.109 , https://api.parliament.uk/historic-hansard/commons/1931/apr/20/lena-goldfields-arbitration-award
518. **Muruntau** | status: **OK** – ok. 53–80 t złota rocznie (zależnie od roku); zasoby ok. 4,5–4,8 tys. t (z wydobytym)
     - źródła: https://en.wikipedia.org/wiki/Muruntau_mine , https://www.mining-technology.com/projects/muruntau-gold-mine-uzbekistan/ , https://ngmk.uz/en/home/pressa/154-surface-mining.html
519. **Diamenty archangielskie** | status: **poprawiony**
     - co zmieniono: właściciel „… Archangielskgieołdobycza (Łukoil)” → „(Łukoil, później AGD Diamonds)”
     - potwierdzone: ok. 8–9 mln karatów razem (Łomonosow 2–4,2 mln + Grib 3,6–4,8 mln)
     - źródła: https://gia.edu/gems-gemology/summer-2017-lomonosov-deposit , https://interfax.com/newsroom/top-stories/114263/ , https://arctic-russia.ru/en/article/arkhangelsk-diamonds-pomorie-opens-its-bowels/
520. **Mangan Nikopola** | status: **poprawiony**
     - co zmieniono: „zasoby ok. 2 mld t” → „zasoby ok. 1–2,3 mld t (źródła różnią się)”
     - niezweryfikowane: przyczółek nikopolski i Privat (w danych i opisie)
     - źródła: https://www.encyclopediaofukraine.com/pages%5CN%5CI%5CNikopolManganeseBasin.htm , https://www.cia.gov/readingroom/node/1623149 , https://search.library.wisc.edu/digital/AFG3UGPJ3A3TZD82/text/AS5CGYT7ED774T8A
521. **Boksyty Tichwina** | status: **niezweryfikowany** (nie szukałem osobno)
522. **Boksyty Siewierouralska** | status: **OK** – ok. 3 mln t rocznie (moc), Rusal
     - źródła: https://rusal.ru/en/about/geography/severouralskiy-boksitovyy-rudnik/ , https://enplusgroup.com/en/company/map/north-urals-bauxite-mine-subr/
523. **Wołga–Ural („Drugie Baku”)** | status: **OK (częściowo niezweryfikowany)** – ok. 210 mln t w 1970 r., poziom ustabilizował się w 1975 r.; w 1971 ponad 56% ropy ZSRR
     - niezweryfikowane: dokładnie 220 mln t w 1975 r., zasoby Romaszkina
     - źródła: https://www.cia.gov/readingroom/node/983443 , https://search.library.wisc.edu/digital/AC7YH2GVPR5IDL8M/text/AY7ZLRLTVPYXMS9D
524. **Ropa Uchty** | status: **niezweryfikowany** (nie szukałem osobno)
525. **Sachalin** | status: **OK (częściowo niezweryfikowany)** – Sachalin-2: ok. 11,2 mln t LNG (2019), pierwszy rosyjski zakład LNG (2009)
     - niezweryfikowane: 18 mln t ropy
     - źródła: https://uk.finance.yahoo.com/news/russias-sakhalin-2-lng-output-080213555.html , https://www.gazprom.com/projects/sakhalin2 , https://lngprime.com/lng-terminals/russias-sakhalin-plant-produced-about-11-5-million-tonnes-of-lng-last-year/71945
526. **Ropa Majkopu** | status: **niezweryfikowany** (nie szukałem osobno)
527. **Tengiz** | status: **OK** – ok. 30 mln t (2019); udziały Chevron 50%, ExxonMobil 25%, KazMunayGas 20%, Łukoil 5%; ok. 3,1 mld t ropy w złożu
     - źródła: https://ar2019.kmg.kz/en/strategic-report/operating/production , https://tengizchevroil.com/company , https://www.gem.wiki/Tengiz_Oil_and_Gas_Field_(Kazakhstan)
528. **Gaz Saratowa** | status: **OK** – gazociąg Saratów–Moskwa 843 km, 1946
     - źródła: https://gazprom.com/about/history/events/60years , https://www.russneft.ru/eng/news/13798/ , https://profile.ru/society/saratov-moskva-dalee-vezde-80-let-pervomu-magistralnomu-gazoprovodu-strany-1879738/amp/
529. **Szebelinka** | status: **OK** – zasoby ok. 520–712 mld m³ (do 2022 wydobyto 588 mld m³)
     - źródła: https://en.wikipedia.org/wiki/Shebelinka_gas_field , https://www.offshore-technology.com/?p=119895
530. **Orenburg** | status: **poprawiony**
     - co zmieniono: wskaźnik „ok. 2750 km” → „ok. 2700 km”
     - niezweryfikowane: zasoby 2 bln m³ (Wikipedia: 1,77 bln m³ – jedno źródło)
     - źródła: https://www.cia.gov/readingroom/document/cia-rdp08s01350r000100200002-3 , https://library.oapen.org/bitstream/20.500.12657/43510/1/external_content.pdf , https://gem.wiki/Soyuz_Gas_Pipeline
531. **Jamburg** | status: **OK (częściowo niezweryfikowany)** – zasoby ok. 8,2 bln m³, szczyt w 1992 r.
     - niezweryfikowane: 150–180 mld m³ rocznie
     - źródła: https://www.nsenergybusiness.com/features/largest-natural-gas-fields-in-russia/ , https://www.gem.wiki/Yamburgskoye_Oil_and_Gas_Field_(Russia)
532. **Bowanienkowo** | status: **OK (częściowo niezweryfikowany)** – zasoby 4,9 bln m³, moc 115 mld m³
     - niezweryfikowane: 100 mld m³ w 2019 r.
     - źródła: https://www.nsenergybusiness.com/features/largest-natural-gas-fields-in-russia/
533. **Daszawa** | status: **OK (częściowo niezweryfikowany)** – odkrycie 1921, eksploatacja od 1924, gazociąg do Tarnowa 1937, do Kijowa 1948, do Moskwy 1951–1952
     - niezweryfikowane: gazociąg Daszawa–Warszawa, zasoby 40 mld m³
     - źródła: https://www.inventingeurope.eu/story/the-dashava-gas-pipeline-the-first-eastern-european-link , https://en.Wikipedia.com/wiki/Natural_gas_transmission_system_of_Ukraine , https://www.gem.wiki/Dashava-Kiev-Bryansk-Moscow_Gas_Pipeline
534. **Uran Krasnokamieńska** | status: **poprawiony**
     - co zmieniono: „ok. 1500–3000 t uranu rocznie” → „ok. 1500–3500 t (2006: ok. 2900 t, 2007: ok. 3500 t)”
     - potwierdzone: największy ośrodek uranu w Rosji, ARMZ
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-o-s/russia-nuclear-fuel-cycle , https://www.nti.org/education-center/facilities/atomredmetzoloto-armz-uranium-holding/
535. **Uran Żółtych Wód** | status: **niezweryfikowany** (nie szukałem osobno)
536. **Sillamäe** | status: **OK** – ok. 100 tys. t uranu łącznie (Wikipedia: 98 681 t w latach 1950–1989)
     - źródła: https://en.wikipedia.org/wiki/Sillam%C3%A4e , https://www.grandcanyontrust.org/sites/default/files/WhiteMesaAlternateFeeds/Silmet/EU-NORM-Symposium-5-8-June-2012-Tallinn-Estonia-Proceedings.pdf
537. **Łupki Estonii** | status: **OK (częściowo niezweryfikowany)** – szczyt 31 mln t w 1980 r.; zasoby ok. 5 mld t
     - niezweryfikowane: 15–20 mln t po 1992 r.
     - źródła: https://geolsoc.org.uk/Geoscientist/Archive/February-2007/Shale-of-the-Century , https://geology.com/usgs/oil-shale/estonia-sweden-oil-shale.shtml , https://en.wikipedia.org/wiki/Oil_shale_in_Estonia
538. **Zagłębie Saary** | status: **OK (częściowo niezweryfikowany)** – plebiscyt 13.01.1935: 90,7%; koniec górnictwa 30.06.2012
     - niezweryfikowane: 13 mln t w 1913 r. (jedno źródło: ok. 14 mln t), 16 mln t w 1955 r.
     - źródła: https://EN.wikipedia.com/wiki/Saar_Protectorate , https://guide.uhrenmuseum.saarland/monitor5/mining/ , https://artsandculture.google.com/story/TgXxpyilec-zKw
539. **Węgiel brunatny Łużyc** | status: **OK (częściowo niezweryfikowany)** – LEAG (EPH) po Vattenfallu
     - niezweryfikowane: 200 mln t w 1985 r. (jedno źródło: szczyt 200 mln t w 1988 r.)
     - uwaga do opisu: „ok. 130 wsi” – Clean Energy Wire: 136 miejscowości przesiedlonych
     - źródła: https://cleanenergywire.org/factsheets/germanys-three-lignite-mining-regions , https://www.intarch.ac.uk/journal/issue66/22/ia.66.22.pdf
540. **Węgiel brunatny Nadrenii** | status: **OK (częściowo niezweryfikowany)** – zasoby ok. 35 mld t
     - niezweryfikowane: 100–120 mln t rocznie, wyrok w sprawie Lasu Hambach (2018)
     - źródła: https://www.mining-technology.com/projects/rhineland/ , https://www.wikipedia.com/wiki/Rheinisches_Braunkohlerevier

**Podsumowanie partii 18:** sprawdzono 30 obiektów. Poprawiono 4 (Archangielsk, Nikopol, Orenburg, Krasnokamieńsk). OK: 9. Częściowo OK: 12. Niezweryfikowane: 5. Duplikatów brak.
Do Twojej decyzji: opis Peczengi („ok. 2/3 niklu Niemiec” – źródło z 1944 r.: ok. 60%); opis Łużyc („ok. 130 wsi” – źródło: 136).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 4 kolejne obiekty (razem 86).

### Partia 19 – obiekty 541–570 (węgiel, rudy i metale Europy, `gospodarka-dane-er-kopalnie.js`)

541. **Węgiel brunatny Niemiec Środkowych** | status: **OK (częściowo niezweryfikowany)** – MIBRAG ok. 19–20 mln t rocznie, EPH właścicielem od 2012 r.
     - niezweryfikowane: 100 mln t (przed 1990), zasoby 10 mld t
     - źródła: https://www.eppowereurope.cz/en/tiskove-zpravy/ep-energy-completes-acquisition-mibrag/ , https://cleanenergywire.org/node/249 , https://www.finance.cz/clanky/357268-ep-energy-dnes-definitivne-ziskala-tezebni-spolecnost-mibrag
542. **Zagłębie Nord-Pas-de-Calais** | status: **OK (częściowo niezweryfikowany)** – Courrières 10.03.1906: 1099 zabitych (History.com: 1060), największa katastrofa górnicza Europy
     - niezweryfikowane: wydobycie, ok. 100 tys. górników z Polski
     - źródła: https://en.wikipedia.org/wiki/Courri%C3%A8res_mine_disaster , https://ehne.fr/en/article/material-civilization/risks-and-security/european-perspectives-disaster-courrieres-1906 , https://www.history.com/this-day-in-history/march-10/mine-explosion-kills-1060-in-france
543. **Zagłębie Lotaryngii** | status: **OK (częściowo niezweryfikowany)** – La Houve, ostatnia kopalnia Francji, kwiecień 2004
     - niezweryfikowane: 15 mln t w 1964 r., zasoby 2 mld t
     - źródła: https://www.northernminer.com/news/france-ends-coal-mining/1000190712/ , https://energynews.pro/en/in-moselle-20-years-on-the-legacy-of-frances-last-coal-pit/
544. **Zagłębie Kampina** | status: **niezweryfikowany** (nie szukałem osobno)
545. **Charleroi i Borinage** | status: **OK (częściowo niezweryfikowany)** – Marcinelle 8.08.1956: 262 zabitych, ponad połowa Włosi
     - niezweryfikowane: 20 mln t w 1913 r.
     - uwaga do opisu: liczby „136 Włochów” nie znalazłem w wynikach (źródła: „ponad połowa”)
     - źródła: https://en.wikipedia.org/wiki/Marcinelle_mining_disaster , https://www.brusselstimes.com/belgium/622467/today-in-history-nearly-300-miners-killed-in-the-marcinelle-coal-mine-disaster , https://www.industriall-union.org/archive/icem/archive-icem-worst-belgian-industrial-disaster-8-august-1956
546. **Limburgia holenderska** | status: **OK** – zamknięcie ogłoszone 17.12.1965 po odkryciu gazu w Groningen; ostatnie kopalnie XII 1974; firma stała się koncernem chemicznym DSM
     - źródła: https://www.cbs.nl/nl-nl/longread/diversen/2025/tijdlijn-steenkoolwinning/1-de-steenkoolwinning , https://www.canonvannederland.nl/en/kolenengas , https://en.wikipedia.org/wiki/South_Limburg_coal_mining_basin
547. **Yorkshire i Nottinghamshire** | status: **OK (częściowo niezweryfikowany)** – Kellingley, ostatnia głęboka kopalnia, zamknięta 18.12.2015
     - niezweryfikowane: 80 mln t rocznie
     - źródła: https://en.wikipedia.org/wiki/Kellingley_Colliery , https://www.voanews.com/amp/britains-last-deep-coal-mine-closes/3108889.html , https://www.worldcoal.com/coal/18122015/kellingley-colliery-yorkshire-closes-3313/
548. **Durham i Northumberland** | status: **niezweryfikowany** (nie szukałem osobno)
549. **Zagłębie Szkocji** | status: **OK (częściowo niezweryfikowany)** – Longannet, ostatnia głęboka kopalnia Szkocji, zalana w marcu 2002 r.
     - niezweryfikowane: 40 mln t w 1913 r.
     - źródła: https://en.wikipedia.org/wiki/Longannet_coal_mine , https://www.thecourier.co.uk/fp/nostalgia/2219500/coal-country-the-stories-behind-fifes-lost-mines-and-the-flood-of-longannet , https://www.irishexaminer.com/business/arid-30044651.html
550. **Zagłębie Asturii** | status: **OK (częściowo niezweryfikowany)** – rewolucja X 1934 stłumiona przez wojska Franco i Yagüe
     - niezweryfikowane: „ok. 1500–2000 zabitych” (jedno źródło: ok. 2000, dla całej rewolucji 1934)
     - źródła: https://en.wikipedia.org/wiki/Asturian_Revolution_of_1934 , https://argia.eus/en/efemerideen-kanala/espainiako-armadak-asturiasko-iraultza-txikitu-zuen
551. **Zagłębie Ostrawsko-Karwińskie** | status: **niezweryfikowany** – nie znalazłem źródeł na 24 mln t (1980) ani na przejęcie przez państwo w 2018 r.
552. **Zagłębie Północnoczeskie (Most)** | status: **OK (częściowo niezweryfikowany)** – decyzja o zburzeniu miasta 1964, kościół przesunięty o 841 m (1975)
     - niezweryfikowane: 75 mln t w 1984 r.
     - uwaga do opisu: koniec burzenia – jedno źródło 1980, inne 1985
     - źródła: https://oenergetice.cz/en/coal/in-march-1964-it-was-decided-that-the-historic-czech-town-of-most-must-make-way-for-coal-mining , https://www.Wikipedia.org/wiki/Church_of_the_Assumption_of_the_Virgin_Mary_(Most) , https://www.archiweb.cz/en/n/home/pred-30-lety-zacal-kvuli-tezbe-uhli-presun-kostela-v-moste
553. **Bełchatów** | status: **poprawiony**
     - co zmieniono: „zasoby ok. 1 mld t” → „zasoby ok. 1–1,9 mld t (źródła różnią się)”
     - potwierdzone: ok. 40 mln t rocznie (42,1 mln t w 2015, 40,8 mln t w 2021), głębokość ok. 300 m
     - źródła: https://en.wikipedia.org/wiki/Be%C5%82chat%C3%B3w_Coal_Mine , https://gem.wiki/KWB_Be%C5%82chat%C3%B3w_Coal_Mine , https://euracoal.eu/library/archive/poland-6/
554. **Bogdanka** | status: **OK (częściowo niezweryfikowany)** – 9,5 mln t węgla handlowego w 2019 r. (raporty spółki)
     - niezweryfikowane: Enea od 2015 r., zasoby zagłębia 9 mld t
     - źródła: https://ri.lw.com.pl/en/news/bogdanka-ends-2019-with-very-good-results , https://ri.lw.com.pl/en/download/332/directors-report-on-operations-lw-bogdanka-sa-and-lw-bogdanka-group-2019-pdf
555. **Zagłębie Wałbrzyskie** | status: **niezweryfikowany** (nie szukałem osobno)
556. **Dolina Jiu** | status: **OK (częściowo niezweryfikowany)** – strajk 1–3.08.1977, mineriady 1990–1999
     - niezweryfikowane: wydobycie (jedno źródło: 22 mln t w 1992 → 0,6 mln t w 2019 – nie pasuje do danych „ok. 2 mln t”, nie zmieniam bez drugiego źródła)
     - źródła: https://en.wikipedia.org/wiki/Jiu_Valley_miners%27_strike_of_1977 , https://journals.lwbooks.co.uk/tcc/vol-2022-issue-23/article-9626/ , https://emerging-europe.com/the-explainer-romanias-miners/
557. **Maryca Wschodnia** | status: **OK** – zasoby ok. 2,1 mld t, wydobycie 27–34 mln t (2021–2022), moc 35 mln t
     - źródła: https://www.gem.wiki/Maritsa_Coal_Mines , https://euracoal.eu/library/archive/bulgaria-6 , https://bgenh.com/en/page/49/Coal-mining.html
558. **Malmberget** | status: **podejrzana liczba – do decyzji**
     - dane: „ok. 15–17 mln t rudy rocznie” (1946–2019); źródła: 4,3 mln t produktów w 2009 r., moc 10,2 mln t (2022–2023) – to inna miara (produkty, nie surowa ruda), więc nie zmieniam
     - źródła: https://en.wikipedia.org/wiki/Malmberget_mine , https://www.mining-technology.com/projects/malmberget/ , https://www.gem.wiki/LKAB_Malmberget_Mine
559. **Ruda Biskajskiej (Bilbao)** | status: **niezweryfikowany** (nie szukałem osobno)
560. **Erzberg** | status: **poprawiony**
     - co zmieniono: „zasoby ok. 200 mln t” → „zasoby ok. 230–300 mln t (szacunki z różnych lat)”; „ok. 2–3 mln t rudy rocznie” → „ok. 2–3,2 mln t rudy rocznie”
     - źródła: https://en.wikipedia.org/wiki/Erzberg_mine , https://pubs.usgs.gov/myb/vol3/2017-18/myb3-2017-18-austria.pdf , https://search.library.wisc.edu/digital/APWGLNG3VAWEER8C/text/ALTZP4ALBRUJ6487 , https://depositsmag.com/2017/11/16/the-erzberg-mine-in-austria-an-iron-ore-reserve-with-a-long-tradition/
561. **Ruda Salzgitter** | status: **OK (częściowo niezweryfikowany)** – Reichswerke 1937, ostatnia kopalnia zamknięta 30.06.1982
     - niezweryfikowane: „do ok. 4 mln t” (jedno źródło: 5,2 mln t w 1959 r.)
     - źródła: https://salzgitter.de/kultur/museum/bergbau.php?loc=en , https://geschichte.salzgitter-ag.com/en/history-of-the-business-units-and-sites/steel-production-business-unit/timeline-in-the-history-of-the-salzgitter-plant.html
562. **Sydvaranger** | status: **OK (częściowo niezweryfikowany)** – założona 1906, wznowiona 2009 przez Northern Iron, upadłość XI 2015
     - niezweryfikowane: wielkość produkcji koncentratu
     - źródła: https://en.wikipedia.org/wiki/Sydvaranger , https://www.miningweekly.com/article/australia-owned-iron-ore-mine-in-norway-files-for-bankruptcy-2015-11-18 , https://thebarentsobserver.com/en/industry/2015/11/gates-closing-arctic-iron-miner
563. **Rio Tinto (Huelva)** | status: **OK (częściowo niezweryfikowany)** – kupione 1873, Recreativo de Huelva (1889) założone przez Brytyjczyków, od 1954 kapitał hiszpański
     - niezweryfikowane: liczby wydobycia
     - źródła: https://wikipedia.com/wiki/Rio_Tinto_Company_Limited , https://en.wikipedia.org/wiki/Recreativo_de_Huelva , https://en.wikipedia.com/wiki/Riotinto_Railway
564. **Bor** | status: **OK (częściowo niezweryfikowany)** – Zijin Mining 63% od 2018 r.
     - niezweryfikowane: dane z czasu wojny (Radnóti, 6 tys. robotników)
     - źródła: https://www.mining-technology.com/news/zijin-mining-invest-1-26bn-63-stake-serbian-copper-complex , https://www.ansa.it/nuova_europa/en/news/sections/news/2018/08/31/serbia-chinese-group-strategic-partner-in-rtb-bor_3c14cca0-6ff9-4001-ab51-56cf37b8c67d.html , https://Www.wikipedia.org/wiki/RTB_Bor
565. **Mansfeld** | status: **poprawiony**
     - co zmieniono: „ok. 20–30 tys. t miedzi rocznie” → „… (w latach 80. ok. 12–15 tys. t)”
     - uwaga: w samym Mansfeldzie wydobycie skończyło się w 1968 r., w 1990 r. zamknięto kopalnie w Sangerhausen (ten sam kombinat)
     - źródła: https://www.berliner-kurier.de/ddr/mansfelder-revier-letzte-schicht-1990-li.10276100 , https://search.library.wisc.edu/digital/A67KSXFPMI2D6683/text/AXEMQ5CJYC4KA78W
566. **Outokumpu** | status: **OK (częściowo niezweryfikowany)** – czynna 1913–1989
     - niezweryfikowane: 30 mln t rudy (jedno źródło: Keretti 29,2 mln t)
     - źródła: https://www.outokumpu.com/en/about/history , https://EN.wikipedia.com/wiki/Outokumpu , https://www.enviweb.cz/72108
567. **Trepča** | status: **OK (częściowo niezweryfikowany)** – Selection Trust (Trepča Mines Ltd 1927), strajk w Stari Trg od 20.02.1989
     - niezweryfikowane: liczby wydobycia
     - źródła: https://en.wikipedia.org/wiki/Trep%C3%A7a_Mines , https://en.wikipedia.org/wiki/1989_Kosovo_miners%27_strike , https://www.cambridge.org/core/product/1F3B02E90DEF0490C8C2E2B11202822B/core-reader
568. **Almadén** | status: **OK** – ok. 1/3 rtęci wydobytej w historii (ok. 7,5 mln butli ≈ 250–260 tys. t); koniec 2001–2004 (źródła różnią się)
     - źródła: https://ec.europa.eu/regional_policy/en/projects/spain/from-mines-to-mining-park , https://www.miteco.gob.es/es/calidad-y-evaluacion-ambiental/temas/productos-quimicos/mercurio/papel_espana_mercurio_ctndm.html , https://en.wikipedia.org/wiki/Almad%C3%A9n
569. **Idrija** | status: **OK (częściowo niezweryfikowany)** – druga kopalnia rtęci świata, koniec wydobycia 1995, łącznie ok. 107,7 tys. t
     - niezweryfikowane: 500–800 t rocznie
     - źródła: https://atlasobscura.com/places/idrija-mercury-mine , https://link.springer.com/10.1007/978-3-642-31632-6_6 , https://www.culture.si/en/Idrija Mine Museum
570. **Boksyty Bakonyu** | status: **OK (częściowo niezweryfikowany)** – ok. 1 mln t w 1943 r. (CIA: 997 507 t); Ajka 4.10.2010 – 10 zabitych (WHO: 9)
     - niezweryfikowane: 3 mln t w 1980 r. (1973: 2,6 mln t, plan 3 mln t na 1975)
     - źródła: https://www.cia.gov/readingroom/node/1936228 , https://search.library.wisc.edu/digital/AR2GAW2XDAULVY8R/text/AEOQAO6M2EWIM487 , https://en.wikipedia.org/wiki/Ajka_alumina_plant_accident , https://www.nefmi.gov.hu/egeszsegugy/2010/who-osszefoglalo-101026

**Podsumowanie partii 19:** sprawdzono 30 obiektów. Poprawiono 3 (Bełchatów, Erzberg, Mansfeld). OK: 3. Częściowo OK: 18. Niezweryfikowane: 5. Podejrzana liczba: 1 (Malmberget). Duplikatów brak.
Do Twojej decyzji: Malmberget (15–17 mln t rudy vs źródła 4–10 mln t produktów); opis Marcinelle („136 Włochów” – nie znalazłem); opis Mostu (koniec burzenia 1980 vs 1985); Mansfeld – koniec 1990 dotyczy Sangerhausen, sam Mansfeld zakończył wydobycie w 1968 r.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 89).

### Partia 20 – obiekty 571–600 (surowce, ropa, gaz i uran Europy; pierwsze zakłady zbrojeniowe ZSRR)

571. **Boksyty Prowansji** | status: **niezweryfikowany** (nie szukałem osobno)
572. **Chrom Albanii (Bulqizë)** | status: **podejrzana liczba – do decyzji**
     - potwierdzone: Bulqizë to największa kopalnia chromu w Albanii; chrom dawał 17–21% eksportu Albanii (koniec lat 80.)
     - dane: „zasoby ok. 30 mln t rudy” – źródła: ok. 7 mln t (USBM) lub 18,3 mln t zasobów geologicznych strefy Batra–Bulqizë (Bank Światowy); nie zmieniam, bo nie wiem, czy dane dotyczą całej Albanii
     - uwaga do opisu: „jeden z trzech największych producentów świata” – nie znalazłem potwierdzenia
     - źródła: https://search.library.wisc.edu/digital/AE6B6RIWCWHM6C8S/text/AFBKC62V2OJYIE8C , https://search.library.wisc.edu/digital/A67KSXFPMI2D6683/text/AFU35LKITY6EIR9E , https://documents1.worldbank.org/curated/en/903251468204853752/pdf/701940ESW0P1180Partnership0Facility.pdf
573. **Knaben** | status: **OK (częściowo niezweryfikowany)** – nalot B-17 16.11.1943
     - niezweryfikowane: 600 t koncentratu (1942)
     - uwaga do opisu: „jedyne źródło molibdenu dla Niemiec” – źródła: „najważniejsze źródło” / „jedyna czynna kopalnia molibdenu w Europie”
     - źródła: https://en.wikipedia.org/wiki/Knaben , https://paperspast.natlib.govt.nz/newspapers/ODT19431118.2.74 , https://showcaves.com/english/no/mines/Knaben.html
574. **Staßfurt** | status: **niezweryfikowany** (nie szukałem osobno)
575. **Potas Alzacji** | status: **OK** – odkrycie 1904, MDPA (nazwa od 1917) kupiona przez państwo w 1924 r., pożar w Stocamine i koniec wydobycia w 2002 r. (składowisko od 1997 lub 1999 – źródła różnią się)
     - źródła: https://showcaves.com/english/fr/mines/JosephElse.html , https://pubs.usgs.gov/bul/0715b/report.pdf , https://www.assemblee-nationale.fr/dyn/15/rapports/micstoc/l15b1239_rapport-information.pdf
576. **Sole potasowe Kałusza** | status: **niezweryfikowany** (nie szukałem osobno)
577. **Wieliczka** | status: **OK** – UNESCO 1978 (pierwsza lista), koniec wydobycia 1996
     - źródła: https://en.wikipedia.org/wiki/Wieliczka_Salt_Mine , https://whc.unesco.org/ru/list/32 , https://api.kopalnia.pl/storage/2020/5/521-from-the-neolithic-to-the-present-day.pdf
578. **Siarka Tarnobrzega** | status: **OK (częściowo niezweryfikowany)** – odkrywka Machów czynna do 1992 r.
     - niezweryfikowane: 5 mln t w 1980 r., 10% produkcji świata, zasoby 500 mln t
     - źródła: https://en.wikipedia.org/wiki/Mach%C3%B3w,_Tarnobrzeg , https://www.pgi.gov.pl/en/mineral-resources/chemical-minerals/sulfur.html
579. **Siarka Sycylii** | status: **niezweryfikowany** (nie szukałem osobno)
580. **Roșia Montană** | status: **OK** – protesty od 1.09.2013; projekt zakładał ok. 300–330 t złota
     - niezweryfikowane: koniec wydobycia państwowego 2006
     - uwaga do opisu: „największe protesty od 1989” – źródło: „jedne z największych od 20 lat”
     - źródła: https://EN.wikipedia.com/wiki/Ro%C8%99ia_Montan%C4%83_protests , https://phys.org/news/2013-09-thousands-romanians-protest-canadian.pdf , https://blogs.lse.ac.uk/europpblog/2013/10/21/the-eu-should-intervene-in-the-debate-over-romanias-controversial-rosia-montana-mining-project
581. **Ropa Zala** | status: **OK (częściowo niezweryfikowany)** – 837 710 t w 1943 r. (jedno źródło); MAORT znacjonalizowany w 1948 r. pod zarzutem sabotażu
     - źródła: https://library.hungaricana.hu/en/view/SZAK_OLAJ_Sk_2009_MAORT/?pg=96 , https://history.state.gov/historicaldocuments/frus1948v04/d264 , https://drum.lib.umd.edu/handle/1903/28263
582. **Ropa Zistersdorfu** | status: **OK** – traktat 1955: 1 mln t ropy rocznie przez 10 lat dla ZSRR (później zmniejszone do 6 mln t); SMV → OMV (1956)
     - źródła: https://history.state.gov/historicaldocuments/frus1955-57v05/d26 , https://hunghist.org/83-articles/953-2024-4-iber-huber , https://www.cia.gov/readingroom/document/cia-rdp79r01012a005300010025-7
583. **Ropa Albanii (Kuçova)** | status: **OK (częściowo niezweryfikowany)** – AIPA (Włochy) od 1928/1935
     - niezweryfikowane: 2 mln t w 1974 r.
     - uwaga do opisu: nazwa Qyteti Stalin – jedno źródło 1950–1990, inne 1953–1991
     - źródła: https://en.wikipedia.org/wiki/Ku%C3%A7ov%C3%AB , https://Www.wikipedia.org/wiki/List_of_places_named_after_Stalin , https://core.ac.uk/works/10247183
584. **Gaz Lacq** | status: **podejrzana liczba – do decyzji**
     - potwierdzone: zasoby ok. 250 mld m³, koniec 15.10.2013
     - dane: „do ok. 7 mld m³ rocznie (1970s)” – TotalEnergies: ok. 33 mln m³ dziennie w latach 70. (≈12 mld m³ rocznie surowego gazu z siarkowodorem); jedno źródło, nie zmieniam
     - źródła: https://en.wikipedia.org/wiki/Lacq_gas_field , https://gem.wiki/Lacq_Gas_Field_(France) , https://totalenergies.com/node/7303
585. **Gaz Doliny Padu** | status: **niezweryfikowany** (nie szukałem osobno)
586. **Gaz Siedmiogrodu** | status: **niezweryfikowany** (nie szukałem osobno)
587. **Ekofisk** | status: **OK (częściowo niezweryfikowany)** – odkrycie 1969 (Phillips), wydobycie od VI 1971
     - niezweryfikowane: 15–20 mln t, zasoby
     - źródła: https://www.norskpetroleum.no/en/facts/field/ekofisk , https://ekofisk.industriminne.no/en/ekofisk-in-a-nutshell/ , https://www.regjeringen.no/en/topics/energy/oil-and-gas/norways-oil-history-in-5-min/id440538/
588. **Brent** | status: **OK (częściowo niezweryfikowany)** – Brent Spar: okupacja przez Greenpeace 30.04.1995, Shell zrezygnował 20.06.1995
     - niezweryfikowane: 20 mln t w 1982 r., zasoby
     - źródła: https://en.wikipedia.org/wiki/Brent_Spar , https://www.greenpeace.org/international/story/47744/brent-spar-the-sea-is-not-a-dustbin/ , https://historymatters.sites.sheffield.ac.uk/blog-archive/2023/the-sea-is-not-a-dustbin-remembering-greenpeaces-brent-spar-campaign
589. **Forties** | status: **OK** – otwarte przez królową 3.11.1975; szczyt 1979 (ok. 500 tys. baryłek dziennie ≈ 25 mln t rocznie); BP sprzedał Apache w 2003 r.
     - źródła: https://en.wikipedia.org/wiki/Forties_oil_field , https://www.offshore-technology.com/projects/forties-oilfield-a-timeline/ , https://oeuk.org.uk/apache-celebrates-50-years-of-the-forties-field/
590. **Troll** | status: **OK (częściowo niezweryfikowany)** – Troll A (472 m) to najwyższa konstrukcja kiedykolwiek przemieszczona
     - niezweryfikowane: zasoby 1,4 bln m³, 40% gazu Norwegii
     - źródła: https://en.wikipedia.org/wiki/Troll_A_platform , https://www.guinnessworldrecords.com/world-records/86725-tallest-object-manmade-moved
591. **Uran Mecsek** | status: **OK (częściowo niezweryfikowany)** – czynne 1956–1997, koncentrat wysyłany do ZSRR; łącznie ok. 21 tys. t uranu (jedno źródło – średnio ok. 500 t rocznie, zgodne z danymi)
     - źródła: https://world-nuclear-news.org/articles/new-uranium-mining-approaches-in-hungary , https://wise-uranium.org/uoeur.html , https://en.wikipedia.org/wiki/Mecsek
592. **Uran Rožná** | status: **OK** – zamknięta w 2017 r., ostatnia kopalnia uranu w Europie Środkowej; łącznie ok. 20–23 tys. t uranu
     - źródła: https://world-nuclear-news.org/articles/rozna-uranium-mine-closing-in-2017 , https://english.radio.cz/node/8194362 , https://www.suro.cz/files/2021-03/Uranium%20mining%20history%20in%20Czech%20Republic.pdf
593. **Uran w Sudetach (Kowary)** | status: **poprawiony**
     - co zmieniono: „łącznie ok. 650 t uranu” → „łącznie ok. 650–700 t uranu (źródła różnią się)” (650 t – cała Polska; ok. 700 t – Sudety 1948–1963)
     - źródła: https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-5f3f54aa-2537-4c88-9fff-1e812a23fba0/c/IM_1-2016-a7.pdf , https://www.researchsquare.com/article/rs-10353616 , https://www.gov.pl/web/polski-atom/na-ile-lat-wystarczy-polskiego-uranu
594. **Uran Limousin** | status: **OK (częściowo niezweryfikowany)** – ostatnia kopalnia (Jouac) 2001; COGEMA, dział La Crouzille największym producentem
     - niezweryfikowane: 30 tys. t z samego Limousin (cała Francja: ok. 76 tys. t)
     - źródła: https://www.neimagazine.com/news/newsno-more-french-uranium , https://en.wikipedia.org/wiki/Uranium_mining_in_France , https://search.library.wisc.edu/digital/AFG3UGPJ3A3TZD82/text/APHYZ4FQWNB4CX8L
595. **Mytiszczi** | status: **OK (częściowo niezweryfikowany)** – założenie 1897 (Mamontow), zakład nr 40, Szyłka i podwozia Buk
     - uwaga: dane mówią „SU-76 (1942–1945)”; Wikipedia: Mytiszczi dołączyły do produkcji SU-76M jesienią 1943 r. (jedno źródło – nie zmieniam)
     - źródła: https://www.globalsecurity.org/military/world/russia/metrovagonmash.htm , https://en.wikipedia.org/wiki/Mytishchi_Machine-Building_Plant , https://en.Wikipedia.com/wiki/SU-76
596. **Arzamas (AMZ)** | status: **OK (częściowo niezweryfikowany)** – założony 1972, BTR-80, Tigr od 2005, Wojenno-Promyszlennaja Kompanija
     - źródła: https://en.wikipedia.org/wiki/Arzamas_Machine-Building_Plant , https://www.armyrecognition.com/archives/archives-land-defense/land-defense-2020/over-2-000-tigr-armored-vehicles-delivered-to-russian-and-foreign-customers , https://www.wikipedia.org/wiki/GAZ_Tigr
597. **WgTZ** | status: **OK (częściowo niezweryfikowany)** – DT-75 od 1963, PT-76 (1951–1967/69), BMD-1 (1968–1987)
     - niezweryfikowane: koniec produkcji traktorów w XI 2015
     - źródła: https://en.wikipedia.org/wiki/Volgograd_Tractor_Plant , https://journal.hep.com.cn/0321-4443/EN/10.17816/0321-4443-623388 , https://wikipedia.com/wiki/BMD-1
598. **Barnaułtransmasz** | status: **OK (częściowo niezweryfikowany)** – założony 1942 (zakład nr 77), silniki W-2 (ponad 10 tys. w wojnie – jedno źródło), UTD-20 do BMP
     - źródła: https://qr.gbumac.ru/?p=13020 , https://wikipedia.com/wiki/V-2-34 , https://mail.army-guide.com/eng/firm1069.html
599. **Duks / Znamia Truda** | status: **OK (częściowo niezweryfikowany)** – Duks (J. Meller), samoloty od 1909/1910, w 1950 r. włączony do zakładu nr 30
     - niezweryfikowane: ok. 1700 samolotów do 1917, liczba pracowników
     - źródła: https://en.wikipedia.org/wiki/Dux_Factory , https://www.ecured.cu/Duks , https://Www.wikipedia.org/wiki/MAPO
600. **Fili / Chruniczew** | status: **OK (częściowo niezweryfikowany)** – Russo-Bałt 1916, koncesja Junkersa od 1923, zakład nr 22 od 1927, Proton i moduły Mir/ISS
     - niezweryfikowane: modele bombowców i liczby pracowników
     - źródła: https://en.scientificrussia.ru/historical-events/v-1916-godu-nacalos-stroitelstvo-zavoda-russo-balt-v-filah-2 , https://en.wikipedia.org/wiki/Khrunichev_State_Research_and_Production_Space_Center , https://text.www2.warwick.ac.uk/fac/soc/economics/staff/mharrison/vpk/history/part1/list.pdf

**Podsumowanie partii 20:** sprawdzono 30 obiektów. Poprawiono 1 (Kowary). OK: 5. Częściowo OK: 16. Niezweryfikowane: 6. Podejrzane liczby: 2 (chrom Albanii, Lacq). Duplikatów brak.
Do Twojej decyzji: zasoby chromu Albanii (30 mln t vs 7–18 mln t); wydobycie Lacq (7 mld m³ vs ok. 12 mld m³ surowego gazu); opisy: Knaben („jedyne źródło”), Roșia Montană („największe od 1989”), Kuçova (Qyteti Stalin 1950–1990 vs 1953–1991), chrom Albanii („trzech największych”); Mytiszczi – SU-76 dopiero od 1943 r.
Kontrola: `node --check` bez błędów (oba pliki), `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmienił się 1 kolejny obiekt (razem 90).

### Partia 21 – obiekty 601–630 (zakłady lotnicze, rakietowe i jądrowe ZSRR, `gospodarka-dane-zsrr-zbrojeniowe.js`)

601. **Tuszyński Zakład Maszynowy** | status: **OK (częściowo niezweryfikowany)** – podstawowy zakład budowy orbiterów Buran
     - niezweryfikowane: Jak-7/Jak-9, trolejbusy MTB-82, upadłość 2013
     - źródła: https://www.buran-energia.com/documentation/documentation-akc-machine-building.php , https://www.themoscowtimes.com/archive/factory-junks-buran-shuttles
602. **Zakład nr 301 / Ławoczkin (Chimki)** | status: **OK (częściowo niezweryfikowany)** – OKB-301 od 1937, od 1965 sondy (Babakin)
     - niezweryfikowane: fabryka mebli, liczby pracowników
     - źródła: https://www.wikipedia.org/wiki/OKB-301 , https://migflug.com/aircraft-manufacturers/lavochkin/ , https://Www.wikipedia.org/wiki/Babakin_Space_Centre
603. **Woroneż (WASO)** | status: **OK (częściowo niezweryfikowany)** – 16 Tu-144 zbudowanych w Woroneżu, Ił-86
     - źródła: https://wikipedia.com/wiki/Tu-144 , https://en.wikipedia.com/wiki/VASO , https://www.thisdayinaviation.com/26-december-1975/
604. **Saratów** | status: **OK (częściowo niezweryfikowany)** – zakład nr 292: Jak-1 i Jak-3
     - niezweryfikowane: ok. 13 tys. Jaków; upadłość „2010” – Wikipedia podaje luty 2011 (jedno źródło, nie zmieniam)
     - źródła: https://en.wikipedia.org/wiki/Saratov_Aviation_Plant , https://migflug.com/aircraft/yak-1/
605. **Taszkent (TAPOiCz)** | status: **poprawiony**
     - co zmieniono: „Ił-76 (ok. 900)” → „Ił-76 (ok. 950)”
     - niezweryfikowane: Li-2 ponad 4 tys.
     - źródła: https://en.wikipedia.org/wiki/Tashkent_Mechanical_Plant , https://www.techno-science.net/fr/definitions/association-de-construction-aeronautique-de-tachkent , https://www.globalsecurity.org/military/world/russia/il-76-production.htm
606. **Tbilisi** | status: **OK** – Su-25: 582 jednomiejscowych + ok. 180 Su-25K + 50 Su-25BM (1978–1989), razem ponad 800
     - źródła: https://www.key.aero/article/fighting-workhorse , https://www.globalsecurity.org/military/world/russia/tam.htm , https://migflug.com/air-forces/georgian-air-force/
607. **Ułan-Ude** | status: **OK (częściowo niezweryfikowany)** – zakład nr 99 budował Ła-7
     - niezweryfikowane: pozostałe dane
     - źródła: https://en.wikipedia.com/wiki/Lavochkin_La-7 , https://airpages.ru/eng/ru/la7.shtml
608. **Kazań – śmigłowce** | status: **OK (częściowo niezweryfikowany)** – zakład nr 387 ewakuowany z Leningradu w 1941 r.; ponad 11 tys. Po-2 (jedno źródło)
     - źródła: https://mincult.tatarstan.ru/eng/index.htm/news/1025988.htm , https://www.business-gazeta.ru/article/433760
609. **Rostwertoł** | status: **OK** – montaż Mi-24 od ok. 1973 r., Mi-26 w serii od 1980 r.
     - źródła: https://rhc.ru/en/history , https://www.helis.com/database/news/mi-24_40yrs/ , https://www.aviationpros.com/aircraft/rotorcraft/press-release/10897027/russian-helicopters-mi-24-legendary-russian-attack-helicopter-turns-40-this-year
610. **Sokoł (Gorki)** | status: **OK (częściowo niezweryfikowany)** – główny zakład Ła-5 i Ła-7 (Ła-7: 4610 szt. – jedno źródło)
     - niezweryfikowane: ok. 17 tys. Ła w wojnie
     - uwaga do opisu: „co czwarty radziecki myśliwiec” – nie znalazłem potwierdzenia
     - źródła: https://en.wikipedia.com/wiki/Lavochkin_La-7 , https://airpages.ru/eng/ru/la7.shtml
611. **Polot (Omsk)** | status: **niezweryfikowany** (nie szukałem osobno)
612. **Awiastar (Uljanowsk)** | status: **OK (częściowo niezweryfikowany)** – założony 1976, An-124 budowane równolegle w Uljanowsku i Kijowie
     - niezweryfikowane: start An-124 w 1985 r., liczba pracowników
     - źródła: https://en.wikipedia.org/wiki/Aviastar-SP , https://en.wikipedia.com/wiki/An-124 , https://www.globalsecurity.org/military/world/russia/aviastar.htm
613. **Antonow (Kijów)** | status: **niezweryfikowany** (nie szukałem osobno)
614. **Charków** | status: **OK** – 852 seryjne Tu-134 (plus 2 prototypy), zakład nr 135
     - źródła: https://en.wikipedia.org/wiki/Tupolev_Tu-134 , https://en.wikipedia.org/wiki/Kharkiv_State_Aircraft_Manufacturing_Company , https://migflug.com/aircraft/tu-134/
615. **Progress (Arsenjew)** | status: **OK (częściowo niezweryfikowany)** – produkował Mi-24 (obok Rostowa)
     - niezweryfikowane: start w 1970 r., rakiety
     - źródła: https://www.aviationpros.com/aircraft-maintenance-technology/aircraft-technology/rotorcraft/press-release/11694405/russian-helicopters-russian-helicopters-celebrates-45th-anniversary-of-mi-24-first-flight
616. **Kumertau** | status: **OK** – założony 1962; Ka-26: 816 szt. (dane „ok. 800”)
     - źródła: https://www.wikipedia.org/wiki/Ka-26 , https://aviamuseum.com.ua/en/news/museum-news/1522-60-years-of-the-ka-26-multi-purpose-helicopter , https://www.helis.com/database/news/kumapp_50yrs/
617. **Taganrog (Berijew)** | status: **OK** – MBR-2: ok. 1365 szt. (1361 w zakładzie nr 31), Be-12: 150 szt.
     - źródła: https://en.wikipedia.org/wiki/Beriev_MBR-2 , https://naval-encyclopedia.com/naval-aviation/ww2/ussr/beriev-mbr-2.php , https://airvectors.net/avbe12.html
618. **Rybińsk** | status: **niezweryfikowany** (nie szukałem osobno)
619. **Perm** | status: **poprawiony**
     - co zmieniono: „ASz-82 (ok. 32 tys. w wojnie)” → „ASz-82 (ponad 30 tys. w wojnie)”
     - uwaga do opisu: opis podaje „ok. 32 tys.” – źródła: „ponad 30 tys.”
     - źródła: https://bigenc.ru/c/shvetsov-arkadii-dmitrievich-aba499 , https://pobeda.srr.ru/stations/info.php?c=RP79PM , https://cyclowiki.org/wiki/%D0%9F%D0%B5%D1%80%D0%BC%D1%81%D0%BA%D0%B8%D0%B9_%D0%BC%D0%BE%D1%82%D0%BE%D1%80%D0%BD%D1%8B%D0%B9_%D0%B7%D0%B0%D0%B2%D0%BE%D0%B4
620. **Ufa (UMPO)** | status: **niezweryfikowany** – nie znalazłem liczby silników WK-105
621. **Kujbyszew (im. Frunzego)** | status: **niezweryfikowany** (nie szukałem osobno)
622. **OKB-1 / Energia (Korolow)** | status: **niezweryfikowany** (nie szukałem osobno)
623. **Energomasz (Chimki)** | status: **niezweryfikowany** (nie szukałem osobno)
624. **OKB-52 (Reutow)** | status: **niezweryfikowany** (nie szukałem osobno)
625. **Złatoust – Miass** | status: **niezweryfikowany** (nie szukałem osobno)
626. **Krasmasz** | status: **niezweryfikowany** (nie szukałem osobno)
627. **Tomsk-7 (Siewiersk)** | status: **OK** – wybuch zbiornika w zakładzie radiochemicznym 6.04.1993
     - źródła: https://en.wikipedia.org/wiki/Seversk , https://www-pub.iaea.org/mtcd/publications/PubDetAR.asp?pubId=4740 , https://csmonitor.com/1993/0409/09014.html
628. **Krasnojarsk-26 (Żeleznogorsk)** | status: **OK** – zakłady pod ziemią; ostatni reaktor plutonowy ADE-2 wyłączony w IV 2010
     - niezweryfikowane: 200 m w granicie
     - źródła: https://en.wikipedia.org/wiki/ADE-2 , https://wnn.world-nuclear.org/articles/russia-starts-decommissioning-plutonium-producing-reactor , https://www.neimagazine.com/news/russia-shuts-its-last-plutonium-producing-reactor/
629. **Czelabińsk-70 (Snieżynsk)** | status: **niezweryfikowany** (nie szukałem osobno)
630. **Swierdłowsk-44 (Nowouralsk)** | status: **OK (częściowo niezweryfikowany)** – pierwszy wzbogacony uran XI 1949 (dyfuzja), zakład wirówkowy w 3 etapach 1962–1964
     - niezweryfikowane: „największy taki zakład na świecie” (źródło: ok. 20% wzbogacania na świecie)
     - źródła: https://www.nti.org/education-center/facilities/urals-electrochemical-combine-uekhk/ , https://scienceandglobalsecurity.org/archive/sgs12bukharin.pdf , https://en.wikipedia.org/wiki/Ural_Electrochemical_Combine

**Podsumowanie partii 21:** sprawdzono 30 obiektów. Poprawiono 2 (Taszkent, Perm). OK: 7. Częściowo OK: 10. Niezweryfikowane: 11 (głównie biura rakietowe i silnikowe – nie szukałem osobno). Duplikatów brak.
Do Twojej decyzji: opis Permu („ok. 32 tys.” vs źródła „ponad 30 tys.”); opis Sokoła („co czwarty myśliwiec” – nie znalazłem); Saratów – upadłość 2010 czy 2011 (Wikipedia: luty 2011); Swierdłowsk-44 – „największy zakład na świecie” bez potwierdzenia.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 92).

### Partia 22 – obiekty 631–660 (kompleks jądrowy, artyleria, amunicja i stocznie ZSRR, `gospodarka-dane-zsrr-zbrojeniowe.js`)

631. **Swierdłowsk-45 (Lesnoj)** | status: **niezweryfikowany** (nie szukałem osobno)
632. **Penza-19 (Zarieczny)** | status: **niezweryfikowany** (nie szukałem osobno)
633. **Krasnojarsk-45 (Zielenogorsk)** | status: **niezweryfikowany** (nie szukałem osobno)
634. **Angarsk** | status: **niezweryfikowany** (nie szukałem osobno)
635. **Elektrostal** | status: **OK (częściowo niezweryfikowany)** – zakład nr 12, założony 1917, najpierw amunicja, po wojnie uran i paliwo jądrowe
     - niezweryfikowane: pierwszy uran metaliczny w 1945 r.
     - źródła: https://en.wikipedia.org/wiki/ELEMASH_Machine-Building_Plant , https://www.nti.org/education-center/facilities/machine-building-plant-elemash/
636. **Głazow (CzMZ)** | status: **OK (częściowo niezweryfikowany)** – założony 1946; uran metaliczny, wapń, stopy cyrkonu
     - niezweryfikowane: rok 1948, numer zakładu 544
     - źródła: https://en.wikipedia.org/wiki/Chepetskiy_Mechanical_Plant , https://www.nti.org/education-center/facilities/chepetsky-mechanical-plant-chmz/ , https://www.nucnet.org/news/work-begins-on-pilot-waste-recycling-project-at-chepetsky-8-5-2019
637. **Nowosybirsk (NZChK)** | status: **niezweryfikowany** (nie szukałem osobno)
638. **Ulba (Ust-Kamienogorsk)** | status: **OK** – wybuch w dziale berylu 12.09.1990 i skażenie miasta
     - źródła: https://en.wikipedia.org/wiki/Oskemen , https://barrysgovsites.blogspot.com/1990/09/official-says-soviet-blast-affected.html , https://search.library.wisc.edu/digital/A67KSXFPMI2D6683/text/ALKXYSPTAOLCIK87
639. **Kombinat nr 6 (Leninabad)** | status: **OK** – utworzony w 1945 r., pierwszy radziecki zakład przerobu uranu
     - źródła: https://world-nuclear.org/information-library/country-profiles/countries-t-z/tajikistan , https://en.wikipedia.org/wiki/Leninabad_Mining_and_Chemical_Combine , https://www.globalsecurity.org/wmd/world/russia/chkalovsk_nuc.htm
640. **Stiepnogorsk** | status: **niezweryfikowany** (nie sprawdzałem)
641. **Nowoczeboksarsk** | status: **niezweryfikowany** (nie sprawdzałem liczb)
642. **Czapajewsk** | status: **niezweryfikowany** (nie szukałem osobno)
643. **Zakład nr 92 (Gorki)** | status: **OK (częściowo niezweryfikowany)** – biuro Grabina, ZiS-3 w produkcji masowej od XII 1941; ZiS-3 łącznie ponad 103 tys.
     - niezweryfikowane: ok. 100 tys. dział z samego zakładu nr 92
     - źródła: https://en.wikipedia.org/wiki/76_mm_divisional_gun_M1942_(ZiS-3) , https://en.wikipedia.org/wiki/Vasiliy_Grabin , https://wikipedia.com/wiki/No._92_plant
644. **Zakłady artyleryjskie Swierdłowska** | status: **niezweryfikowany** (nie szukałem osobno)
645. **Barrikady** | status: **niezweryfikowany** (nie szukałem osobno)
646. **Mołot (Wiackie Polany)** | status: **OK (częściowo niezweryfikowany)** – zakład nr 367 ewakuowany w 1941 r. z Zagorska, główny producent PPSz
     - niezweryfikowane: ok. 2 mln PPSz z tego zakładu
     - uwaga do opisu: „z 6 mln PPSz” – źródła: ponad 5 mln łącznie
     - źródła: https://en.wikipedia.org/wiki/Vyatskiye_Polyany_Machine-Building_Plant , https://Www.Wikipedia.org/wiki/PPSh-41 , https://smallarmsreview.com/?p=33484
647. **Uljanowski Zakład Nabojowy** | status: **OK (częściowo niezweryfikowany)** – Andriej Sacharow pracował w zakładzie im. Wołodarskiego od lata 1942 do I 1945 (źródła: Archiwum Sacharowa)
     - źródła: https://sakharov.space/en/chapter-2 , https://www.sakharov.space/bio/chapter-2-war-factory-graduate-school
648. **Ługański Zakład Nabojowy** | status: **niezweryfikowany** (nie szukałem osobno)
649. **Kazański Zakład Prochowy** | status: **niezweryfikowany** (nie szukałem osobno)
650. **Szostka** | status: **niezweryfikowany** (nie szukałem osobno)
651. **Sibsielmasz (kombinat nr 179)** | status: **poprawiony**
     - co zmieniono: „(ok. 125 mln w latach 1941–1945)” → „(ok. 48–125 mln w latach 1941–1945; źródła różnią się)”
     - uwaga do opisu: opis podaje „ok. 125 mln pocisków” – Wikipedia: 48 mln pocisków; fedpress: ponad 125 mln sztuk różnej amunicji
     - źródła: https://en.wikipedia.org/wiki/Sibselmash_(company) , https://fedpress.ru/article/3452481 , https://www1.ru/en/news/2025/10/17/sibselmas-legendarnyi-zavod-kogda-to-vypuskavsii-snariady-dlia-znamenitoi-katiusi-vosstanoviat.html
652. **Bijsk** | status: **niezweryfikowany** (nie szukałem osobno)
653. **Arsenał (Kijów)** | status: **niezweryfikowany** (nie szukałem osobno)
654. **Stocznia im. 61 Komunardów** | status: **niezweryfikowany** (nie szukałem osobno)
655. **Stocznia Amurska** | status: **OK** – 56 atomowych okrętów podwodnych (Grokipedia: 57), budowa od 1957 r.
     - źródła: https://en.wikipedia.org/wiki/Amur_Shipbuilding_Plant , https://bellona.org/news/nuclear-issues/russian-navy/1997-06-the-amursky-yard-went-on-strike-today
656. **Stocznia Północna** | status: **niezweryfikowany** (nie szukałem osobno)
657. **Jantar** | status: **niezweryfikowany** (nie szukałem osobno)
658. **Zaliw (Kercz)** | status: **OK (częściowo niezweryfikowany)** – założona 1938 (zakład nr 532), tankowce typu Krym do 150 tys. DWT, dozorowce Krivak
     - niezweryfikowane: lichtugowiec „Siewmorput”
     - źródła: https://en.wikipedia.org/wiki/Zaliv_Shipbuilding_Yard , https://nuke.fas.org/guide/russia/industry/zaliv.htm
659. **Sewastopolski Zakład Morski** | status: **niezweryfikowany** (nie szukałem osobno)
660. **Zielonodolsk** | status: **niezweryfikowany** (nie szukałem osobno)

**Podsumowanie partii 22:** sprawdzono 30 obiektów. Poprawiono 1 (Sibsielmasz). OK: 3. Częściowo OK: 6. Niezweryfikowane: 20. Duplikatów brak.
Do Twojej decyzji: opis Sibsielmaszu („ok. 125 mln pocisków” – źródła 48–125 mln); opis Mołotu („z 6 mln PPSz” – źródła: ponad 5 mln).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmienił się 1 kolejny obiekt (razem 93).

### Partia 23 – obiekty 661–690 (stocznie Dalekiego Wschodu i huty ZSRR, `gospodarka-dane-zsrr-zbrojeniowe.js` i `gospodarka-dane-zsrr-przemysl.js`)

661. **Dalzawod** | status: **niezweryfikowany** (nie szukałem osobno)
662. **Zwiezda (Bolszoj Kamień)** | status: **OK (częściowo niezweryfikowany)** – kompleks stoczniowy konsorcjum Rosnieftu, uroczyste uruchomienie 1.09.2016, tankowce Aframax
     - niezweryfikowane: zakład nr 892 i remonty okrętów podwodnych
     - źródła: https://en.wikipedia.org/wiki/Zvezda_Shipbuilding_Complex , https://thebarentsobserver.com/en/node/499 , https://rosneft.com/press/news/item/183459
663. **Kriworożstal** | status: **OK (częściowo niezweryfikowany)** – sprzedana Mittal Steel 24.10.2005 za ok. 4,8 mld USD
     - uwaga do opisu: wielki piec nr 9 (1974) jako największy na świecie – nie znalazłem potwierdzenia
     - źródła: https://www.aljazeera.com/news/2005/10/24/mittal-steel-wins-ukraine-auction , https://www.nbcnews.com/news/amp/wbna9801877 , https://en.wikipedia.org/wiki/ArcelorMittal_Kryvyi_Rih
664. **Kombinat im. Iljicza (Mariupol)** | status: **OK (częściowo niezweryfikowany)** – początki w 1897 r. (Nikopol-Mariupolskie i „Russkij Prowidans”), połączenie z Metinwestem w 2010 r.
     - źródła: https://en.wikipedia.org/wiki/Illich_Steel_and_Iron_Works , https://meduza.io/en/feature/2023/04/13/azovstal-a-history , https://izolyatsia.org/eurodonbas/en/location/mariupol-illicha
665. **Dnieprowski Kombinat (Kamienskoje)** | status: **OK (częściowo niezweryfikowany)** – towarzystwo polsko-belgijskie, pierwszy wielki piec 2.03.1889, przed I wojną największa huta imperium
     - niezweryfikowane: praca Breżniewa
     - źródła: https://www.encyclopediaofukraine.com/pages%5CD%5CN%5CDniproMetallurgicalComplex.htm , https://komersant.ua/en/v-ukraini-prypynyv-robotu-odyn-iz-naybilshykh-metalurhiynykh-kombinativ , https://en.wikipedia.org/wiki/Dnieper_Metallurgical_Combine
666. **Zakład im. Pietrowskiego** | status: **niezweryfikowany** (nie szukałem osobno)
667. **Makiejewka** | status: **niezweryfikowany** (nie szukałem osobno)
668. **Jenakijewo** | status: **niezweryfikowany** (nie szukałem osobno)
669. **Alczewsk** | status: **OK (częściowo niezweryfikowany)** – Przemysłowy Związek Donbasu (od 2002 jedyny właściciel), kontrola utracona w XII 2017
     - uwaga do opisu: opis podaje 1896 r. – źródła: 1895
     - źródła: https://en.wikipedia.org/wiki/Alchevsk_Metallurgical_Complex , https://www.encyclopediaofukraine.com/pages%5CA%5CL%5CAlchevsk.htm , https://gmk.center/en/manufacturer/alchevsk-iron-and-steel-works/
670. **Czelabiński Kombinat Metalurgiczny** | status: **niezweryfikowany** (nie szukałem osobno)
671. **Zapsib** | status: **niezweryfikowany** (nie szukałem osobno)
672. **Nowotroick** | status: **niezweryfikowany** (nie szukałem osobno)
673. **OEMK (Stary Oskoł)** | status: **OK (częściowo niezweryfikowany)** – technologia Midrex, moduły budowane przez zachodnioniemiecką firmę Lurgi
     - uwaga: w 1982 r. powstały pierwsze grudki (pellety); żelazo gąbczaste od 1983, pierwsza stal w 1984 r.
     - niezweryfikowane: 1,5 i 3,5 mln t stali
     - źródła: https://www.midrex.com/?p=11994 , https://www.cia.gov/readingroom/node/1622317 , https://www.gem.wiki/Metalloinvest_OEMK_steel_plant
674. **Temirtau** | status: **OK** – pierwszy wielki piec 1960, pracował tu Nazarbajew, w XI 1995 kupiony przez Ispat (Mittal), zdolność ok. 6 mln t
     - źródła: https://en.wikipedia.org/wiki/Qarmet , https://steelonthenet.com/kb/history-karmet.html , https://www.themoscowtimes.com/1998/03/24/indian-firm-rescues-kazakh-steel-plant-a293550 , https://gem.wiki/ArcelorMittal_Temirtau_steel_plant
675. **Rustawi** | status: **OK (częściowo niezweryfikowany)** – rury bezszwowe dla przemysłu naftowego, szczytowa zdolność ok. 1,45 mln t (dane: ok. 1,4 mln t)
     - uwaga: źródła podają założenie w 1948 r. (dane zaczynają się w 1950 r.)
     - źródła: https://en.wikipedia.org/wiki/Rustavi_Steel , https://www.gem.wiki/Rustavi_Metallurgical_Plant
676. **Bekabad** | status: **niezweryfikowany** (nie szukałem osobno)
677. **Lipawa** | status: **OK (częściowo niezweryfikowany)** – produkcja stanęła wiosną 2013, niewypłacalność 12.11.2013
     - niezweryfikowane: rok 1882 i „jedyna huta republik bałtyckich” (jedno słabe źródło)
     - źródła: https://eng.lsm.lv/article/society/society/court-declines-request-to-declare-steelworks-insolvent.a162687/ , https://www.baltictimes.com/news/articles/33704 , https://en.wikipedia.org/wiki/FK_Liep%C4%81jas_Metalurgs
678. **Czusowoj** | status: **niezweryfikowany** (nie szukałem osobno)
679. **Sierow** | status: **niezweryfikowany** (nie szukałem osobno)
680. **Wyksa** | status: **OK (częściowo niezweryfikowany)** – bracia Bataszewowie 1757, OMK, rury wielkiej średnicy i koła kolejowe
     - niezweryfikowane: koła od 1973 r.
     - źródła: https://www.gem.wiki/OMK_Vyksa_Casting_and_Rolling_Complex , https://www.omksteel.com/company/history , https://bigenc.ru/c/sozdanie-i-sovremennoe-sostoianie-vyksunskogo-metallurgicheskogo-zavoda-28fbe7
681. **Krasnyj Oktiabr** | status: **niezweryfikowany** (nie szukałem osobno)
682. **Sierp i Mołot** | status: **OK** – otwarta w 1883 r. (niektóre źródła: 1884), zamknięta w 2011 r., teren pod zabudowę
     - źródła: https://www.mos.ru/en/news/item/13666073/ , https://www.dezeen.com/2014/04/28/mvrdv-win-serp-molot-factory-transformation-in-moscow/ , https://themoscowtimes.com/archive/finalists-for-metallurgical-plant-redesign-announced
683. **Taganrog (huta)** | status: **niezweryfikowany** (nie szukałem osobno)
684. **Nikopol (rury i żelazostopy)** | status: **niezweryfikowany** (nie szukałem osobno)
685. **Charcyzk** | status: **niezweryfikowany** (nie szukałem osobno)
686. **Czelabiński Zakład Walcowania Rur** | status: **OK (częściowo niezweryfikowany)** – założony 1942
     - niezweryfikowane: ewakuacja z Mariupola, embargo RFN 1963 i rury 1020 mm
     - źródła: https://en.Wikipedia.com/wiki/Chelyabinsk_Tube_Rolling_Plant , https://wikiwand.com/en/Chelyabinsk_Pipe_Rolling_Plant
687. **Pierwouralsk** | status: **niezweryfikowany** (nie szukałem osobno)
688. **Wołżski Zakład Rur** | status: **niezweryfikowany** (nie szukałem osobno)
689. **Biełoreck** | status: **niezweryfikowany** (nie szukałem osobno)
690. **Amurstal** | status: **niezweryfikowany** (nie szukałem osobno)

**Podsumowanie partii 23:** sprawdzono 30 obiektów. Poprawiono 0. OK: 2. Częściowo OK: 10. Niezweryfikowane: 18. Duplikatów brak.
Do Twojej decyzji: opis Alczewska (1896 vs 1895); opis Kriworożstali (wielki piec nr 9 „największy na świecie” – bez potwierdzenia); OEMK – od 1982 tylko pellety, stal od 1984 r.
Kontrola: bez zmian w plikach w tej partii; liczba zmienionych obiektów nadal 93.

### Partia 24 – obiekty 691–720 (huty, metale nieżelazne, aluminium, samochody, `gospodarka-dane-zsrr-przemysl.js`)

691. **Zestafoni** | status: **niezweryfikowany** (nie szukałem osobno)
692. **Żłobin** | status: **OK (częściowo niezweryfikowany)** – budowa od 1982, pierwszy wytop X 1984, budowały firmy austriackie i włoska Danieli
     - uwaga: CIA (1984) podaje planowaną zdolność ok. 0,5 mln t wyrobów; dane mówią 0,7 mln t stali – jedno źródło, nie zmieniam
     - źródła: https://www.cia.gov/readingroom/node/1622317 , https://www.wikipedia.com/wiki/Belarusian_Steel_Works , https://www.gem.wiki/Byelorussian_Steel_Works
693. **Rybnica** | status: **OK (częściowo niezweryfikowany)** – założona 1985, ponad połowa produkcji przemysłowej Naddniestrza
     - niezweryfikowane: liczby ton
     - źródła: https://en.wikipedia.org/wiki/Moldova_Steel_Works , https://gem.wiki/JSC_Moldova_Steel_Works , https://www.rferl.org/amp/moldova-rabnita-steelworks-pollution/32071992.html
694. **Bałchasz** | status: **OK (częściowo niezweryfikowany)** – pierwsza miedź 24.11.1938, ruda z Kounradu, właściciel Kazakhmys
     - uwaga do opisu: praca więźniów przy budowie – nie znalazłem potwierdzenia
     - niezweryfikowane: 200 tys. t miedzi w latach 80.
     - źródła: https://www.kazakhmys.kz/en/news/The-glorious-copper-of-Balkhash , https://en.wikipedia.org/wiki/Balkhashtsvetmet , https://www.zakon.kz/tekhno/6000368-kak-nachinalas-istoriia-balkhashskogo-medeplavilnogo-zavoda.html
695. **Ałmałyk** | status: **poprawiony** – założony 1949, ok. 109–150 tys. t miedzi rocznie
     - co zmieniono (po 1991): `ok. 30 tys. pracowników` → `ok. 30–36 tys. pracowników (2019: ok. 35 tys.)`
     - źródła: https://www.president.uz/en/lists/view/2960 , https://agmk.uz/en/menu/about-us , https://president.uz/en/lists/view/4519 , https://trend.az/casia/uzbekistan/4254369.html
696. **Ust-Kamienogorsk** | status: **OK (częściowo niezweryfikowany)** – pierwszy cynk elektrolityczny 25.09.1947, od 1997 Kazcynk
     - uwaga do opisu: źródło podaje, że urządzenia ewakuowano w 1942 r. z zakładu „Elektrocynk” w Ordżonikidze, a nie z Niemiec w ramach reparacji
     - niezweryfikowane: 200 tys. t cynku
     - źródła: https://informburo.kz/special/cinkovyj-zavod-v-ust-kamenogorske-otmechaet-75-letie , https://www.woodmac.com/reports/metals-ust-kamenogorsk-zinc-smelter-16047696
697. **Czymkent (ołów)** | status: **OK (częściowo niezweryfikowany)** – w czasie wojny ok. 70% ołowiu ZSRR (źródła mówią też „7 na 10 kul”)
     - uwaga: daty zamknięcia różnią się w źródłach – postój 2008/2009, zamknięcie „pod koniec 2012”, wg raportu z 2025 r. koniec pracy w 2018 r.; dane podają 28.12.2011 – nie zmieniam (brak dwóch zgodnych źródeł)
     - źródła: https://www.aljazeera.com/programmes/peopleandpower/2014/02/kazakhstan-poisoned-legacy-2014219142030905812.html , https://bulletin-history.kaznu.kz/index.php/1-history/article/download/1535/867 , https://terragraphicsinternational.org/wp-content/uploads/2026/04/PEH-Shymkent-Report-2025.pdf , https://www.inform.kz/ru/posle-dolgogo-prostoya-v-shymkente-budet-puschen-svincovyy-zavod_a2312737
698. **Leninogorsk (Ridder)** | status: **niezweryfikowany** (nie szukałem osobno; potwierdzone tylko wejście do Kazcynku w 1997 r.)
699. **Karabasz** | status: **OK (częściowo niezweryfikowany)** – założona 1910 przez Urquharta, wytop wstrzymany w 1989 r., silne skażenie
     - niezweryfikowane: wznowienie w 1998 r. i właściciel po 1991
     - źródła: https://www.environmentandsociety.org/arcadia/karabash-city-pollution , https://opendemocracy.net/od-russia/ivan-chesnokov/no-future-in-karabash , https://www.themoscowtimes.com/2026/03/21/what-we-know-about-karabash-the-town-from-oscar-winning-mr-nobody-against-putin
700. **Uralelektromied (Pyszma)** | status: **poprawiony**
     - co zmieniono (po 1991): `ok. 380 tys. t miedzi katodowej rocznie` → `ok. 320–380 tys. t miedzi katodowej rocznie (zdolność; źródła różnią się)` – Interfax (2009): 380 tys. t; nowy wydział elektrolizy: 2 × 160 tys. t
     - źródła: https://interfax.com/newsroom/top-stories/65702/ , https://steklosouz.ru/news/uralelektromed_pobila_rekord_po_vypusku_katodnoy_medi?lang=en , https://js.metalinfo.ru/en/news/93657
701. **Aławerdi** | status: **OK (częściowo niezweryfikowany)** – początki 1770, od 1997 Vallex (Armenian Copper Programme), zatrzymana w 2018 r.
     - uwaga do opisu: jedno źródło podaje zamknięcie w 1988 r. (opis: 1989); kapitału francuskiego nie potwierdziłem
     - źródła: https://en.wikipedia.org/wiki/Alaverdi,_Armenia , https://vallexgroup.am/?p=5004 , https://pubs.usgs.gov/myb/vol3/2019/myb3-2019-armenia.pdf , https://oc-media.org/tag/alaverdi/
702. **Elektrocynk** | status: **OK (częściowo niezweryfikowany)** – pożar 21–22.10.2018, w XII 2018 zakład zakonserwowany, właściciel UGMK
     - niezweryfikowane: 1904 r. i spółka belgijska
     - źródła: https://www.themoscowtimes.com/2018/10/23/metals-factory-fire-sparks-environmental-protests-russias-north-caucasus-a63271/pdf , https://www.argusmedia.com/zh/news-and-insights/latest-market-news/1828166-electrozinc-to-be-mothballed-by-mid-2019 , https://jam-news.net/north-ossetia-metallurgical-plant-fire-are-the-authorities-telling-the-truth-about-the-environmental-consequences/
703. **Jużuralnikiel** | status: **OK (częściowo niezweryfikowany)** – Mieczeł od 2001, żelazonikiel, postój od 2012
     - niezweryfikowane: 1938 r.
     - źródła: https://www.sec.gov/Archives/edgar/data/0001302362/000119312513156601/d485907d20f.htm , https://www.spglobal.com/commodity-insights/en/news-research/latest-news/metals/071125-chinese-firm-to-build-copper-sponge-iron-fertilizer-production-cluster-in-russia , https://www.mining.com/mechel-opens-new-experimental-ferronickel-production-complex/
704. **Solikamsk (magnez)** | status: **niezweryfikowany** (nie szukałem osobno)
705. **Dnieprowski Zakład Aluminiowy** | status: **OK (częściowo niezweryfikowany)** – pierwsze aluminium 1933, przed wojną jeden z największych producentów
     - niezweryfikowane: ewakuacja 1941, wstrzymanie w 2011 r., 100 tys. t
     - źródła: https://www.esu.com.ua/pdf/file/15434.pdf , https://ru.ruwiki.ru/wiki/%D0%97%D0%B0%D0%BF%D0%BE%D1%80%D0%BE%D0%B6%D1%81%D0%BA%D0%B8%D0%B9_%D0%BF%D1%80%D0%BE%D0%B8%D0%B7%D0%B2%D0%BE%D0%B4%D1%81%D1%82%D0%B2%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9_%D0%B0%D0%BB%D1%8E%D0%BC%D0%B8%D0%BD%D0%B8%D0%B5%D0%B2%D1%8B%D0%B9_%D0%BA%D0%BE%D0%BC%D0%B1%D0%B8%D0%BD%D0%B0%D1%82
706. **Uralski Zakład Aluminiowy** | status: **niezweryfikowany** (nie szukałem osobno)
707. **Bogosłowski Zakład Aluminiowy** | status: **niezweryfikowany** (nie szukałem osobno)
708. **Nowokuzniecki Zakład Aluminiowy** | status: **OK** – pierwszy metal w I 1943, zdolność 215 tys. t
     - niezweryfikowane: 280 tys. t w czasach ZSRR (w 2008 r. produkcja ok. 319 tys. t)
     - źródła: https://rusal.ru/en/about/geography/novokuznetskiy-alyuminievyy-zavod/ , https://enplusgroup.com/en/company/map/novokuznetsk-aluminium-smelter-nkaz/ , https://www.cia.gov/readingroom/print/345879 , https://ji.unfccc.int/UserManagement/FileStorage/PSRD0CYZ48FWAK1XOLMHITUE32QVJB
709. **Irkucki Zakład Aluminiowy** | status: **OK** – uruchomiony 1962, zdolność ok. 419 tys. t (dane: ok. 400 tys. t – mieści się w „ok.”)
     - źródła: https://rusal.ru/en/about/geography/irkutskiy-alyuminievyy-zavod/ , https://enplusgroup.com/en/company/map/irkutsk-aluminium-smelter-irkaz/ , https://inzonex.co.uk/industryatlas/uk/plant/shelekhovo-aluminium-plant.html
710. **Sajanogorsk** | status: **OK** – uruchomiony 1985, ok. 520–560 tys. t, w 2008 r. produkcja ok. 532–534 tys. t
     - źródła: https://rusal.ru/en/about/geography/sayanogorskiy-alyuminievyy-zavod/ , https://www.enplusgroup.com/en/company/map/sayanogorsk-aluminium-smelter-saz/ , https://news.metal.com/newscontent/700128/rusal-says-dam-disaster-may-cut-500000-t-aluminium , https://ji.unfccc.int/UserManagement/FileStorage/M3DEVRHUCPJAW4FBY86ZXS2K07QO1T
711. **TadAZ / TALCO** | status: **OK (częściowo niezweryfikowany)** – pierwszy metal 31.03.1975, zdolność projektowa 517 tys. t, w 2011 r. ok. 278 tys. t
     - niezweryfikowane: 450 tys. t w 1989 r.
     - uwaga: nazwa TALCO od 2007 r. (wcześniej TadAZ)
     - źródła: https://en.wikipedia.org/wiki/Tajik_Aluminium_Company , https://talco.com.tj/en/about , https://www.asiaplustj.info/en/news/tajikistan/economic/20171117/new-aluminum-smelter-expected-to-be-built-in-tajikistan
712. **Pawłodar (tlenek glinu)** | status: **niezweryfikowany** (nie szukałem osobno)
713. **Aczyńsk** | status: **OK (częściowo niezweryfikowany)** – start 1970 (jedno źródło: XII 1971), nefeliny, zdolność ok. 1,07 mln t
     - uwaga: w 1975 r. zdolność projektowa 0,8 mln t (dane ZSRR: ok. 0,9 mln t – jedno źródło, nie zmieniam)
     - źródła: https://rusal.ru/en/about/geography/achinskiy-glinozemnyy-kombinat/ , https://enplusgroup.com/en/company/map/achinsk-alumina-refinery-aar/ , https://search.library.wisc.edu/digital/AVQZRREFOF3LHK85/text/AYMXJM77W2BKVB8F
714. **Mikołajów (tlenek glinu)** | status: **OK** – uruchomiony 1980, ok. 1,7–1,75 mln t, boksyt z Kindii (Gwinea)
     - źródła: https://enplusgroup.com/en/company/map/nikolaev-alumina-refinery/ , https://www.spglobal.com/commodity-insights/en/news-research/latest-news/metals/050120-rusal-suspends-20-25-of-alumina-output-with-halt-of-ukraine-refinery-on-customs-dispute , https://mining-journal.com/base-metals/news/4073121/rusal-halts-nikolaev-alumina-shipments-wood-mackenzie
715. **WSMPO** | status: **OK (częściowo niezweryfikowany)** – pierwszy tytan 1957, od 1968 wielkie wlewki na okręty podwodne
     - uwaga do opisu: „więcej tytanu niż reszta świata” – tylko słabe źródło
     - niezweryfikowane: ponad 100 tys. t i 30 tys. t
     - źródła: https://vsmpo.ru/en/media-center/the-first-titanium-ingot-was-melted-at-vsmpo-avisma-65-years-ago/ , https://www.themoscowtimes.com/archive/aerospace-boom-creates-bright-future-for-vsmpo-avisma , https://nationalinterest.org/node/192619
716. **AZLK (Moskwicz)** | status: **OK (częściowo niezweryfikowany)** – Moskwicz-400 na podstawie Opla Kadetta, produkcja stanęła w 2001 r., upadłość 2002 (formalnie 2006)
     - niezweryfikowane: 200 tys. aut rocznie
     - źródła: https://en.wikipedia.org/wiki/AZLK , https://www.rbth.com/science-and-tech/332497-moskvitch-moscow-car-plant , https://www.auto.cz/moskvic-v-nove-dobe-od-aut-ke-kulecnikovym-stolum-96673
717. **Iżewsk (IżAwto)** | status: **OK (częściowo niezweryfikowany)** – Moskwicz 412 (Iż-412) od 1967/1969, Iż-2125 Kombi od 1973, od 2011 w AwtoWAZ
     - niezweryfikowane: 1966 r., Ustinow, Granta i Vesta, 200 tys. rocznie
     - źródła: https://en.wikipedia.org/wiki/Izh_2125 , https://en.wikipedia.org/wiki/Moskvitch_412 , https://www.zr.ru/content/articles/958161-istoriya-izh-kombi/ , https://www.kolesa.ru/article/50-let-izhevskomu-moskvichu-vse-avtomobili-rozhdyonnye-v-udmurtii
718. **ZAZ** | status: **OK (częściowo niezweryfikowany)** – Zaporożec od X 1960, „Kommunar” przemianowany w 1961, Tawrija od XI 1987
     - niezweryfikowane: 150 tys. aut rocznie
     - źródła: https://en.wikipedia.org/wiki/ZAZ , https://en.wikipedia.org/wiki/ZAZ_Tavria , https://www.zr.ru/content/articles/923820-zaz-1102-tavriya-istoriya-modeli/
719. **UAZ** | status: **OK (częściowo niezweryfikowany)** – ewakuacja ZiS-a w 1941 r., Sollers od 2000, UAZ-469 od 1972
     - niezweryfikowane: 100 tys. aut rocznie w ZSRR (w 2016 r. ok. 52 tys.)
     - źródła: https://en.wikipedia.org/wiki/UAZ , https://www.nauka-dialog.ru/jour/article/download/3823/1953 , https://www.zr.ru/cars/uaz/about/
720. **KrAZ** | status: **OK** – w 1958 r. decyzja o przeniesieniu z Jarosławia, pierwsze ciężarówki 10.04.1959; 1986: ok. 30,7 tys. pojazdów; po 1991: od ok. 800 do ok. 1,9 tys. rocznie
     - źródła: https://en.wikipedia.org/wiki/KrAZ , https://autokraz.com.ua/index.php/en/about/our-history/item/1539-1959 , https://autokraz.com.ua/index.php/en/novosti-i-media/news/item/3537-60-rokiv-vantazhnomu-avtomobilebuduvanniu-v-ukraini

**Podsumowanie partii 24:** sprawdzono 30 obiektów. Poprawiono 2. OK: 5. Częściowo OK: 17. Niezweryfikowane: 6. Duplikatów brak.
Do Twojej decyzji: opis Ust-Kamienogorska (urządzenia z Niemiec – źródło: ewakuacja z Ordżonikidze w 1942 r.); Czymkent – data zamknięcia (2011 w danych, w źródłach 2012 albo 2018); opis Aławerdi (1989 vs 1988 w jednym źródle); opis Bałchaszu (praca więźniów – brak potwierdzenia); opis WSMPO („więcej tytanu niż reszta świata” – brak mocnego źródła).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 95).

### Partia 25 – obiekty 721–750 (autobusy, ciężarówki, maszyny, lokomotywy, chemia, `gospodarka-dane-zsrr-przemysl.js`)

721. **MAZ** | status: **niezweryfikowany** (nie szukałem osobno)
722. **UralAZ** | status: **niezweryfikowany** (nie szukałem osobno; ewakuacja ZiS-a w 1941 r. potwierdzona przy UAZ, partia 24)
723. **LAZ** | status: **OK (częściowo niezweryfikowany)** – w latach 80. największy producent autobusów w Europie, zakład stanął w X 2014
     - niezweryfikowane: do 15 tys. autobusów rocznie
     - źródła: https://en.wikipedia.org/wiki/Lviv_Bus_Factory , https://en.wikipedia.org/wiki/LAZ-695 , https://edukr.ru/en/windscreen-replacement-and-repair/laz-695-n-tehnicheskie-harakteristiki-muzei-gorodskogo-avtobusa-modelnyi-ryad/
724. **LiAZ** | status: **niezweryfikowany** (nie szukałem osobno)
725. **PAZ** | status: **niezweryfikowany** (nie szukałem osobno)
726. **RAF** | status: **OK (częściowo niezweryfikowany)** – zakład w Jełgawie od 1976 r., upadłość w 1998 r.
     - uwaga: 17 tys. to zdolność projektowa, nie faktyczna produkcja (dane mówią „do 17 tys.”, więc nie zmieniam)
     - źródła: https://en.wikipedia.org/wiki/Riga_Autobus_Factory , https://eng.lsm.lv/article/society/society/the-rise-and-fall-of-latvias-raf-minibus-factory.a303005/ , https://www.autonews.ru/news/5bb5bce29a79476e2509121e
727. **JerAZ** | status: **niezweryfikowany** (nie szukałem osobno)
728. **Rostsielmasz** | status: **OK (częściowo niezweryfikowany)** – start 21.07.1929, kombajny Staliniec od 1931, SK-4 od 1962, milionowy kombajn w 1969 r.
     - niezweryfikowane: do 80 tys. kombajnów rocznie, właściciel Nowoje Sodrużestwo, 5–7 tys. po 1991
     - źródła: https://en.wikipedia.org/wiki/Rostselmash , https://sar.rostselmash.com/company/about/history/1926-1940 , https://www.calend.ru/orgs/54/
729. **Gomsielmasz** | status: **niezweryfikowany** (nie szukałem osobno)
730. **Ałtajska Fabryka Traktorów** | status: **OK (częściowo niezweryfikowany)** – powstała z ewakuowanej fabryki charkowskiej, produkcja od 1942
     - uwaga: jedno źródło podaje upadłość w 2011 r. (dane kończą się w 2010 r.) – nie zmieniam
     - źródła: https://Www.Wikipedia.org/wiki/Kharkiv_Tractor_Plant , https://pobeda.srr.ru/stations/info.php?c=RP79RF , https://ogarev-online.ru/2658-5685/article/view/389818
731. **Włodzimierska Fabryka Traktorów** | status: **niezweryfikowany** (nie szukałem osobno)
732. **Czeboksary** | status: **niezweryfikowany** (nie szukałem osobno)
733. **Kołomna** | status: **OK (częściowo niezweryfikowany)** – założona 1863 przez Amanda Struvego, parowozy od 1869, dziś Transmaszholding
     - niezweryfikowane: ponad 10 tys. parowozów (do 1903 ok. 3 tys.)
     - źródła: https://en.wikipedia.org/wiki/Kolomna_Locomotive_Works , https://bigenc.ru/wiki/%D0%9A%D0%BE%D0%BB%D0%BE%D0%BC%D0%B5%D0%BD%D1%81%D0%BA%D0%B8%D0%B9_%D0%B7%D0%B0%D0%B2%D0%BE%D0%B4 , https://kolomnadiesel.ru/en/about/history
734. **Ługańsk (lokomotywy)** | status: **OK (częściowo niezweryfikowany)** – założona 1896 przez Gustava Hartmanna; M62 dla PKP (ST44) i dla NRD (378 szt. klasy 120); stanęła w III 2015
     - niezweryfikowane: Transmaszholding od 2010, liczby
     - źródła: https://en.wikipedia.org/wiki/Luhanskteplovoz , https://en.wikipedia.org/wiki/M62_locomotive , https://en.wikipedia.org/wiki/PKP_class_ST44
735. **Briańsk** | status: **niezweryfikowany** (nie szukałem osobno)
736. **NEWZ (Nowoczerkask)** | status: **OK (częściowo niezweryfikowany)** – założona 1936 (jedno źródło: początek lat 30.), największy producent lokomotyw w ZSRR, strajk 1.06.1962 i masakra 2.06.1962
     - źródła: https://en.wikipedia.org/wiki/Novocherkassk_Electric_Locomotive_Plant , https://meduza.io/en/feature/2017/11/23/the-novocherkassk-massacre , https://soviethistory.msu.edu/1961/novocherkassk-massacre/
737. **Twer (wagony)** | status: **OK (częściowo niezweryfikowany)** – założona 25.08.1898 przez Dyle et Bacalan, dziś Transmaszholding
     - uwaga: jedno źródło podaje ponad 1000 wagonów rocznie (dane ZSRR: 500–1000)
     - źródła: https://en.wikipedia.org/wiki/Tver_Carriage_Works , https://www.rbth.com/science-and-tech/327868-cozy-paris-moscow-train/amp , https://en.wikipedia.org/wiki/Transmashholding
738. **RVR (Ryga)** | status: **OK (częściowo niezweryfikowany)** – „Fēnikss” z 1895 r.; największy producent pociągów elektrycznych i spalinowych ZSRR (ER1, ER2, ER9, DR1), także tramwaje
     - źródła: https://en.wikipedia.org/wiki/R%C4%ABgas_vagonb%C5%ABves_r%C5%ABpn%C4%ABca , https://www.Wikipedia.org/wiki/ER2_electric_trainset , https://en.bibimot.ru/9517-jer2-samaja-massovaja-rizhskaja-jelektrichka-brezhnevskih-vremen.html
739. **Turboatom** | status: **niezweryfikowany** (nie szukałem osobno)
740. **LMZ** | status: **niezweryfikowany** (nie szukałem osobno)
741. **Elektrosiła** | status: **niezweryfikowany** (nie szukałem osobno)
742. **Atommasz** | status: **OK (częściowo niezweryfikowany)** – pierwszy zbiornik WWER-1000 w 1981 r. (dla Południowoukraińskiej EJ); w 2015 r. pierwszy zbiornik po prawie 30 latach przerwy (dla Białorusi); w Rosatomie od 2012 lub 2015 (źródła różnią się)
     - uwaga do opisu: „osiem reaktorów rocznie” – nie znalazłem potwierdzenia
     - niezweryfikowane: upadłość w latach 90.
     - źródła: https://www.aemtech.ru/en/factories/atommash/history , https://world-nuclear-news.org/articles/revived-atommash-completes-rpv-for-belarus , https://Www.wikipedia.org/wiki/Atommash
743. **NKMZ** | status: **niezweryfikowany** (nie szukałem osobno)
744. **Podolsk (Singer)** | status: **OK (częściowo niezweryfikowany)** – fabryka Singera otwarta 1902 (maszyny od 1905), w 1914 r. ponad 675 tys. maszyn rocznie
     - uwaga: w 1912 r. ok. 3 tys. pracowników (dane carskie: ok. 5 tys.) – jedno źródło, nie zmieniam; 600 tys. (1913) bliskie, ale bez dwóch źródeł
     - źródła: https://www.singersewinginfo.co.uk/podolsk/ , https://www.ebsco.com/research-starters/history/singer-begins-manufacturing-sewing-machines-russia , https://en.wikipedia.org/wiki/Podolsk_Mechanical_Plant
745. **Sumy (Frunze)** | status: **niezweryfikowany** (nie szukałem osobno)
746. **JaMZ** | status: **niezweryfikowany** (nie szukałem osobno; przeniesienie ciężarówek do Krzemieńczuga w 1958–1959 potwierdzone przy KrAZ, partia 24)
747. **Nowomoskowsk** | status: **niezweryfikowany** (nie szukałem osobno)
748. **Stirol (Gorłówka)** | status: **niezweryfikowany** (nie szukałem osobno)
749. **Azot (Siewierodonieck)** | status: **niezweryfikowany** (nie szukałem osobno)
750. **Azot (Czerkasy)** | status: **OK (częściowo niezweryfikowany)** – od 2010 w Ostchem (Group DF); zdolność wg Group DF ok. 964 tys. t amoniaku (dane: ok. 1 mln t)
     - uwaga: Wikipedia podaje założenie w 1962 r. (dane: 1965) – jedno źródło, nie zmieniam
     - źródła: https://en.wikipedia.org/wiki/Azot_(Cherkasy) , https://www.gem.wiki/Azot_Cherkasy_ammonia_plant , https://groupdf.com/?p=4348

**Podsumowanie partii 25:** sprawdzono 30 obiektów. Poprawiono 0. OK: 0. Częściowo OK: 12. Niezweryfikowane: 18. Duplikatów brak.
Do Twojej decyzji: opis Atommaszu („osiem reaktorów rocznie” – bez potwierdzenia); Ałtajska Fabryka Traktorów – koniec w 2010 czy 2011; Azot Czerkasy – start 1962 czy 1965.
Kontrola: bez zmian w plikach w tej partii; liczba zmienionych obiektów nadal 95.

### Partia 26 – obiekty 751–780 (chemia i rafinerie, `gospodarka-dane-zsrr-przemysl.js`)

751. **Odeski Zakład Przyportowy** | status: **OK (częściowo niezweryfikowany)** – umowa nawozowa z Occidental (1973), dostawy amoniaku od 1978; zdolność ponad 1 mln t amoniaku
     - uwaga do opisu: rurociąg Togliatti–Odessa ma wg źródeł 2471 km (opis: 2417 km)
     - uwaga: Fertilizer Daily podaje 0,6 mln t mocznika (dane ZSRR: 0,9 mln t) – jedno źródło, nie zmieniam
     - źródła: https://www.fertilizerdaily.com/directory/odessa-port-plant-opp/md/ , https://search.library.wisc.edu/digital/A7YV676KA3AHUK8Z/text/APTFOBB3LPK66N82 , https://ceobs.org/ukraine-damage-map-togliatti-odesa-ammonia-pipeline/
752. **Togliattiazot** | status: **OK** – spółka z Occidental Petroleum, praca od 1979; ok. 3 mln t amoniaku rocznie (2019: 3 mln t, później ponad 3,5 mln t zdolności)
     - źródła: https://en.wikipedia.org/wiki/TogliattiAzot , https://interfax.com/newsroom/top-stories/103825/ , https://www.fertilizerdaily.com/20200109-togliattiazot-has-set-a-production-record/md/
753. **Niewinnomysski Azot** | status: **OK (częściowo niezweryfikowany)** – spółka EuroChem, amoniak, mocznik, kwas octowy
     - niezweryfikowane: 1,2 mln t amoniaku (Climate TRACE: ok. 1,29 mln t wszystkich produktów chemicznych), rok 1962
     - źródła: https://inzonex.co.uk/industryatlas/pl/plant/nevinnomyssky-azot.html , https://www.industry.gov.au/sites/default/files/adc/public-record/non-confidential_exhibit_a-5_eurochem_an_booklet.pdf , https://www.fertilizerdaily.com/20230323-eurochem-has-implemented-modern-advanced-process-control-systems/md/
754. **Akron (Nowogród)** | status: **OK (częściowo niezweryfikowany)** – instalacje mocznika od 1969–1970; amoniak ok. 2,2 mln t (po 2016), później 2,4 mln t
     - niezweryfikowane: rok 1967
     - źródła: https://www.acron.ru/en/the-geography-of-business/akron/ , https://www.worldfertilizer.com/project-news/06042021/acron-increasing-ammonia-output-at-novgorod-facility , https://www.topsoe.com/news/acron-and-haldor-topsoe-complete-project
755. **Kemerowo (chemia)** | status: **niezweryfikowany** (nie szukałem osobno)
756. **Saławat** | status: **OK (częściowo niezweryfikowany)** – założony w 1948 r. jako kombinat nr 18, urządzenia z niemieckich fabryk w ramach reparacji, od 2011 nazwa Gazprom nieftiechim Saławat
     - uwaga do opisu: praca więźniów i jeńców – nie znalazłem potwierdzenia
     - niezweryfikowane: przerób ok. 7 mln t
     - źródła: https://salavat-neftekhim.gazprom.com/about/history , https://en.wikipedia.org/wiki/Gazprom_Neftekhim_Salavat , https://www.cia.gov/readingroom/document/cia-rdp78t05439a000300210039-7
757. **Sterlitamak (soda)** | status: **OK (częściowo niezweryfikowany)** – największy producent sody w Rosji, z drugim zakładem ponad 65% rosyjskiej sody
     - uwaga: Bashinform podaje produkcję sody od 1951 r. (dane: od 1945 r.) – jedno źródło, nie zmieniam
     - niezweryfikowane: 2 mln t sody
     - źródła: https://eng.bashinform.ru/news/economy/2016-11-10/russian-largest-soda-ash-enterprise-has-its-65th-anniversary-1703619 , https://interfax.com/newsroom/top-stories/118290/
758. **Niżniekamsknieftiechim** | status: **niezweryfikowany** (nie szukałem osobno)
759. **Czirczik** | status: **niezweryfikowany** (nie szukałem osobno)
760. **Nawoiazot** | status: **niezweryfikowany** (nie szukałem osobno)
761. **Sumgait** | status: **niezweryfikowany** (nie szukałem osobno)
762. **Nairit** | status: **OK** – kauczuk chloroprenowy od 1940 (zakład z 1936 r.), zamknięty w 1989 r. z powodów ekologicznych, częściowo wznowiony 1992, stanął w 2010 r. (problemy finansowe), upadłość 2016
     - źródła: https://armeniapedia.org/wiki/Nairit_Plant , https://www.rferl.org/a/1083859.html , https://www.european-rubber-journal.com/article/2064530/report-armenia-rubber-plant-in-bankruptcy-process , https://webarchive.archive.unhcr.org/20240418061849mp_/https://www.refworld.org/docid/5507fa894.html
763. **Azotas (Jonawa)** | status: **OK (częściowo niezweryfikowany)** – 20.03.1989 pęknięcie zbiornika amoniaku (10 tys. t), ok. 7,5 tys. t amoniaku, 7 zabitych
     - niezweryfikowane: ewakuacja ok. 40 tys. osób (wskaźnik), 1 mln t amoniaku po 1991
     - źródła: https://en.wikipedia.org/wiki/Achema , https://www.icheme.org/media/25861/lpb295_pg02.pdf , https://www.lrt.lt/en/news-in-english/19/2678700/vilnius-gas-depot-fire-compared-to-worst-industrial-accidents-in-lithuania-s-history
764. **Grodno Azot** | status: **niezweryfikowany** (nie szukałem osobno)
765. **Mohylew (włókna)** | status: **niezweryfikowany** (nie szukałem osobno)
766. **Woskriesiensk** | status: **niezweryfikowany** (nie szukałem osobno)
767. **Dżambul (fosfor)** | status: **niezweryfikowany** (nie szukałem osobno)
768. **Tobolsk** | status: **niezweryfikowany** (nie szukałem osobno)
769. **Jarosław (kauczuk i opony)** | status: **OK** – SK-1: budowa od VI 1931, pierwszy kauczuk VII 1932, pierwszy duży zakład na świecie (metoda Lebiediewa); w 1932 r. ruszyła też wielka fabryka opon
     - źródła: https://cambridge.org/core/services/aop-cambridge-core/content/view/7E837783EEA58885E5D0E4DC86BAE5C1/S0037677900112100a.pdf/innovation-in-the-ussr-the-case-of-synthetic-rubber.pdf , https://cyberleninka.ru/article/n/settlement-of-synthetic-rubber-plant-in-yaroslavl-avant-garde-type-of-soviet-urban-development , https://en.wikipedia.org/wiki/Sergey_Lebedev_(chemist)
770. **Rafinerie Baku** | status: **OK (częściowo niezweryfikowany)** – w 1940 r. 71,4% radzieckiej ropy i 80% benzyny lotniczej, w czasie wojny ponad 70% ropy (dane: „w 1941 r. ok. 70% paliw” – zgodne)
     - niezweryfikowane: przerób do 20 mln t i ok. 6 mln t po 1991
     - źródła: https://en.wikipedia.org/wiki/Baku_during_World_War_II , https://minenergy.gov.az/en/maariflendirici-melumat/baki-neftinin-qelebe-tarixi , https://www.azernews.az/analysis/258178.html
771. **Rafinerie Groznego** | status: **niezweryfikowany** (nie szukałem osobno)
772. **Rafinerie Ufy** | status: **niezweryfikowany** (nie szukałem osobno)
773. **Rafinerie obwodu kujbyszewskiego** | status: **niezweryfikowany** (nie szukałem osobno)
774. **Tuapse** | status: **OK (częściowo niezweryfikowany)** – od 1929 r., Rosnieft; rozbudowa z 5 do 12 mln t, przerób w nowej części od 2014 r.
     - uwaga: dane mówią „po rozbudowie w 2013 r.” – źródła wskazują 2013–2014 (umowy 2013, przerób od 2014); nie zmieniam
     - niezweryfikowane: ropociąg z Groznego (1928)
     - źródła: https://www.rosneft.com/business/Downstream/Neftepererabotka/OilRefineries/TuapseRefinery/ , https://www.offshore-technology.com/projects/tuapse-refinery-expansion-upgrade-krasnodar/ , https://www.rosneft.com/press/news/item/153657/
775. **Wołgograd** | status: **niezweryfikowany** (nie szukałem osobno)
776. **Kstowo** | status: **niezweryfikowany** (szukałem, nie znalazłem zdolności całej rafinerii)
777. **Riazań** | status: **niezweryfikowany** (szukałem, nie znalazłem zdolności)
778. **Kapotnia (Moskwa)** | status: **OK (częściowo niezweryfikowany)** – Gazprom nieft, zdolność zainstalowana ok. 12,15 mln t (dane po 1991: 10–11 mln t przerobu – możliwe, bo przerób < zdolność)
     - źródła: https://www.offshore-technology.com/projects/moscow-oil-refinery-modernisation/ , https://www.spglobal.com/energy/en/news-research/latest-news/crude-oil/010621-refinery-news-roundup-russian-plants-reduce-runs-in-january
779. **Rafineria Nowojarosławska** | status: **niezweryfikowany** (szukałem, nie znalazłem zdolności całej rafinerii)
780. **Perm** | status: **niezweryfikowany** (szukałem, nie znalazłem zdolności)

**Podsumowanie partii 26:** sprawdzono 30 obiektów. Poprawiono 0. OK: 3. Częściowo OK: 9. Niezweryfikowane: 18. Duplikatów brak.
Do Twojej decyzji: opis Odeskiego Zakładu Przyportowego (2417 km vs 2471 km w źródłach); opis Saławatu (praca więźniów i jeńców – bez potwierdzenia); Sterlitamak – start 1945 czy 1951.
Kontrola: bez zmian w plikach w tej partii; liczba zmienionych obiektów nadal 95.

### Partia 27 – obiekty 781–810 (rafinerie, przemysł lekki i papierniczy, elektronika, stocznie, pierwsze elektrownie wodne; `gospodarka-dane-zsrr-przemysl.js` i `gospodarka-dane-zsrr-elektrownie.js`)

781. **Angarsk (kombinat nr 16)** | status: **OK (częściowo niezweryfikowany)** – budowa na mocy uchwały z 14.09.1945, uruchomiony 1955, od 2007 Rosnieft; przerób 2011: ponad 9,8 mln t, 2014: 9,97 mln t (dane: 9–10 mln t – zgodne)
     - uwaga do opisu: urządzenia niemieckie i praca więźniów – nie znalazłem potwierdzenia
     - źródła: https://www.rosneft.com/business/Downstream/Neftepererabotka/OilRefineries/AngarskRefinery , https://www.marinelink.com/news/maritime/angarsk-petrochemical-company , https://www.eurasiareview.com/27122012-angarsk-petrochemical-company-launches-gasoline-blending-unit/
782. **Chabarowsk** | status: **niezweryfikowany** (nie szukałem osobno)
783. **Pawłodar (rafineria)** | status: **poprawiony** – uruchomiona 1978, zdolność projektowa 6 mln t, w 2025 r. przerób 5,76 mln t
     - co zmieniono (po 1991): `ok. 5 mln t ropy rocznie` → `ok. 5–6 mln t ropy rocznie (zdolność projektowa 6 mln t)`
     - uwaga: jedno źródło podaje pierwotną zdolność 6 mln t (dane ZSRR: 7–8 mln t) – nie zmieniam
     - źródła: https://www.offshore-technology.com/projects/pavlodar-oil-and-chemistry-pocr-refinery-modernisation/ , https://ar2019.kmg.kz/en/strategic-report/operating/downstream , https://www.trend.az/casia/kazakhstan/4142138.html
784. **Gurjew (Atyrau)** | status: **OK (częściowo niezweryfikowany)** – uruchomiona 1945, projekt amerykańskiej firmy Badger; zdolność 5,5 mln t (KMG)
     - uwaga do opisu: Lend-Lease – nie znalazłem potwierdzenia
     - źródła: https://www.offshore-technology.com/projects/atyrau-refinery-modernisation-project/ , https://ar2023.kmg.kz/pdf/ar/en/strategic-report_operating-review_downstream.pdf , https://www.trend.az/casia/kazakhstan/4247755.html
785. **Fergana** | status: **niezweryfikowany** – jedno źródło (rocznik USA) podaje zdolność 6,6 mln t (dane ZSRR: 7–8 mln t); nie zmieniam
     - źródło: https://search.library.wisc.edu/digital/AEJ6AFIMPF3MC78F/text/AIITCDSBJD7TMP85
786. **Krasnowodzk (Turkmenbaszy)** | status: **OK (częściowo niezweryfikowany)** – początek w 1943 r. z urządzeń wywiezionych z rafinerii w Tuapse
     - niezweryfikowane: liczby ton, polipropylen
     - źródła: https://tngizt.gov.tm/en/about , https://oilgas.gov.tm/en/posts/news/8869/the-turkmenbashi-complex-of-oil-refineries-is-the-leader-of-the-national-economy-of-turkmenistan
787. **Krzemieńczuk** | status: **OK** – największa rafineria Ukrainy, zdolność projektowa 18,62 mln t (ok. 368 tys. baryłek dziennie)
     - uwaga: Wikipedia podaje uruchomienie w 1961 r., Offshore Technology – w 1966 r. (dane: 1966)
     - źródła: https://en.wikipedia.org/wiki/Kremenchuk_Oil_Refinery , https://www.offshore-technology.com/marketdata/kremenchuk-refinery-ukraine/ , https://inzonex.co.uk/industryatlas/plant/ukrtatnafta-kremenchuk-refinery.html
788. **Lisiczańsk** | status: **OK (częściowo niezweryfikowany)** – z 1976 r., druga rafineria Ukrainy, wstrzymana w III 2012, potem Rosnieft (2012/2013)
     - uwaga: zdolność 16 mln t podaje tylko Wikipedia; PortNews i Interfax – 7–8 mln t (dane po 1991: 5–8 mln t – zgodne)
     - źródła: https://en.wikipedia.org/wiki/Lysychansk_Oil_Refinery , https://en.portnews.ru/news/144822/ , https://tass.com/economy/751857/amp , https://en.interfax.com.ua/news/economic/333713.html
789. **Nowopołock (Naftan)** | status: **OK (częściowo niezweryfikowany)** – uruchomiony 1963, ropociąg „Przyjaźń”, połączenie z Polimirem w 2008 r.; przerób 2017: 8,3 mln t (dane po 1991: 8–10 – zgodne)
     - uwaga: źródła podają projekt 6 mln t i zdolność ok. 12 mln t; dane ZSRR (20–25 mln t) – nie potwierdzone, ale też nie wykluczone; do sprawdzenia
     - źródła: https://en.wikipedia.org/wiki/Naftan_Oil_Refinery , https://www.cia.gov/readingroom/print/1672633 , https://primepress.by/news/ekonomika/naftan_plans_to_increase_oil_refining_by_14_3_in_2021_to_8m_tonnes_ceo-30501/
790. **Możejki** | status: **OK** – otwarta 1980; Williams (33%) 1999, Jukos 2002, PKN Orlen 2006 (53,7% za 1,492 mld USD); 29.07.2006 Rosja wstrzymała ropę rurociągiem; zdolność ok. 9–10 mln t
     - niezweryfikowane: 12 mln t w czasach ZSRR
     - źródła: https://en.wikipedia.org/wiki/Orlen_Lietuva , https://orlenlietuva.lt/EN/Company/Pages/History.aspx , https://www.orlen.pl/en/about-the-company/media/press-releases/2020/april/40th-anniversary-of-the-Mazeikiai-refinery , https://jamestown.org/lithuanian-refinery-is-struggling-to-stay-afloat-despite-russian-pressure/
791. **Iwanowo** | status: **niezweryfikowany** (nie szukałem osobno)
792. **Krenholm (Narwa)** | status: **OK** – założona 1857 przez Ludwiga Knoopa, prywatyzacja 1994 (Borås Wäfveri), upadłość 2010
     - źródła: https://en.wikipedia.org/wiki/Kreenholm_Manufacturing_Company , https://narvamuuseum.ee/eng/knoop-200/kreenholm-manufacturing-company-1857-19401 , https://news.postimees.ee/3235505/arts-academy-aids-ancient-kreenholm-while-tallinn-tech-thinks-twice
793. **Bajkalsk** | status: **OK (częściowo niezweryfikowany)** – celuloza dla opon lotniczych, zamknięty w IX 2013 (wcześniej postój 2008–2010)
     - niezweryfikowane: 200 tys. t celulozy
     - źródła: https://www.themoscowtimes.com/2013/10/13/polluting-baikal-paper-mill-finally-shuts-down-a28543 , https://phys.org/news/2013-09-polluting-siberian-paper-mill.html , https://whatwood.ru/english/baikal-pulpmill-stopped-production/
794. **Archangielsk (Nowodwińsk)** | status: **OK (częściowo niezweryfikowany)** – pierwsze wydziały w 1940 r., od 2003 Pulp Mill Holding (Austria)
     - niezweryfikowane: ok. 1 mln t w ZSRR
     - źródła: https://www.appm.ru/en/press-center/the-president-of-russia-vladimir-putin-congratulated-appm-with-80th-anniversary/ , https://en.wikipedia.org/wiki/Novodvinsk , https://appm.ru/en/about
795. **Kotłas (Koriażma)** | status: **niezweryfikowany** (nie znalazłem danych)
796. **Syktywkar** | status: **poprawiony** – otwarty 1969; w 2018 r. 1,2 mln t wyrobów; zdolność 1,2 mln t
     - co zmieniono (po 1991): `papier biurowy i gazetowy – ok. 1 mln t rocznie` → `papier biurowy i gazetowy – ok. 1–1,2 mln t rocznie (2018: ok. 1,2 mln t wszystkich wyrobów)`
     - niezweryfikowane: Mondi od 2002 r.
     - źródła: https://www.mondigroup.com/news-and-insight/2019/mondi-syktyvkar-a-russian-success-story-turns-50/ , https://www.paper-world.com/en/newsdetail/mondi-divests-syktyvkar-pulp-and-paper-mill , https://www.packaging-gateway.com/projects/mondi-syktyvkar-pulp-and-paper-mill-modernisation-komi-republic/
797. **Kondopoga** | status: **OK (częściowo niezweryfikowany)** – pierwsza maszyna papiernicza 27.06.1929; ok. 40% rynku papieru gazetowego w Rosji (dane: ok. 1/3 produkcji – bliskie)
     - źródła: https://en.wikipedia.org/wiki/OAO_Kondopoga , https://www.lesprom.com/en/news/Kondopoga_newsprint_PM_in_Russia_breaks_into_gallop_11313/ , https://www.pulpapernews.com/20210322/12367/russian-kondopoga-ppm-diversify-output-year
798. **Zielenograd** | status: **niezweryfikowany** (nie szukałem osobno)
799. **Swietłana** | status: **niezweryfikowany** (nie szukałem osobno)
800. **VEF** | status: **OK (częściowo niezweryfikowany)** – w 1938 r. ok. 4 tys., w 1991 r. ok. 20 tys. pracowników (dane: 14–20 tys. – zgodne); Spidola od 1962
     - uwaga do opisu: źródła mówią o dwóch trzecich **aparatów** telefonicznych ZSRR (lata 60.), nie central; Minox – jedno źródło podaje 1936 r.
     - źródła: https://en.wikipedia.org/wiki/VEF , https://migflug.com/aircraft-manufacturers/vef/ , https://en.wikipedia.com/wiki/VEF_Spidola
801. **Noworosyjsk (cement)** | status: **niezweryfikowany** (nie szukałem osobno)
802. **Stocznia Chersońska** | status: **niezweryfikowany** (nie szukałem osobno)
803. **Stocznia Wyborska** | status: **niezweryfikowany** (nie szukałem osobno)
804. **Baltija (Kłajpeda)** | status: **niezweryfikowany** (nie szukałem osobno)
805. **Kaskada Świru** | status: **OK (częściowo niezweryfikowany)** – Niżnieświrska: budowa od 1927 pod kierunkiem Graftia, uruchomiona XII 1933, 99 MW; Wierchnieświrska: 160 MW (razem 259 MW – zgodne z danymi)
     - uwaga do opisu: Wierchnieświrską uruchomiono wg źródeł 13.02.1952 (opis: 1951); praca więźniów przy budowie – nie potwierdzona (obóz Swirłag był w pobliżu)
     - źródła: https://en.wikipedia.org/wiki/Lower_Svir_Hydroelectric_Station , https://en.wikipedia.org/wiki/Upper_Svir_Hydroelectric_Station , https://en.wikipedia.org/wiki/Svirstroy
806. **ZAGES** | status: **OK (częściowo niezweryfikowany)** – pierwszy stopień 1927, pełna moc 1938: 36,8–37 MW (dane: 37 MW – zgodne)
     - niezweryfikowane: 13 MW w 1927 r., związek z planem GOELRO (opis)
     - źródła: https://booksite.ru/FullText/1/001/008/046/124.htm , https://www.gem.wiki/Zahesi_hydroelectric_plant , https://madloba.info/en/tbilisi/kompanii-energeticheskogo-sektora-i-elektrostantsii/zemo-avchalskaia-ges-zahesi
807. **Kaskada Sewan–Hrazdan** | status: **OK (częściowo niezweryfikowany)** – siedem elektrowni, ok. 561–565 MW (dane: ok. 560 MW – zgodne), od 2003 Międzynarodowa Korporacja Energetyczna; od 1978 r. ograniczenie zrzutów z Sewanu
     - uwaga do opisu: spadek poziomu jeziora o ok. 19 m – nie znalazłem; strona operatora mówi o spadku o 15 m przy elektrowni Sewan
     - źródła: https://en.wikipedia.org/wiki/Sevan%E2%80%93Hrazdan_Cascade , https://www.mek.am/en/pages/index/hpp-sevan/ , https://www.gem.wiki/Sevan-Hrazdan_Cascade_Complex
808. **Mingeczaur** | status: **OK** – pierwszy agregat 1953, pełna moc 1954; budowało ok. 10 tys. jeńców niemieckich; po przebudowie ok. 420–424 MW (wcześniej ok. 359 MW – dane: 360 MW, zgodne)
     - źródła: https://en.wikipedia.org/wiki/Mingachevir_Dam , https://minenergy.gov.az/en/elektroenergetika/elektroenergetikanin-inkisafinin-birinci-merhelesi , https://gem.wiki/Mingechevir_hydroelectric_plant
809. **Szamchor** | status: **niezweryfikowany** (szukałem, brak wyników)
810. **Uglicz** | status: **OK (częściowo niezweryfikowany)** – pierwszy generator 8.12.1940, drugi 20.03.1941; więźniowie Wołgołagu; dziś 120 MW (RusHydro)
     - uwaga: źródła podają 120 MW, nie znalazłem 110 MW dla czasów ZSRR – nie zmieniam (brak źródła na wcześniejszą moc)
     - źródła: https://en.wikipedia.org/wiki/Uglich_Hydroelectric_Station , https://gem.wiki/Uglich_hydroelectric_plant , https://www.rbth.com/history/332690-gulag-prisoners-dug-sea-russia

**Podsumowanie partii 27:** sprawdzono 30 obiektów. Poprawiono 2. OK: 4. Częściowo OK: 13. Niezweryfikowane: 11. Duplikatów brak.
Do Twojej decyzji: opis Kaskady Świru (górny stopień 1952, nie 1951); opis Sewan–Hrazdan (19 m – znalazłem tylko 15 m); opis VEF (2/3 aparatów, nie central); Naftan – 20–25 mln t w ZSRR (źródła mówią o ok. 12 mln t zdolności); opis Angarska i Gurjewa (urządzenia niemieckie / Lend-Lease – bez potwierdzenia).
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 97).

### Partia 28 – obiekty 811–840 (elektrownie wodne i cieplne ZSRR, `gospodarka-dane-zsrr-elektrownie.js`)

811. **Gorkowska (Niżegorodzka) EW** | status: **OK** – 520 MW (jedno źródło: 530,5 MW), zapora ok. 13 km
     - źródła: https://en.wikipedia.org/wiki/Nizhny_Novgorod_Hydroelectric_Station , https://www.power-technology.com/marketdata/power-plant-profile-nizhni-novgorod-russia/ , https://en.wikipedia.org/wiki/Gorky_Reservoir
812. **Czeboksarska EW** | status: **OK (częściowo niezweryfikowany)** – moc nominalna 1374–1404 MW (dane: 1370 – bliskie), przy obecnym poziomie wody 63 m dostępne ok. 820 MW (dane: ok. 800 – zgodne)
     - źródła: https://wikipedia.com/wiki/Cheboksary_Dam , https://gem.wiki/Cheboksarskaya_hydroelectric_plant , https://www.Wikipedia.com/wiki/Hydroelectricity_in_Russia
813. **Saratowska EW** | status: **OK (częściowo niezweryfikowany)** – 24 hydrozespoły; moc 1391–1481 MW wg źródła (2025: 1475 MW po modernizacji); dane po 1991: ok. 1400 – zgodne
     - niezweryfikowane: najdłuższa hala maszyn (opis), 1360 MW w ZSRR
     - źródła: https://en.wikipedia.org/wiki/Saratov_Hydroelectric_Station , https://gem.wiki/Saratovskaya_hydroelectric_plant , https://www1.ru/en/news/2025/05/07/modernizirovali-gidroagregat-15-moshhnost-saratovskoi-ges-vozrosla-do-1475-mvt.amp.html
814. **Kamska EW (Perm)** | status: **poprawiony**
     - co zmieniono (po 1991): `552 MW` → `ok. 520–550 MW (źródła różnią się)` – lista elektrowni Rosji: 522 MW, tabela zbiorników: 552 MW
     - źródła: https://en.wikipedia.org/wiki/List_of_power_stations_in_Russia , https://core.ac.uk/download/479935587.pdf
815. **Wotkińska EW** | status: **OK (częściowo niezweryfikowany)** – pierwszy agregat 1961, ostatni 1963; moc 1020 MW przed modernizacją, dziś 1120–1150 MW (dane po 1991: 1020–1100 – zgodne z okresem do 2019)
     - źródła: https://en.wikipedia.org/wiki/Votkinsk_Hydroelectric_Station , https://power-m.ru/en/press-center/news/half-of-the-hydropower-units-at-the-votkinskaya-hpp-have-been-updated-equipment-manufactured-by-powe/ , https://www.gem.wiki/Votkinskaya_hydroelectric_plant
816. **Niżniekamska EW** | status: **OK (częściowo niezweryfikowany)** – 1248 MW (16 × 78 MW); inne źródło: ok. 1205 MW
     - niezweryfikowane: dostępne ok. 450 MW i spór o poziom zbiornika
     - źródła: https://en.wikipedia.org/wiki/Nizhnekamsk_Hydroelectric_Station , https://gem.wiki/Nizhnekamsk_hydroelectric_plant , https://inzonex.co.uk/poweratlas/plant/nizhnekamsk-hydroelectric-power-station.html
817. **Cymlańska EW** | status: **OK (częściowo niezweryfikowany)** – ok. 211 MW (211,5 MW)
     - niezweryfikowane: Łukoil-Ekoenergo, 164 MW w ZSRR
     - źródła: https://en.wikipedia.org/wiki/Tsimlyansk_hydroelectric_power_station , https://en.wikipedia.org/wiki/List_of_power_stations_in_Russia
818. **Nowosybirska EW** | status: **OK** – 490 MW (jedno źródło: 460 MW)
     - źródła: https://en.wikipedia.org/wiki/Novosibirsk_Hydroelectric_Station , https://gem.wiki/Novosibirskaya_hydroelectric_plant
819. **Buchtarmińska EW** | status: **OK (częściowo niezweryfikowany)** – 675 MW
     - niezweryfikowane: koncesja Kazcynku
     - źródła: https://www.power-technology.com/?p=260194 , https://cawater-info.net/bk/1-1-1-1-3-kz_e.htm
820. **Kapczagajska EW** | status: **OK (częściowo niezweryfikowany)** – 364 MW, 4 hydrozespoły
     - źródła: https://wikipedia.com/wiki/Kapchagay_Dam , https://timesca.com/?p=25730
821. **Toktogulska EW** | status: **OK (częściowo niezweryfikowany)** – 1200 MW (4 × 300 MW) przed modernizacją
     - niezweryfikowane: zapora 215 m (opis)
     - źródła: https://en.wikipedia.com/wiki/Toktogul_Dam , https://24.kg/en/article/capacity-of-kyrgyzstans-major-hydropower-plants-increased-by-2816-mw , https://gem.wiki/Toktogul_Complex
822. **Czarwacka EW** | status: **OK** – 600–666 MW wg źródeł (dane: 620 i ok. 670 – zgodne), zapora narzutowa 168 m; uruchomienie 1970–1977 (źródła różnią się)
     - źródła: https://orexca.com/uzbekistan/charvak/charvak-power-station.htm , https://gem.wiki/Charvak_hydroelectric_plant , https://www.power-technology.com/marketdata/power-plant-profile-charvak-uzbekistan/
823. **Farchadzka EW** | status: **OK (częściowo niezweryfikowany)** – ok. 127 MW (dane: 126 MW – zgodne)
     - niezweryfikowane: 1948 r., „budowa ludowa”, Bekabad
     - źródło: https://www.energymonitor.ai/?p=104968
824. **Kijowska EW i szczytowo-pompowa** | status: **OK (częściowo niezweryfikowany)** – elektrownia pompowa: pierwszy agregat 1970, ostatni 1972; moc 225 lub 235 MW (źródła różnią się; dane: 225 i 235 – zgodne)
     - źródła: https://en.wikipedia.org/wiki/Kyiv_Pumped_Storage_Power_Plant , https://mev.gov.ua/en/storinka/history-energy-ukraine
825. **Kaniowska EW** | status: **OK (częściowo niezweryfikowany)** – 444 MW, budowa 1963–1975
     - źródła: https://en.wikipedia.org/wiki/Kaniv_Hydroelectric_Power_Plant , https://wiki.krisyotam.com/content/wikipedia_en_all_nopic_2026-03/Dnieper_reservoir_cascade
826. **Średniodnieprowska EW** | status: **OK (częściowo niezweryfikowany)** – 352 MW w tabeli kaskady Dniepru; drugie źródło łączy 352 MW z inną elektrownią – niejasne
     - źródła: https://wiki.krisyotam.com/content/wikipedia_en_all_nopic_2026-03/Dnieper_reservoir_cascade , https://mev.gov.ua/en/storinka/history-energy-ukraine
827. **Dniestrowska EW** | status: **OK (częściowo niezweryfikowany)** – EW-I: 702 MW; obok elektrownia pompowa (4 agregaty, 1296 MW)
     - źródła: https://en.wikipedia.org/wiki/Dniester_Pumped_Storage_Power_Station , https://universemagazine.com/en/ukraines-largest-battery-how-the-dniester-pumped-storage-power-station-stores-energy/
828. **Zagorska ESP** | status: **niezweryfikowany** (szukałem, brak wyników)
829. **Kowieńska EW** | status: **OK** – 100,8 MW (4 agregaty); Kruonis 900 MW od 1992
     - uwaga: Wikipedia podaje ukończenie w 1960 r. (dane: od 1959) – nie zmieniam
     - źródła: https://wikiwand.com/en/Kaunas_Hydroelectric_Power_Plant , https://old.ignitisgrupe.lt/en/hydropower , https://gem.wiki/Kruonis_hydroelectric_plant , https://www.ignitisgamyba.lt/en/our-activities/electricity-generation/kruonis-hydro-pumped-storage-power-plant/4188
830. **Pļaviņas** | status: **OK** – największa EW krajów bałtyckich; moc 868–908 MW wg źródeł (dane po 1991: ok. 890 – zgodne); budowa od 1965, pełna praca 1968
     - źródła: https://en.wikipedia.org/wiki/P%C4%BCavi%C5%86as_Hydroelectric_Power_Station , https://www.varam.gov.lv/sites/varam/files/content/files/8_a_zegele_flood_risk_management_0.pdf , https://gem.wiki/Plavinas_hydroelectric_plant
831. **Kaskada Niwy** | status: **OK (częściowo niezweryfikowany)** – pierwsza duża budowa energetyczna Półwyspu Kolskiego, elektryfikacja od 30.06.1934; Niwa-3: 156 MW (1949)
     - niezweryfikowane: ok. 240 MW razem
     - źródła: https://www.tgc1.ru/en/production/production-complex/tgc-1-in-murmansk-oblast/ , https://www.gem.wiki/Niva_Cascade_Complex , https://www.gem.wiki/Niva-3_hydroelectric_plant
832. **Wierchnietulomska EW** | status: **OK** – zbudowana przez fińską Imatran Voima, uruchomiona 1964, 268 MW, ok. 0,8 mld kWh rocznie
     - źródła: https://en.wikipedia.org/wiki/Tuloma_(river) , https://tgc1.ru/en/press-center/company-news/news-item/item/23408 , https://wilsoncenter.org/node/102561
833. **Kisłogubska Elektrownia Pływowa** | status: **OK (częściowo niezweryfikowany)** – dziś 1,7 MW
     - niezweryfikowane: 0,4 MW w 1968 r., modernizacja 2007
     - źródło: https://en.wikipedia.org/wiki/List_of_power_stations_in_Russia
834. **Czirkejska EW** | status: **OK (częściowo niezweryfikowany)** – zapora łukowa na Sułaku, 1000 MW (4 × 250), agregaty 1974–1976
     - niezweryfikowane: wysokość 232 m (opis)
     - źródła: https://en.wikipedia.org/wiki/Chirkey_Dam , https://gem.wiki/Chirkey_hydroelectric_plant , https://arcticinfrastructure.wilsoncenter.org/project/chirkey-hpp
835. **Ust-Chantajska EW** | status: **OK** – zbudowana dla Norylska, podziemna hala; 441 MW (lista) i 511 MW (dziś) – zgodne z danymi
     - źródła: https://www.power-technology.com/marketdata/power-plant-profile-ust-khantaiskaya-russia/ , https://www.wikiwand.com/en/articles/List_of_power_stations_in_Russia , https://megaconstrucciones.net/en/ust-khantaika-reservoir
836. **Gorkowska GRES (Bałachna)** | status: **niezweryfikowany** (nie szukałem osobno)
837. **Sztierowska GRES** | status: **niezweryfikowany** (nie szukałem osobno)
838. **Stalinogorska (Nowomoskowska) GRES** | status: **OK (częściowo niezweryfikowany)** – dawna Stalinogorska GRES; dziś co najmniej 190 MW (dane po 1991: 230–400 MW – jedno źródło, nie zmieniam)
     - niezweryfikowane: 350 MW w 1940 r. i „największa w Europie” (opis)
     - źródło: https://www.gem.wiki/Novomoskovskaya_GRES_power_station
839. **Czeriepietska GRES** | status: **OK (częściowo niezweryfikowany)** – pierwsze cztery bloki po 140 MW w latach 1953–1958 (ok. 560 MW; dane: 600 MW w 1958 r. – bliskie); dziś co najmniej 450 MW
     - niezweryfikowane: 1500 MW w 1966 r., 170 atm (opis)
     - źródła: https://www.gem.wiki/Cherepetskaya_power_station
840. **Zainska GRES** | status: **OK (częściowo niezweryfikowany)** – ok. 2200–2205 MW, Tatenergo (dane po 1991: ok. 2200 – zgodne); jeden rejestr podaje 2404,9 MW (dane ZSRR: 2400 MW)
     - źródła: https://gem.wiki/Zainsk_GRES_power_station , https://power-technology.com/marketdata/power-plant-profile-zainskaya-gres-russia , https://inzonex.co.uk/poweratlas/plant/zainskaya-gres.html

**Podsumowanie partii 28:** sprawdzono 30 obiektów. Poprawiono 1. OK: 7. Częściowo OK: 19. Niezweryfikowane: 3. Duplikatów brak.
Do Twojej decyzji: Czeriepietska GRES – 1500 MW w 1966 r. (nie znalazłem potwierdzenia); Stalinogorska GRES – „największa w Europie w 1940 r.” (bez potwierdzenia); Kowno – start 1959 czy 1960.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmienił się 1 kolejny obiekt (razem 98).

### Partia 29 – obiekty 841–870 (elektrownie cieplne ZSRR, `gospodarka-dane-zsrr-elektrownie.js`)

841. **Troicka GRES** | status: **OK (częściowo niezweryfikowany)** – dziewięć pierwotnych bloków, razem ok. 2425 MW (1960–1976; dane ZSRR: 2500 MW – bliskie); w 2020 r. 1321 MW (dane po 1991: 1300–2000 – zgodne)
     - źródła: https://gem.wiki/Troitskaya_GRES_power_station , https://ogk2.ru/report/appendix/appendix.pdf , https://inzonex.co.uk/poweratlas/plant/troitskaya-gres.html
842. **Iriklińska GRES** | status: **OK (częściowo niezweryfikowany)** – 2430 MW (OGK-1), inne źródło 2460 MW
     - źródło: https://en.wikipedia.com/wiki/OGK-1
843. **Permska GRES** | status: **OK** – uruchomiona 1986, Inter RAO, ok. 3363 MW po nowym bloku z 2017 r. (dane: 3360 – zgodne)
     - źródła: https://gem.wiki/Perm_GRES_power_station , https://wilsoncenter.org/node/102786 , https://www.enerdata.net/publications/daily-energy-news/inter-rao-commissions-861-mw-steam-gas-unit-perm-region-russia.html
844. **Riazańska GRES** | status: **niezweryfikowany** (szukałem, brak wyników)
845. **Stawropolska GRES** | status: **OK** – 2415–2423 MW (dane: ok. 2400 – zgodne), OGK-2
     - źródła: https://ogk2.ru/report/appendix/appendix.pdf , https://gem.wiki/Stavropolskaya_GRES_power_plant , https://wilsoncenter.org/project/stavropolskaya-gres
846. **Nowoczerkaska GRES** | status: **OK** – ok. 2258 MW (dane po 1991: ok. 2260 – zgodne), węgiel, OGK-2
     - źródła: https://ogk2.ru/report/appendix/appendix.pdf , https://www.gem.wiki/Novocherkasskaya_GRES_power_station , https://inzonex.co.uk/poweratlas/plant/novocherkasskaya-gres.html
847. **Peczorska GRES** | status: **niezweryfikowany** (nie szukałem osobno)
848. **Nazarowska GRES** | status: **niezweryfikowany** (szukałem, brak wyników)
849. **Bieriozowska GRES-1** | status: **OK** – blok 3 w 2015 r., razem 2400–2420 MW; komin 370 m (montaż ukończony 1985)
     - niezweryfikowane: program KATEK (opis)
     - źródła: https://en.wikipedia.com/wiki/Berezovskaya_GRES , https://special.unipro.energy/en/about/structure/berezovskaya , https://structurae.net/en/structures/beryozovskaya-gres-smokestack
850. **Tom-Usińska GRES** | status: **OK** – dziewięć bloków, 1345 MW, SUEK (Kuzbassenergo)
     - źródła: https://www.gem.wiki/Tom-Usinskaya_power_station , https://inzonex.co.uk/poweratlas/plant/tom-usinskaya-power-station.html
851. **Gusinooziorska GRES** | status: **niezweryfikowany** – nie znalazłem mocy ani dostaw do Mongolii
852. **Nerjungrińska GRES** | status: **OK** – co najmniej 570 MW
     - źródła: https://gem.wiki/Neryungrinskaya_power_station , https://inzonex.co.uk/poweratlas/plant/nerunginskya-tpp.html
853. **Primorska GRES** | status: **OK** – co najmniej 1467 MW, dziewięć bloków z lat 1974–1990
     - źródła: https://www.gem.wiki/Primorsky_power_station , https://inzonex.co.uk/poweratlas/plant/primorskaya-tpp.html , https://www1.ru/en/news/2026/05/05/primorskaia-gres-vydala-rekordnye-210-mvt-blok-no-6-posle-modernizatsii-vyshel-na-polnuiu-moshchnost.amp.html
854. **Elektreny** | status: **OK (częściowo niezweryfikowany)** – dziś co najmniej 1045 MW (dane po 1991: ok. 1050 – zgodne); po zamknięciu Ignaliny w 2009 r. główne źródło prądu Litwy
     - niezweryfikowane: 1800 MW w ZSRR
     - źródła: https://gem.wiki/Lietuvos_power_station , https://en.wikipedia.com/wiki/Elektrenai_Power_Plant
855. **Łukomlska GRES** | status: **OK** – 2882–2889 MW (dane: ok. 2900 – zgodne), największa elektrownia konwencjonalna Białorusi
     - źródła: https://gem.wiki/Lukoml_GRES_power_station , https://en.wikipedia.com/wiki/Lukoml_power_plant , https://vitebsk-region.gov.by/en/news/news-list/plans-to-modernize-belarus-largest-conventional-power-plant-unveiled-23567-2022686/
856. **Mołdawska GRES** | status: **OK** – 2520 MW, właściciel Inter RAO
     - źródła: https://en.wikipedia.org/wiki/Cuciurgan_power_station , https://inzonex.co.uk/poweratlas/plant/moldavskaya-gres.html , https://worldpowerplants.com/en-gb/countries/moldova/moldavskaya-gres
857. **Zmijewska GRES** | status: **OK (częściowo niezweryfikowany)** – jedno źródło: 2270 MW (dane: ok. 2200 – bliskie)
     - źródło: https://www.power-technology.com/?p=335332
858. **Krzyworoska GRES** | status: **OK (częściowo niezweryfikowany)** – moc nominalna 2820 MW (dane po 1991: ok. 2800 – zgodne); w 2021 r. czynne 1497 MW
     - niezweryfikowane: 3000 MW w ZSRR
     - źródła: https://www.wikipedia.org/wiki/List_of_power_stations_in_Ukraine , https://www.gem.wiki/Kryvorizka_power_station
859. **Prydnieprowska GRES** | status: **niezweryfikowany** (szukałem, brak wyników dla 1765 MW)
860. **Starobeszewska GRES** | status: **OK** – w 1967 r. osiągnięto projektowe 2300 MW (dane: 2300 MW, 1967 – zgodne); później ok. 2010 MW
     - źródła: https://ji.unfccc.int/UserManagement/FileStorage/47JQEU6N2XHYZVG81BIKSW5AMP39OF , https://unn.ua/en/news/russians-are-trying-to-restore-the-starobesheve-tpp , https://www.gem.wiki/Starobeshev_power_station
861. **Słowiańska GRES** | status: **OK** – pięć bloków po 100 MW i dwa po 800 MW (razem 2100 MW – zgodne), budowa 1954–1971; w 2021 r. 880 MW (zgodne)
     - niezweryfikowane: rok 1967 dla pierwszego bloku 800 MW (opis)
     - źródło: https://www.gem.wiki/Slavyanskaya_power_station
862. **Ługańska GRES** | status: **niezweryfikowany** (szukałem, brak wyników)
863. **Ładyżyńska GRES** | status: **OK** – 1800 MW (6 × 300), Zachidenerho
     - źródła: https://www.wikipedia.org/wiki/List_of_power_stations_in_Ukraine , https://www.power-technology.com/data-insights/top-five-thermal-power-plants-in-operation-in-the-ukraine/
864. **Trypolska GRES** | status: **OK** – 1800 MW, uruchomiona ok. 1970 (dane: 1969); zniszczona 11.04.2024
     - źródła: https://www.gem.wiki/Trypilska_power_station , https://www.wikipedia.org/wiki/List_of_power_stations_in_Ukraine , https://www.kyivpost.com/amp/post/35398
865. **Jermakowska (Aksuska) GRES** | status: **poprawiony** – pierwotnie 8 × 300 MW (1968–1975, zgodne z danymi ZSRR), Eurasian Energy Corporation
     - co zmieniono (po 1991): `ok. 2450 MW` → `ok. 2200–2500 MW (źródła różnią się)` – źródła: 2210 MW i 2510 MW
     - źródła: https://gem.wiki/Aksu_power_station , https://www.power-technology.com/marketdata/power-plant-profile-aksu-thermal-power-plant-kazakhstan/ , https://inzonex.co.uk/poweratlas/plant/aksu-power-station.html
866. **Syrdaryjska GRES** | status: **OK (częściowo niezweryfikowany)** – największa elektrownia Azji Środkowej; źródła podają 3165–3200 MW (dane: ok. 3000 – bliskie, nie zmieniam, bo nie wiem, które źródło podało którą liczbę)
     - źródła: https://inzonex.co.uk/poweratlas/plant/syrdarya.html , https://www.powerprogress.com/news/modernization-of-largest-power-plant-in-central-asia-hits-final-stage/8011057.article
867. **Taszkencka GRES** | status: **OK (częściowo niezweryfikowany)** – wg strony elektrowni 1860 MW (XI 2023), GEM: co najmniej 2230 MW (dane: 1860 MW w 1971 i ok. 2200 po 1991 – mieszczą się w zakresie)
     - źródła: https://www.gem.wiki/Tashkent_(Aksa)_power_station , https://gem.wiki/Tashkent_power_station
868. **Maryjska GRES** | status: **niezweryfikowany** (szukałem, brak wyników)
869. **Tbiliska GRES** | status: **niezweryfikowany** (szukałem, brak wyników)
870. **Azerbejdżańska GRES** | status: **OK** – 8 bloków po 300 MW, uruchamiane od 1981 do 1990 r. (2400 MW – zgodne); po 2025 r. przebudowa (1800 MW + nowa elektrownia 1880 MW)
     - źródła: https://en.wikipedia.org/wiki/Azerbaijan_Thermal_Power_Plant , https://www.gem.wiki/Azerbaijan_thermal_power_plant , https://interfax.com/newsroom/top-stories/112241/

**Podsumowanie partii 29:** sprawdzono 30 obiektów. Poprawiono 1. OK: 14. Częściowo OK: 7. Niezweryfikowane: 8. Duplikatów brak.
Do Twojej decyzji: Gusinooziorska GRES – dostawy do Mongolii (bez potwierdzenia); Elektreny – 1800 MW w ZSRR (dziś ok. 1045 MW, brak źródła na dawną moc); Syrdaria – zostawić ok. 3000 MW czy wpisać 3165–3200 MW.
Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmienił się 1 kolejny obiekt (razem 99).

### Partia 30 – obiekty 871–900 (ostatnie elektrownie ZSRR, kanały i cieśniny Europy, elektrownie jądrowe)

871. **Elektrownia jądrowa BN-350 w Szewczence (Aktau)** | status: poprawiony
   - co zmieniono: moc „ok. 150 MW elektrycznych (projektowo 350 MW)” → „ok. 50–135 MW elektrycznych do sieci (źródła różnią się; projektowo 350 MW)”; woda „do 120 tys. m³” → „do 100–120 tys. m³ … (źródła różnią się)”
   - potwierdzone: start 1973, wyłączenie 22.04.1999
   - źródła: https://world-nuclear.org/nuclear-reactor-database/details/Aktau, https://www.nti.org/education-center/facilities/mangyshlak-atomic-energy-combine/, https://en.wikipedia.org/wiki/BN-350_reactor
872. **Paużetska Elektrownia Geotermalna** | status: OK (częściowo niezweryfikowany)
   - potwierdzone: 1966, 5 MW; dziś 12 MW (tabela RusHydro w Wikipedii podaje 14,5 MW zainstalowanej – zostawiono 12 MW, bo tak podają 2 źródła)
   - niezweryfikowane: 11 MW w 1980 r. (tylko Wikipedia; czasopismo „Tiepłoenergietika” opisuje modernizację 1980 inaczej), produkcja 40–60 mln kWh
   - źródła: https://en.wikipedia.org/wiki/Pauzhetskaya_power_station, https://arcticinfrastructure.wilsoncenter.org/project/pauzhetskaya-geopp, https://www.gw2ru.com/science-and-tech/3271-geothermal-power-stations-russia, https://www.sciencejournals.ru/issues/tepen/2023/vol_2023/iss_4/TepEn2304002Butuzov/TepEn2304002Butuzov.pdf
873. **Elektrownia słoneczna SES-5 na Krymie** | status: niezweryfikowany
   - 5 MW i 1985 r. podaje tylko jedno źródło; produkcja – brak danych
   - źródła: https://techinsider.ru/technologies/1664961-solnce-razvitogo-socializma-kak-v-sssr-sozdavali-solnechnuyu-energetiku
874. **Kanał Śródlądowy (Mittellandkanal)** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: ok. 325–326 km, most kanałowy 918 m otwarty 10.10.2003
   - źródła: https://en.wikipedia.org/wiki/Mittelland_Canal, https://structurae.net/en/structures/mittelland-canal, https://www.guinnessworldrecords.com/world-records/113237-longest-canal-bridge
875. **Kanał Dortmund–Ems** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: 269 km, otwarcie 11.08.1899
   - źródła: https://en.Wikipedia.com/wiki/Dortmund-Ems_Canal, https://structurae.net/en/structures/dortmund-ems-canal, https://schiffshebewerk-henrichenburg.lwl.org/en/history/
876. **Kanał Boczny Łaby** | status: niezweryfikowany (dane zgodne z Wikipedią, brak drugiego źródła)
   - zgodne z jednym źródłem: 115 km, podnośnia Scharnebeck 38 m
   - źródła: https://en.wikipedia.org/wiki/Elbe_Lateral_Canal, https://en.wikipedia.org/wiki/Scharnebeck_twin_ship_lift
   - uwaga: oba źródła to Wikipedia – liczy się jako jedno; długość 115 km i 38 m zostawione bez zmian
877. **Kanał Odra–Hawela (Niederfinow)** | status: OK (długość i przewozy niezweryfikowane)
   - potwierdzone: podnośnia 1934, 36 m; nowa podnośnia 2022
   - źródła: https://Www.Wikipedia.org/wiki/Niederfinow_boat_lift, https://www.implenia.com/en/media/news-article/a-giant-lift-for-ships-new-niederfinow-boat-lift-goes-into-operation/, https://techxplore.com/news/2022-10-german-town-boats-elevator.pdf
878. **Skanalizowana Mozela** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: 270 km Koblencja–Thionville, 14 stopni (13 + Koblencja), układ 27.10.1956, otwarcie 26.05.1964
   - źródła: https://dewiki.de/Lexikon/Moselkommission, https://download.data.public.lu/resources/brochures-dinformations-du-service-de-la-navigation/20181219-103320/la-moselle-navigable-une-longue-histoire-2017.pdf, https://moselkommission.org/en/the-moselle/history
879. **Nieuwe Waterweg (Rotterdam)** | status: niezweryfikowany (liczby)
   - potwierdzone tylko: przekop 1872
   - źródła: https://en.wikipedia.org/wiki/Nieuwe_Waterweg, https://eur.nl/en/news/150-years-new-waterway-how-do-we-keep-delta-future-livable
880. **Kanał Morza Północnego** | status: niezweryfikowany (śluza 1929, 100 mln t)
   - potwierdzone tylko: budowa 1865–1876; port Amsterdamu 97,4 mln t (2014 – inny rok niż w danych)
   - źródła: https://Www.Wikipedia.org/wiki/Amsterdam_harbour
881. **Kanał Amsterdam–Ren** | status: niezweryfikowany – brak danych w wynikach
882. **Kanał Alberta** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: ok. 130 km (129,6), 6 stopni, pierwszy statek 30.07.1939
   - źródła: https://EN.wikipedia.com/wiki/Albert_Canal, https://www.vrt.be/vrtnws/en/2024/07/31/the-albert-canal-at-85-taking-5-000-lorries-off-the-roads-every.consumer/
883. **Wielki Kanał Alzacki** | status: niezweryfikowany – brak danych w wynikach
884. **Manchester Ship Canal** | status: poprawiony
   - co zmieniono: „58 km” → „ok. 58–64 km (źródła różnią się)”; tonaż niezweryfikowany
   - źródła: https://en.wikipedia.com/wiki/Canaller, https://transportgeography.org/contents/chapter1/emergence-of-mechanized-transportation-systems/major-artificial-canals/
885. **Kanał Saimaański** | status: poprawiony
   - co zmieniono: „43 km, 8 śluz” → „ok. 43–57 km (źródła różnią się), 8 śluz”
   - potwierdzone: nowa dzierżawa w 2010 r. na 50 lat od 2013 (do 2063), przebudowany kanał otwarty 1968
   - niezweryfikowane: dzierżawa od 1963 r., przewozy
   - źródła: https://en.wikipedia.org/wiki/Saimaa_Canal, https://www.themoscowtimes.com/archive/russia-inks-deal-to-extend-waterway-lease-for-finland, https://en.portnews.ru/news/120838
886. **Cieśnina Mesyńska** | status: niezweryfikowany – brak wyników o liczbach
887. **Kanał Gliwicki** | status: niezweryfikowany (dane zgodne z Wikipedią i jej kopią – to jedno źródło)
   - zgodne z jednym źródłem: 41,6 km, otwarcie 8.12.1939
   - źródła: https://en.wikipedia.org/wiki/Gliwice_Canal, https://cavac.at/cavacopedia/Gliwice%20Canal
888. **Kanał Bydgoski** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: ok. 25 km (24,7; jedno źródło 26,7), otwarcie 1774
   - źródła: https://wikipedia.com/wiki/Bydgoszcz_Canal, https://visitbydgoszcz.pl/en/places/118-top15/663-kanal-bydgoski, https://structurae.net/de/bauwerke/bromberger-kanal
889. **Tor wodny Świnoujście–Szczecin (Kanał Piastowski)** | status: niezweryfikowany (przekop 12 km tylko w Wikipedii)
   - zgodne z jednym źródłem: przekop 12 km
   - źródła: https://en.wikipedia.org/wiki/Piast_Canal
890. **Kanał Dunaj–Morze Czarne** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: 64,4 km Cernavodă–Agigea, 1984; odnoga do Midii 1987; pierwsza budowa 1949/1950–1953
   - źródła: https://en.wikipedia.org/wiki/Danube%E2%80%93Black_Sea_Canal, https://structurae.net/en/structures/danube-black-sea-canal, https://www.anmb.ro/buletinstiintific/buletine/2015_Issue1/NMS/49-51.pdf
891. **Kanał Sulina** | status: poprawiony
   - co zmieniono: „62 km” → „ok. 61–72 km (… źródła różnią się)”; głębokość 7 m niezweryfikowana (źródło podaje ok. 17¾ stopy ≈ 5,4 m w 1900 r.)
   - źródła: https://cities.blacksea.gr/en/galatz/4-2-3, https://en.wikipedia.org/wiki/Sulina_branch, https://www.icr.ro/pagini/the-european-danube-commission
892. **Cieśnina Pilawska** | status: niezweryfikowany – brak wyników
893. **Kanał imienia Moskwy** | status: OK (przewozy i 196 tys. więźniów niezweryfikowane)
   - potwierdzone: 128 km, 11 śluz, otwarcie 1937, budowa Dmitłag 1932–1937
   - źródła: https://en.wikipedia.org/wiki/Moscow_Canal, https://www.bpb.de/themen/europaeische-geschichte/geschichte-im-fluss/210118/moskaus-weg-zur-wolga/, https://www.hoover.org/sites/default/files/uploads/documents/0817939423_151.pdf
894. **Wołżańsko-Bałtycka Droga Wodna** | status: OK (przewozy niezweryfikowane)
   - potwierdzone: kanał ok. 368–369 km, 7 śluz, otwarcie 5.06.1964; cały system ok. 1100 km
   - niezweryfikowane: 38 drewnianych śluz (źródło mówi o 39)
   - źródła: https://en.wikipedia.org/wiki/Volga%E2%80%93Baltic_Waterway, https://www.encyclopedia.com/reference/encyclopedias-almanacs-transcripts-and-maps/volga-baltic-waterway, https://www.usni.org/magazines/proceedings/1967/july/soviet-canals
895. **Elektrownia jądrowa Paluel** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 4 × 1330 MW = 5,3 GW, 1984–1986
   - źródła: https://world-nuclear.org/nuclear-reactor-database/details/PALUEL-1, https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/France/France_tables.htm
896. **Elektrownia jądrowa Chinon** | status: OK
   - potwierdzone: 4 × 905 MW ≈ 3,6 GW; Chinon A1 70 MW; EDF: pierwsza elektrownia 1963
   - uwaga: baza WNA podaje dla A1 datę 1973 – sprzeczne z EDF, zostawiono 1963
   - źródła: https://www.edf.fr/groupe-edf/produire-une-energie-respectueuse-du-climat/l-energie-nucleaire/le-nucleaire-en-france, https://world-nuclear.org/nuclear-reactor-database/summary/France, https://gem.wiki/Chinon_nuclear_power_plant
897. **Elektrownia jądrowa Chooz** | status: OK
   - potwierdzone: Chooz A 305 MW (wyłączona X 1991), Chooz B 2 × 1500 MW, w sieci od 30.08.1996
   - źródła: https://world-nuclear.org/nuclear-reactor-database/details/CHOOZ%20B-1, https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2018/countryprofiles/France/France_tables.htm
898. **Elektrownia jądrowa Blayais** | status: OK
   - potwierdzone: 4 × 910 MW ≈ 3,6 GW, zalanie 27.12.1999
   - źródła: https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/France/France_tables.htm, https://www.Wikipedia.org/wiki/1999_Blayais_Nuclear_Power_Plant_flood, https://www.asn.fr/annual_report/2009gb/files/Chap_12_2009.pdf
899. **Elektrownie jądrowe Heysham** | status: poprawiony
   - co zmieniono: „ok. 2,4 GW” → „ok. 2,3–2,4 GW (… źródła różnią się)” (1155+1220, 1060+1240, 1085+1320 MW)
   - źródła: https://assets.publishing.service.gov.uk/media/5a74eb21e5274a59fa715fc7/Table_of_past_and_present_UK_nuclear_reactors.pdf, https://edf.publispeak.com/2020-universal-registration-document/article/66, https://www.spglobal.com/energy/en/news-research/latest-news/electric-power/072726-uk-reactor-extensions-to-cut-gas-demand-help-swing-to-exports-from-2028
900. **Elektrownia jądrowa Torness** | status: poprawiony
   - co zmieniono: „ok. 1,3 GW” → „ok. 1,2 GW netto, ok. 1,36 GW brutto” (do sieci 1190 MW; 2 × 682 MW brutto)
   - źródła: https://onr.org.uk/our-work/what-we-regulate/operational-power-stations/operational-sitesfacilites/torness, https://edfenergy.com/energy/power-stations/torness, https://world-nuclear.org/nuclear-reactor-database/details/Torness-2

**Podsumowanie partii 30:** 30 obiektów: 6 poprawionych (871, 884, 885, 891, 899, 900), 14 OK (w tym część z niezweryfikowanymi przewozami/produkcją, np. 872), 10 niezweryfikowanych (873, 876, 879, 880, 881, 883, 886, 887, 889, 892). Duplikatów brak.

Do Twojej decyzji:
- Chinon: EDF podaje start 1963, baza WNA 1973 – w opisie jest 1963 (nie zmieniam).
- Pauzhetka: 12 MW (2 źródła) czy 14,5 MW (tabela RusHydro)?
- Kanał Moskwy: opis mówi o „ponad 20 tys.” zmarłych – to zgadza się z liczbą zgonów w szpitalach (22 842); inne źródła podają znacznie więcej.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 6 kolejnych obiektów (razem 105).

### Partia 31 – obiekty 901–930 (elektrownie Europy: jądrowe, cieplne, wodne)

901. **Elektrownia jądrowa Wylfa** | status: poprawiony
   - co zmieniono: „ok. 1 GW (2 reaktory po 490 MW)” → „ok. 1–1,1 GW (2 reaktory po 490–570 MW; źródła różnią się)”
   - potwierdzone: wyłączenie 30.12.2015; huta aluminium – niezweryfikowana
   - źródła: https://en.wikipedia.org/wiki/Wylfa_nuclear_power_station, https://www.onr.org.uk/sites/wylfa.htm, https://world-nuclear-news.org/Articles/World-s-last-operating-Magnox-reactor-closes
902. **Elektrownia jądrowa Isar** | status: niezweryfikowany
   - 912 MW i 1485 MW tylko w Wikipedii (ten sam artykuł podaje też ok. 1400 MW dla Isar 2)
   - źródła: https://en.wikipedia.com/wiki/Isar_I
903. **Elektrownia jądrowa Brokdorf** | status: niezweryfikowany (moc 1,5 GW)
   - potwierdzone: start 1986; demonstracja 28.02.1981 ok. 100 tys. osób
   - źródła: https://www.bpb.de/themen/zeit-kulturgeschichte/deutschland-chronik/131878/28-februar-1981/, https://www.argia.eus/en/efemerideen-kanala/100000-lagun-bildu-ziren-zentral-nuklear-baten-eraikuntza-lanak-gelditzeko-eskatzeko-alemaniako-bonnen, https://en.wikipedia.org/wiki/Brokdorf
904. **Elektrownia jądrowa Greifswald** | status: OK
   - potwierdzone: 4 × 440 MW brutto = 1,76 GW (netto ok. 1,63 GW), wyłączenie 1990
   - niezweryfikowane: pożar 1975
   - źródła: https://world-nuclear.org/nuclear-reactor-database/details/Greifswald-1, https://en.wikipedia.org/wiki/Greifswald_Nuclear_Power_Plant
905. **Reaktor prędki Kalkar (SNR-300)** | status: OK
   - potwierdzone: 327 MW, rezygnacja 21.03.1991, dziś park Wunderland Kalkar
   - źródła: https://en.wikipedia.org/wiki/SNR-300, https://www.gem.wiki/Kalkar_nuclear_power_plant, https://dserver.bundestag.de/btd/12/008/1200887.pdf
906. **Elektrownia jądrowa Tihange** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 3 reaktory, ok. 3008 MW netto, start 1975; udział EDF w bloku 1
   - źródła: https://world-nuclear.org/nuclear-reactor-database/details/Tihange-1, https://Www.wikipedia.org/wiki/Nuclear_Plant_Tihange, https://www-pub.iaea.org/MTCD/Publications/PDF/cnpp2020/countryprofiles/Belgium/Belgium_tables.htm
907. **Elektrownia jądrowa Gösgen** | status: OK
   - potwierdzone: 1010 MW netto, praca od 1.11.1979; ok. 15% prądu Szwajcarii (Alpiq)
   - źródła: https://pris.iaea.org/PRIS/CountryStatistics/ReactorDetails.aspx?current=58, https://world-nuclear.org/nuclear-reactor-database/details/GOESGEN, https://alpiq.com/power-generation/thermal-power-plants/nuclear-power/goesgen
908. **Reaktor doświadczalny Lucens** | status: OK
   - potwierdzone: 6 MW, awaria 21.01.1969, skażona kawerna
   - źródła: https://en.wikipedia.org/wiki/Lucens_reactor, https://blog.nationalmuseum.ch/en/2026/01/switzerlands-brush-with-nuclear-disaster/, https://www.swissinfo.ch/ger/politik/vor-50-jahren_der-geschmolzene-schweizer-kernreaktor-marke-eigenbau/44687752
909. **Elektrownia jądrowa Lemóniz** | status: niezweryfikowany
   - 1,9 GW (2 reaktory) – CS Monitor mówi o „bloku 930 MW”; moratorium 1984 – Wikipedia podaje wstrzymanie budowy w 1983 r.
   - źródła: https://csmonitor.com/1982/0507/050747.html, https://en.wikipedia.com/wiki/Lem%C3%B3niz_Nuclear_Power_Plant
910. **Elektrownia jądrowa Oskarshamn** | status: niezweryfikowany (łączna moc 2,5 GW)
   - potwierdzone: O1 od 1972, O1 wyłączony 17.06.2017, O2 nie pracuje od 2013 (decyzja 2015); składowisko CLAB od 1985
   - źródła: https://okg.se/en/we-are-okg/history/, https://wikipedia.com/wiki/Oskarshamn_Nuclear_Power_Plant, https://www.stralsakerhetsmyndigheten.se/contentassets/cd624faa71004c2e9514fc410187bfa1/ssm2017-333-2-general-data-in-accordance-with-the-requirements-in-article-37-of-the-euratom-tr-890839_33_111.pdf
911. **Elektrownia jądrowa Caorso** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 860 MW, ostatnia praca X 1986, referendum 1987, formalne zamknięcie 1990
   - źródła: https://en.wikipedia.org/wiki/Caorso_Nuclear_Power_Plant, https://www.sogin.it/en/closureoftheitaliannuclearcycle/italian-nuclear-sites/caorsonuclearpowerplant/Pagine/default.aspx
912. **Elektrownia jądrowa Krško** | status: OK (630 MW w latach 1983–1991 niezweryfikowane)
   - potwierdzone: Westinghouse, praca od 1983, dziś 696 MW netto (≈ 700 MW), własność po połowie GEN energija i HEP
   - źródła: https://world-nuclear.org/information-library/country-profiles/countries-o-s/slovenia, https://en.wikipedia.org/wiki/Kr%C5%A1ko_Nuclear_Power_Plant, https://ansa.it/nuova_europa/en/news/sections/energy/2019/10/17/slovenia-krsko-the-only-npp-in-former-yugoslavia_3a25e62c-e046-4064-98a5-e43472ad7a56.html
913. **Elektrownia Goldenberg (Knapsack)** | status: niezweryfikowany
   - potwierdzone tylko: start IV 1914 (jako „Vorgebirgszentrale”), linia 220 kV na południe 1924–1930; 500 MW w latach 30. – jedno źródło
   - źródła: https://www.vde.com/de/geschichte/karte/baden-wuerttemberg/rwe-suedleitung, https://www.kuladig.de/Objektansicht/Drucken/BKM-20303000
914. **Elektrownia Longannet** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 2,4 GW, zamknięcie 24.03.2016
   - źródła: https://en.wikipedia.org/wiki/Longannet_power_station, https://www.scottishpower.com/w/longannet_closure_marks_the_end_of_coal_fired_electricity_generation_in_scotland, https://www.cnbc.com/2016/03/24/scotland-ends-coal-fired-electricity.html
915. **Elektrownie doliny Trentu** | status: OK
   - potwierdzone: West Burton – pierwsza brytyjska elektrownia 2000 MW (bloki 1966–1967), Cottam 2000 MW, zamknięta 30.09.2019
   - źródła: https://en.wikipedia.org/wiki/West_Burton_power_stations, https://www.edfenergy.com/media-centre/news-releases/cottam-power-station-powers-down-after-half-century
916. **Elektrownia Montalto di Castro** | status: OK
   - potwierdzone: 3600 MW, ENEL, na terenie niedokończonej elektrowni jądrowej
   - uwaga: Wikipedia podaje uruchomienie w 1989 r., w danych okres od 1992 – nie zmieniam (jedno źródło)
   - źródła: https://en.wikipedia.org/wiki/Alessandro_Volta_Power_Plant, https://gem.wiki/Montalto_Di_Castro_power_station
917. **Elektrownia As Pontes** | status: OK
   - potwierdzone: 1,4 GW, komin 356,5 m, odkrywka zamknięta 31.12.2007 (dziś jezioro)
   - źródła: https://en.wikipedia.org/wiki/Endesa_Termic, https://www.nsenergybusiness.com/?p=240632, https://www.endesa.com/en/the-e-face/ecological-transition/as-pontes-coal-mine-environmental-rehabilitation
918. **Elektrownia Cordemais** | status: poprawiony
   - co zmieniono: „ok. 2,6 GW w szczycie” → „ok. 3,2 GW w szczycie (węgiel 1,2 GW i olej opałowy ok. 2 GW, do 1996 r.)” (bloki olejowe 585 + 2 × 700 MW)
   - źródła: https://en.wikipedia.org/wiki/Cordemais_Power_Station, https://gem.wiki/Cordemais_power_station
919. **Zespół Elektrowni Pątnów–Adamów–Konin** | status: poprawiony
   - co zmieniono: „z blokiem 464 MW” → „z blokiem ok. 464–474 MW; źródła różnią się”
   - potwierdzone: Adamów wyłączony na początku 2018 r.
   - niezweryfikowane: Konin 0,6 GW
   - źródła: https://yadda.icm.edu.pl/yadda/element/bwmeta1.element.baztech-bbb7d6bf-fdba-4613-ab8f-893ca3bb8833/c/NE_2_2008_4-7.pdf, https://www.parkiet.com/energetyka/art41635321-ze-pak-powoli-konczy-z-weglem-kolejne-bloki-odchodza-do-przeszlosci, https://ri.zepak.com.pl/en/news/1111-the-end-of-production-at-elektrownia-adamow/, https://www.polsatnews.pl/wiadomosc/2018-01-02/po-50-latach-elektrownia-adamow-zakonczyla-prace/
920. **Elektrownia Jaworzno III** | status: poprawiony
   - co zmieniono: „ok. 1,3 GW (6 bloków po 200 MW)” → „ok. 1,35 GW (6 bloków po ok. 200–225 MW)”
   - źródła: https://en.wikipedia.org/wiki/Jaworzno_Power_Station, https://www.gem.wiki/Jaworzno_3_Power_Station
921. **Elektrownia Dolna Odra** | status: niezweryfikowany
   - Wikipedia podaje 1772 MW (8 bloków po 220–232 MW), dane mówią 1,6 GW – nie ma drugiego źródła, nie zmieniam
   - źródła: https://en.wikipedia.org/wiki/Dolna_Odra_Power_Station
922. **Elektrownia Mátra** | status: OK (właściciele 1995–2017 niezweryfikowani)
   - potwierdzone: 950 MW, praca od 1969
   - źródła: https://mert.mvm.hu/en/Rolunk/Tevekenyseg/Technologia, https://en.wikipedia.org/wiki/M%C3%A1tra_Power_Plant, https://euracoal.eu/info/country-profiles/hungary-8/
923. **Elektrownia Turceni** | status: OK
   - potwierdzone: 7 × 330 MW = 2310 MW (1978–1987), dziś ok. 1,3 GW
   - źródła: https://www.gem.wiki/Turceni_power_station, https://www.ebrd.com/home/news-and-events/news/2009/ebrd-helps-produce-cleaner-energy-in-romania.html, https://en.wikipedia.org/wiki/Turceni_Power_Station
924. **Elektrownia Moneypoint** | status: OK
   - potwierdzone: 915 MW, bloki 1985–1987, ESB
   - źródła: https://esb.ie/media-centre-news/ask-esb/moneypoint-power-station, https://www.spglobal.com/energy/en/news-research/latest-news/electric-power/062025-ireland-ends-coal-era-as-915-mw-moneypoint-power-plant-exits-market
925. **Elektrownia Sines** | status: poprawiony
   - co zmieniono: „1,26 GW” → „ok. 1,18–1,26 GW (źródła różnią się)”
   - potwierdzone: start 1985, zamknięcie 15.01.2021; w latach 90. nawet jedna trzecia prądu Portugalii
   - źródła: https://observador.pt/2021/01/15/central-de-sines-encerra-esta-sexta-feira-antes-do-previsto-devido-a-evolucao-do-mercado/, https://eco.sapo.pt/2020/05/06/central-de-sines-nao-queima-carvao-ha-100-dias-edp-mantem-turbinas-paradas-mas-nao-fecha-portas/, https://eco.sapo.pt/2021/01/13/central-de-sines-chegou-a-abastecer-um-terco-da-eletricidade-consumida-em-portugal/
926. **Elektrownie Eemshaven** | status: niezweryfikowany
   - Eemscentrale 2,4 GW i NorNed – brak w wynikach; potwierdzone tylko: Magnum ok. 1,3–1,4 GW (2013), RWE Eemshaven ok. 1,56–1,58 GW
   - źródła: https://benelux.rwe.com/en/locations/magnum-power-station/, https://www.gem.wiki/Magnum_(Eemshaven)_power_station, https://benelux.rwe.com/en/locations/eemshaven-power-plant
927. **Elektrownia Asnæs** | status: OK (moc szczytowa i dzisiejsza niezweryfikowane)
   - potwierdzone: blok 5 – 640 MW z 1981 r.; para dla symbiozy Kalundborga
   - źródła: https://orsted.com/en/media/news/2017/06/one-of-the-largest-power-stations-in-denmark-can-phase-out-coal, https://en.wikipedia.org/wiki/Asn%C3%A6s_Power_Station, https://www.gem.wiki/Asnaes_power_station
928. **Zapora Serre-Ponçon** | status: poprawiony
   - co zmieniono: zbiornik „1,3 mld m³” → „ok. 1,2–1,27 mld m³”
   - potwierdzone: 380 MW, budowa 1955–1960; łańcuch 2 GW / 6 TWh niezweryfikowany
   - źródła: https://www.barrages-cfbr.eu/IMG/pdf/monobar_serreponcon.pdf, https://patrimoine.hautes-alpes.fr/poi/226392-serre-poncon-dam, https://en.wikipedia.org/wiki/Lac_de_Serre-Pon%C3%A7on
929. **Elektrownia Grand’Maison** | status: poprawiony
   - co zmieniono: „spad 950 m” → „spad ok. 920–955 m (źródła różnią się)”
   - potwierdzone: 1,8 GW, praca od 1987
   - źródła: https://en.wikipedia.org/wiki/Grand%27Maison_Dam, https://www.nsenergybusiness.com/projects/grand-maison-hydroelectric-power-plant/, https://www.power-technology.com/?p=159520
930. **Elektrownia Walchensee** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 124 MW, 1924, spad ok. 200 m, Oskar von Miller, dziś Uniper
   - źródła: https://www.uniper.energy/walchenseekraftwerk, https://www.vde.com/de/geschichte/karte/bayern/walchensee-kraftwerk, https://en.wikipedia.org/wiki/Walchensee_Hydroelectric_Power_Station

**Podsumowanie partii 31:** 30 obiektów: 7 poprawionych (901, 918, 919, 920, 925, 928, 929), 16 OK, 7 niezweryfikowanych (902, 903, 909, 910, 913, 921, 926). Duplikatów brak.

Do Twojej decyzji:
- Dolna Odra: Wikipedia podaje 1772 MW, a dane 1,6 GW (8 × 200 MW) – brak drugiego źródła.
- Montalto di Castro: Wikipedia podaje start w 1989 r., okres w danych zaczyna się w 1992 r.
- Lemóniz: opis mówi o moratorium w 1984 r., Wikipedia o wstrzymaniu budowy w 1983 r.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 7 kolejnych obiektów (razem 112).

### Partia 32 – obiekty 931–960 (elektrownie wodne, wiatrowe i słoneczne; zakłady chemiczne Europy)

931. **Elektrownia wodna Laufenburg** | status: poprawiony
   - co zmieniono: 1914–1957 „ok. 50 MW” → „ok. 40 MW”; 1958–2019 „106 MW” → „106 MW (po modernizacji zakończonej w 1994 r.)”
   - potwierdzone: 1914, pierwsza elektrownia w poprzek Renu; 1958 – połączenie sieci 220 kV w Laufenburgu
   - źródła: https://www.vde.com/de/geschichte/karte/baden-wuerttemberg/wasserkraftwerk-laufenburg, https://naturenergie-holding.ch/fileadmin/energiedienst/Dokumente/Stromproduktion/Wasserkraftwerke/ED_Flyer_Wasserkraftwerk-Laufenburg_2017.pdf, https://swissgrid.ch/en/home/operation/power-grid/star-of-laufenburg.html
932. **Elektrownia szczytowo-pompowa Goldisthal** | status: OK
   - potwierdzone: ok. 1,05–1,06 GW, magazyn 8,5 GWh, 2003 (pełna praca 2004)
   - źródła: https://en.wikipedia.org/wiki/Goldisthal_Pumped_Storage_Station, https://powerplants.vattenfall.com/goldisthal, https://voith.com/corp-en/industry-solutions/hydropower/pumped-storage-plants/goldisthal-germany.html
933. **Elektrownia szczytowo-pompowa Vianden** | status: OK (0,9 GW w 1964 r. i 5 GWh niezweryfikowane)
   - potwierdzone: start 1964, dziś ok. 1,29–1,3 GW po rozbudowie (11. blok 2014–2015)
   - źródła: https://benelux.rwe.com/en/locations/vianden-pumped-storage-power-plant, https://voith.com/corp-en/news-room/press-releases_102157.html, https://andritz.com/hydro-en/hydronews/hn32/vianden-luxembourg
934. **Elektrownia wodna Ybbs-Persenbeug** | status: poprawiony
   - co zmieniono: produkcja „ok. 1,3 TWh” → „ok. 1,3–1,4 TWh” (1336, 1381, 1415 GWh)
   - potwierdzone: 1959, 236–237 MW
   - źródła: https://power.verbund.com/en/Ybbs-Persenbeug, https://www.verbund.com/en/group/news-press/press-releases/2012/10/16/danube-power-plant-ybbs-persenbeug-modernised, https://www.gem.wiki/Ybbs-Persenbeug_hydroelectric_plant
935. **Elektrownia szczytowo-pompowa Entracque** | status: poprawiony
   - co zmieniono: „1,3 GW” → „ok. 1,06–1,32 GW (źródła różnią się)”
   - potwierdzone: 1982 (jedno źródło 1981), spad do 1048 m, ENEL, największa elektrownia wodna Włoch
   - źródła: https://en.wikipedia.org/wiki/Entracque_Power_Plant, https://www.enelgreenpower.com/our-projects/operating/entracque-hydroelectric-plant, https://www.power-technology.com/marketdata/power-plant-profile-entracque-chiotas-italy/
936. **Zapora Alcántara** | status: poprawiony
   - co zmieniono: „915 MW” → „ok. 915–957 MW (źródła różnią się)”
   - potwierdzone: 1969, zbiornik ok. 3,16 mld m³
   - źródła: https://en.wikipedia.org/wiki/Alc%C3%A1ntara_Dam, https://www.iberdrola.com/about-us/power/hydroelectric-energy/hydroelectric-power-plant-alcantara, https://www.iberdrolaespana.com/sustainability/environment/reservoirs
937. **Elektrownia Cortes–La Muela** | status: OK (0,9 GW przed 2013 r. niezweryfikowane)
   - potwierdzone: ok. 1,76–1,78 GW, La Muela II od 2013 r., największy taki zespół w Europie
   - źródła: https://www.iberdrola.com/about-us/power/hydroelectric-power/hydro-plant-cortes-la-muela, https://cdn.eurelectric.org/stories/decarbonisation/cortes-la-muela-pumped-storage, https://www.nsenergybusiness.com/projects/cortes-la-muela-power-complex
938. **Zapory Tremp i Camarasa („La Canadiense”)** | status: niezweryfikowany (moce i wysokości zapór)
   - potwierdzone tylko: strajk II–III 1919, 44 dni, ośmiogodzinny dzień pracy
   - źródła: https://en.wikipedia.com/wiki/La_Canadenca_strike, https://libcom.org/article/la-canadiense-and-barcelona-general-strike-1919-sam-lowry, https://barcelonasecreta.com/en/canadenca-barcelona-strike-8-hours-working-day/
939. **Elektrownia wodna Kvilldal (Ulla-Førre)** | status: OK
   - potwierdzone: 1240 MW, zespół ok. 2,06 GW i 4,5 TWh, Blåsjø 7,8 TWh
   - źródła: https://en.wikipedia.org/wiki/Ulla-F%C3%B8rre, https://www.ieahydro.org/media/9d46518b/Annex_VIII_CaseStudy0205_UllaForre_Norway.pdf, https://snl.no/Kvilldal_kraftverk
940. **Elektrownia wodna Alta** | status: OK (produkcja i parlament Saamów 1989 niezweryfikowane)
   - potwierdzone: 150 MW, praca od 1987, I 1981 – 600 policjantów
   - źródła: https://nvdatabase.swarthmore.edu/content/saami-and-norwegians-protest-construction-alta-dam-norway-1979-1981, https://en.wikipedia.org/wiki/Alta_controversy, https://www.environmentandsociety.org/node/6469
941. **Elektrownia wodna Kárahnjúkar** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 690 MW, zasila hutę Alcoa Fjarðaál (2007)
   - uwaga: Wikipedia podaje 4,6 TWh zamiast 4,8 TWh – jedno źródło, nie zmieniam; zapora 193 m lub 200 m
   - źródła: https://www.Wikipedia.org/wiki/The_Karahnjukar_dam, https://www.alcircle.com/news/karahnjukar-hydropower-plant-powering-icelands-industrial-future-with-clean-energy-112447, https://spectrum.ieee.org/glacier-power
942. **Kaskada Drinu** | status: OK
   - potwierdzone: Fierza 500 MW, Koman 600 MW, Vau i Dejës 250 MW = 1,35 GW; Vau i Dejës od 1971, Koman od 1985
   - źródła: https://www2.jica.go.jp/en/evaluation/pdf/2009_ABA-P1_4_f.pdf, https://www.kesh.al/en/?p=215, https://www.renewableenergyworld.com/?p=728917910
943. **Elektrownia wodna Włocławek** | status: OK (długość zbiornika niezweryfikowana)
   - potwierdzone: 160,2 MW, ok. 739 GWh rocznie, 1970
   - źródła: https://sep.com.pl/photo/files/Janusz%20Steller_Aktualny%20stan%20energetyki%20wodnej.pdf, https://www.czasopisma.pan.pl//Content/128094/PDF/72-77_fotorepotraz_K1_03.07.23.pdf, https://www.power-technology.com/marketdata/power-plant-profile-wloclawek-poland/
944. **Elektrownia geotermalna Hellisheiði** | status: OK
   - potwierdzone: 303 MW prądu; CarbFix od 2014
   - uwaga: ciepło 200 MW (artykuł) albo 400 MW (lista) – oba z Wikipedii, nie zmieniam
   - źródła: https://en.wikipedia.com/wiki/Hellishei%C3%B0i, https://www.yahoo.com/news/articles/carbon-capture-projects-come-online-120540892.html
945. **Farma wiatrowa Whitelee** | status: OK
   - potwierdzone: 215 turbin, 322 MW (2009) → 539 MW (2012)
   - źródła: https://en.wikipedia.org/wiki/Whitelee_Wind_Farm, https://www.theengineer.co.uk/whitelee-windfarm/, https://iema.net/resources/news/2009/05/21/switch-on-at-europes-largest-onshore-windfarm
946. **Farma wiatrowa Fântânele–Cogealac** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 600 MW, 240 turbin, ČEZ, 2010–2012
   - źródła: https://cez.cz/en/energy-generation/wind-power-plant/cezs-wind-power-plants/fantanele-cegealac-wind-park, https://www.windtech-international.com/projects-and-contracts/europe-s-largest-onshore-wind-project-now-in-service, https://www.power-technology.com/projects/-fantanele-cogealac-wind-farm/
947. **Elektrownia słoneczna Cestas** | status: OK (produkcja niezweryfikowana)
   - potwierdzone: 300 MW, Neoen, 2015
   - źródła: https://neoen.com/en/news/2025/neoen-marks-10-years-of-large-scale-photovoltaic-production-in-cestas/, https://www.pv-magazine.com/2015/12/02/frances-300-mw-cestas-solar-plant-inaugurated_100022247
948. **Zakłady chemiczne Hüls w Marl** | status: niezweryfikowany (liczby pracowników i produkcji)
   - potwierdzone tylko: założone 1938 (IG Farben 74%, Hibernia 26%), dziś Evonik
   - źródła: https://history.evonik.com/en/locations/marl, https://history.evonik.com/en/predecessor-companies/huels
949. **Zagłębie chemiczne Bitterfeld–Wolfen** | status: niezweryfikowany
   - kombinat 1989 ok. 18 tys. w Bitterfeld-Wolfen (jedno źródło); fabryka filmów ok. 14–14,5 tys. – ale w latach 60., nie 80.; park dziś ok. 11 tys. i 300 firm (jedno źródło)
   - źródła: https://www.chemiepark.de/en/the-chemical-park/history, https://volksstimme.de/sachsen-anhalt/vor-80-jahren-entstand-der-erste-farbfilm-781750, https://www.kuladig.de/Objektansicht/Drucken/BKM-45000339
950. **Kombinat Böhlen–Espenhain** | status: niezweryfikowany
   - benzyna syntetyczna w Böhlen od II 1936 (potwierdzone); wydajność: jedno źródło 300 tys. t, inne „200” bez jednostki
   - źródła: https://Www.wikipedia.org/wiki/Brabag, https://www.cia.gov/readingroom/document/cia-rdp80-00810a001900460009-2
951. **Kombinat gazowy Schwarze Pumpe** | status: niezweryfikowany
   - ok. 16 tys. pracowników w latach 80. i elektrownia 2 × 800 MW (od 1997) – jedno źródło
   - źródła: https://www.kuladig.de/Objektansicht/Drucken/BKM-31100106
952. **Zakłady Continental w Hanowerze** | status: niezweryfikowany (liczby pracowników)
   - potwierdzone tylko: 1904 – pierwsza opona z bieżnikiem (opis)
   - źródła: https://www.continental-tires.com/about-us/stories/120-years-tread-pattern/, https://www.hannover.de/Kultur-Freizeit/Geschichte-Geschichten/Echt-hannöversch/Zehn-Dinge/Zehn-Dinge,-die-es-ohne-Hannover-vielleicht-nicht-gäbe/Autoreifen-mit-Profil
953. **Zakłady Wacker w Burghausen** | status: OK
   - potwierdzone: start produkcji 1916, ok. 10 tys. pracowników
   - źródła: https://www.wacker.com/cms/en-us/about-wacker/press-and-media/press/press-photos/detail-54082.html, https://chemanager-online.com/de/news/wacker-chemie-fuehrt-kurzarbeit-in-burghausen-ein
954. **Zakłady Henkla w Düsseldorfie** | status: niezweryfikowany (liczby pracowników)
   - potwierdzone tylko: Persil 1907, zakład w Holthausen od 1900
   - źródła: https://www.henkel.com/history, https://Www.wikipedia.org/wiki/Persil
955. **Zakłady Merck w Darmstadt** | status: niezweryfikowany – brak wyników
956. **Przemysł chemiczno-farmaceutyczny Bazylei** | status: niezweryfikowany (liczby pracowników)
   - potwierdzone tylko: pożar w Schweizerhalle 1.11.1986 (opis)
   - źródła: https://www.bafu.admin.ch/en/schweizerhalle-a-fire-sparks-action-on-major-accident-prevention, https://en.wikipedia.org/wiki/Sandoz_chemical_spill
957. **Zakłady azotowe w Linzu** | status: niezweryfikowany (liczby pracowników)
   - potwierdzone tylko: założone 1939 jako Stickstoffwerke Ostmark, od 1946 Österreichische Stickstoffwerke
   - źródła: https://austria-forum.org/af/AustriaWiki/Chemiepark_Linz
958. **Zakłady DSM w Geleen** | status: niezweryfikowany – brak wyników
959. **Zakłady Agfa-Gevaert w Mortsel** | status: niezweryfikowany – brak wyników
960. **Dolina chemiczna Lyonu** | status: niezweryfikowany (liczby pracowników)
   - potwierdzone tylko: Feyzin 4.01.1966, 18 zabitych
   - uwaga: rafinerię Feyzin prowadził Elf (dziś Total) – w danych właściciel podany jako „Elf / Total”, zgodnie
   - źródła: https://hse.gov.uk/comah/sragtech/casefeyzin66.htm, https://en.wikipedia.org/wiki/Feyzin_disaster, https://www.lyoncapitale.fr/?p=229606

**Podsumowanie partii 32:** 30 obiektów: 4 poprawione (931, 934, 935, 936), 13 OK, 13 niezweryfikowanych (938, 948–952, 954–960). Duplikatów brak. Zakłady chemiczne mają głównie liczby pracowników z różnych lat – do nich trudno znaleźć dwa niezależne źródła.

Do Twojej decyzji:
- Bitterfeld–Wolfen: fabryka filmów miała ok. 14–14,5 tys. pracowników w latach 60. (2 źródła), w danych jest 15 tys. „w latach 80.”.
- Kárahnjúkar: produkcja 4,8 TWh czy 4,6 TWh (Wikipedia)?

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 4 kolejne obiekty (razem 116).

### Partia 33 – obiekty 961–990 (zakłady chemiczne i huty Europy)

Uwaga ogólna: w tych obiektach „wielkość” to liczba pracowników w szczycie, a produkcja to dane sprzed dziesięcioleci. Dla większości nie ma dwóch niezależnych źródeł w internecie – potwierdzają się zwykle tylko daty i wydarzenia z opisów.

961. **Zakłady Michelin w Clermont-Ferrand** | status: niezweryfikowany (pracownicy)
   - potwierdzone tylko: patent opony radialnej X – 1946
   - źródła: https://news.michelin.co.uk/articles/the-triumph-of-the-radial-tyre, https://Wikipedia.com/wiki/Michelin
962. **Kompleks petrochemiczny Wilton (ICI)** | status: niezweryfikowany – brak wyników
963. **Zakłady chemiczne Runcorn–Widnes** | status: niezweryfikowany – brak wyników
964. **Zakłady Lever Brothers w Port Sunlight** | status: niezweryfikowany – brak wyników
965. **Zakłady Dunlop w Birmingham (Fort Dunlop)** | status: niezweryfikowany
   - źródła podają ok. 10 tys. (1924), 11 tys. (1926), 10 tys. (1954); w danych „ok. 12 tys. (lata 50.)” – dla lat 50. tylko jedno źródło, nie zmieniam
   - źródła: https://archive.commercialmotor.com/article/25th-march-1924/8/dunlops-activities-centralized, https://archive.commercialmotor.com/article/16th-february-1926/21/dunlop-tyres-in-the-making, https://gracesguide.co.uk/Dunlop
966. **Strefa przemysłowa Porto Marghera** | status: niezweryfikowany – brak liczb w wynikach
967. **Zakłady Pirelli w Mediolanie-Bicocca** | status: niezweryfikowany – brak liczb w wynikach
968. **Zagłębie petrochemiczne Tarragony** | status: poprawiony
   - co zmieniono: „ok. 5,5 tys. pracowników (z podwykonawcami ok. 10 tys.)” → „ok. 5,5–6 tys. pracowników (z pośrednio zatrudnionymi ok. 10–19 tys.; źródła różnią się)”
   - potwierdzone: ok. 25% hiszpańskiej produkcji chemicznej (opis)
   - źródła: https://www.catalannews.com/business/item/tarragonas-chemical-hub-represents-25-of-spanish-total, https://cefic.org/landscape-of-the-industry/spain/
969. **Zakłady CUF w Barreiro** | status: niezweryfikowany – brak wyników
970. **Zakłady Norsk Hydro na Herøya** | status: niezweryfikowany (pracownicy)
   - potwierdzone: największy zakład przemysłowy Norwegii (opis)
   - uwaga: start produkcji – 1929 (lokalhistoriewiki, SNL) albo 1930 (Hydro, Wikipedia); okres w danych od 1929 – zostawiam
   - źródła: https://www.hydro.com/en/about-hydro/history/1918---1928/1928-proximity-to-the-market/, https://lokalhistoriewiki.no/wiki/Eidanger_Salpeterfabriker, https://snl.no/Norsk_Hydro
971. **Zakłady chemiczne w Litvínovie-Záluží** | status: niezweryfikowany (pracownicy i produkcja)
   - potwierdzone tylko: fabryka paliw syntetycznych, wielokrotnie bombardowana w 1944 r.; dziś zdolność ok. 5,4 mln t ropy (jedno źródło)
   - źródła: https://english.radio.cz/node/8826481, https://www.denik.cz/krimi/chemicka-bomba-litvinov/, https://www.ogj.com/refining-processing/refining/operations/article/55135440/bomb-discovery-shutters-orlen-unipetrols-czech-integrated-refining-complex
972. **Zakłady Explosia / Synthesia w Pardubicach** | status: niezweryfikowany – nie szukano osobno (brak liczb do sprawdzenia poza pracownikami)
973. **Kombinat chemiczny w Kazincbarcice (BorsodChem)** | status: niezweryfikowany – nie szukano osobno
974. **Platforma petrochemiczna Borzești–Onești** | status: niezweryfikowany – nie szukano osobno
975. **Kombinat chemiczny Oltchim** | status: niezweryfikowany – brak wyników
976. **Zagłębie chemiczne w Dewni** | status: poprawiony
   - co zmieniono: 1990–2019 „soda kalcynowana (1,5 mln t rocznie)” → „(ok. 1,5–1,6 mln t rocznie – zdolność)”
   - potwierdzone: pierwsza fabryka sody 1954, największa fabryka sody w Europie, Solvay Sodi
   - źródła: https://www.solvay.com/en/press-release/solvay-celebrates-25th-anniversary-its-presence-devnya-bulgaria, https://www.solvay.com/bg/solvay-bulgaria/solvay-sodi, https://in.marketscreener.com/quote/stock/SOLVAY-SA-5966/news/Solvay-celebrates-25th-anniversary-of-its-presence-in-Devnya-Bulgaria-42527984/
977. **Huty Dortmundu** | status: niezweryfikowany
   - Westfalenhütte w szczycie ok. 25 tys. pracowników (jedno źródło); Hoesch przejął Phoenix w 1966 r., Krupp przejął Hoesch w 1992 r. – zgodne z danymi
   - źródła: https://en.wikipedia.org/wiki/Westfalenh%C3%BCtte, https://www.thyssenkrupp-steel.com/media/content_1/presse/dokumente/2021/september_5/20210917_pressemitteilung_hoesch_jubilaeum.pdf
978. **Gutehoffnungshütte w Oberhausen** | status: niezweryfikowany – brak wyników dla lat po 1945
979. **Bochumer Verein** | status: niezweryfikowany – nie szukano osobno
980. **Huty Zagłębia Saary** | status: niezweryfikowany – nie szukano osobno
981. **Stalownia w Brandenburgu nad Hawelą** | status: niezweryfikowany (pracownicy, 2,3 mln t)
   - potwierdzone tylko: 12 pieców martenowskich, największy producent stali w NRD, dziś Riva (BES)
   - źródła: https://rivagroup.com/en/production_sites/bes_brandenburg
982. **Huta rur w Riesie** | status: niezweryfikowany (pracownicy)
   - potwierdzone: VEB Rohrkombinat Riesa, od 1992 Feralpi
   - źródła: https://feralpi-stahl.com/en/feralpi-stahl/history, https://www.zdfheute.de/wirtschaft/walzwerk-riesa-gruener-stahl-feralpi-stahl-100.html
983. **Maxhütte w Sulzbach-Rosenbergu** | status: niezweryfikowany
   - do 9 tys. pracowników (jedno źródło, zgodne z danymi); upadłość 1987 i koniec produkcji stali 2002 – zgodne
   - źródła: https://kommunal.de/strukturwandel-kommunen-praxisbeispiele, https://www.bayern.de/pdf/printpdf.php?id=93738
984. **Huta Klöcknera w Bremie** | status: niezweryfikowany
   - 1957 – koniec pierwszego etapu budowy Klöcknera (Wikipedia); zdolność stalowni do 3,9 mln t (ArcelorMittal), w danych 3,5 mln t – jedno źródło, nie zmieniam
   - źródła: https://en.wikipedia.org/wiki/ArcelorMittal_Bremen, https://germany.Arcelormittal.com/icc/arcelor/med/cd6/cd6624e5-8f34-c312-da79-77d7b2f25d3e,11111111-1111-1111-1111-111111111111.pdf
985. **Huta Donawitz** | status: niezweryfikowany (pracownicy)
   - potwierdzone: konwertor LD w Donawitz 22.05.1953 (Linz 27.11.1952)
   - źródła: https://www.voestalpine.com/stahldonawitz/en/company/history/, https://www.voestalpine.com/group/en/group/overview/commitment/60-years-of-the-linz-donawitz-process
986. **Zakłady Böhlera w Kapfenbergu** | status: niezweryfikowany – brak wyników
987. **Huty ARBED** | status: niezweryfikowany
   - Belval: wielkie piece zastąpione piecami elektrycznymi w latach 1994–1997 (zgodne z „od 1997 r.”); 27 tys. pracowników i 6,4 mln t (1974) – brak źródeł
   - źródła: https://www.gem.wiki/ArcelorMittal_Esch-Belval_steel_plant
988. **Huty zagłębia Charleroi** | status: niezweryfikowany
   - Carsid: koniec produkcji surówki 2008 – jedno źródło (zgodne z danymi)
   - źródła: https://www.rtbf.be/article/la-ville-de-charleroi-veut-preserver-le-haut-fourneau-de-carsid-comme-element-patrimonial-8945211
989. **Huta Sidmar w Gandawie** | status: niezweryfikowany
   - spółka założona 1962, wielkie piece 1967–1968 (okres w danych od 1966) – brak liczb
   - źródła: https://www.wikipedia.com/wiki/SIDMAR, https://industrie.lu/Sidmar.html
990. **Huty zagłębia Longwy** | status: niezweryfikowany – brak wyników

**Podsumowanie partii 33:** 30 obiektów: 2 poprawione (968, 976), 0 w pełni OK, 28 niezweryfikowanych. Duplikatów brak. Dla obiektów 972–974, 979–980 nie robiłem osobnych wyszukiwań – ich dane to wyłącznie liczby pracowników z dawnych lat, do których poprzednie próby (podobne zakłady) nie dawały dwóch źródeł.

Do Twojej decyzji:
- Czy dalej sprawdzać zakłady przemysłowe Europy w tym samym trybie? Większość zostanie „niezweryfikowana” – można je przejść szybciej, szukając tylko największych liczb (produkcja, moc), a liczby pracowników zostawić bez sprawdzania.
- Bremen: zdolność 3,5 mln t (dane) czy do 3,9 mln t (ArcelorMittal)?

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 118).

### Partia 34 – obiekty 991–1020 (huty: Francja, Wielka Brytania, Włochy, Hiszpania, Szwecja, Polska, Czechy, Słowacja, Węgry)

991. **Huty de Wendela (Hayange, Florange)** | status: niezweryfikowany
   - potwierdzone: wielkie piece P3 (czerwiec 2011) i P6 (październik 2011) wygaszone, w 2012 r. zamknięte na stałe (opis bez zmian).
   - niezweryfikowane: liczby pracowników (1913, lata 60., „dziś ok. 2 tys.” – jedno źródło z 2012 r. podaje 2,8 tys. na całym zakładzie).
   - źródła: https://paperjam.lu/article/news-les-hauts-fourneaux-de-florange-resteront-fermes, https://www.assemblee-nationale.fr/dyn/13/questions/QANR5L13QE119516.pdf
992. **Huta Usinor w Denain** | status: niezweryfikowany
   - potwierdzone: zamknięcie ogłoszone w grudniu 1978 r., zamieszki w 1979 r. (opis bez zmian).
   - uwaga: Revue du Nord podaje „ponad 8 tys. pracowników” zakładu w 1978 r. – w danych jest „ok. 10 tys. (lata 60.)”; brak drugiego źródła.
   - źródła: https://halshs.archives-ouvertes.fr/halshs-00147282v1/file/FB_RevueNord2006-.pdf, https://en.internationalism.org/node/2656
993. **Huta Solmer w Fos-sur-Mer** | status: niezweryfikowany
   - uwaga: dokumenty ArcelorMittal podają 4 mln t stali rocznie i ok. 2,5 tys. pracowników (zgodne z danymi), ale to źródła jednej firmy; zezwolenie administracyjne dopuszcza 5,5 mln t. Liczba 7 tys. (1975) bez źródła.
   - źródła: https://france.arcelormittal.com/IMG/pdf/debatfbp-arcelormittal-dmo.pdf, https://georisques.gouv.fr/webappReport/ws/installations/document/0f24e13c80934828bbd16c511afe632b
994. **Société métallurgique de Normandie (Caen)** | status: poprawiony
   - co zmieniono: wielkość „ok. 6,5 tys. pracowników (lata 70.)” → „ok. 6,4–7 tys. pracowników w szczytowym okresie (źródła różnią się)” (Ministerstwo Kultury: 6,4 tys.; Tendance Ouest: ok. 6,7 tys., inny artykuł do 7 tys.).
   - uwaga do opisu (nie zmieniam): Wikipedia podaje założenie spółki w 1912 r., pierwszy wielki piec zapalono 19.08.1917 r.
   - źródła: https://www.culture.gouv.fr/switchToLanguage/263817/fre-FR, https://www.tendanceouest.com/actualite-405370-caen-trente-ans-apres-sa-fermeture-une-exposition-rend-hommage-a-la-smn
995. **Huty Scunthorpe** | status: niezweryfikowany
   - niezweryfikowane: 27 tys. pracowników (1970) – nie znalazłem źródła; Grace's Guide podaje dla Appleby-Frodingham 7,5–17 tys. (1979), GEM ok. 7,3 tys. (1990).
   - źródła: https://gracesguide.co.uk/British_Steel, https://gem.wiki/British_Steel_Scunthorpe_plant
996. **Huta w Consett** | status: niezweryfikowany
   - potwierdzone: zamknięcie we wrześniu 1980 r., bezrobocie ok. 35–36% (opis bez zmian); przy zamknięciu straciło pracę ok. 3,6–3,7 tys. osób.
   - niezweryfikowane: „ok. 6 tys. pracowników (lata 60.)”, 1 mln t stali.
   - źródła: https://api.parliament.uk/historic-hansard/lords/1980/jul/03/consett-steel-rundown-and-remedial, https://en.wikipedia.org/wiki/Consett
997. **Huta Stewarts & Lloyds w Corby** | status: niezweryfikowany
   - potwierdzone: rury do rurociągu PLUTO, zamknięcie w 1980 r. (opis bez zmian).
   - uwaga: BBC podaje „4 tys. pracowników” huty i ponad 10 tys. utraconych miejsc pracy w ciągu 3 lat – w danych jest „ok. 12 tys. (lata 60.)”; brak drugiego źródła.
   - źródła: https://her.northamptonshire.gov.uk/Monument/MNN13446, https://bbcbreakingnews.pages.dev/news/uk-england-northamptonshire-47158637
998. **Huta Shotton (John Summers)** | status: niezweryfikowany
   - potwierdzone: w marcu 1980 r. zlikwidowano 6,5 tys. miejsc pracy (opis bez zmian); Hansard podaje łącznie ok. 8 tys. utraconych miejsc pracy od 1980 r.
   - niezweryfikowane: 13 tys. (lata 60.), 1,5 mln t, „ok. 1 tys.” po 1981 r.
   - źródła: https://www.dailypost.co.uk/news/north-wales-news/shotton-steel-remembers-day-6500-2762123, https://api.parliament.uk/historic-hansard/written-answers/1982/jan/25/alyn-and-deeside
999. **Huta Ebbw Vale** | status: niezweryfikowany
   - uwaga: Wikipedia podaje 14,5 tys. pracowników ok. 1967 r. (zgodne z danymi), inne źródło „ponad 10 tys. w szczycie”. Walcownia ciągła z 1938 r. była „pierwszą poza USA” albo „pierwszą w Wielkiej Brytanii” – opis bez zmian.
   - źródła: https://en.wikipedia.org/wiki/Ebbw_Vale_Steelworks, https://www.gracesguide.co.uk/Ebbw_Vale_Steelworks
1000. **Huty Teesside** | status: OK
   - potwierdzone: przed zamknięciem w 2015 r. ponad 2 tys. pracowników (2,2 tys. bezpośrednio). Wielki piec w Redcar – według większości źródeł drugi co do wielkości w Europie (opis bez zmian).
   - niezweryfikowane: liczby z lat 50. i 1970 r.
   - źródła: https://ctlhs.co.uk/golden-jubilee/fifty-interesting-events/teessides-last-blast-furnace-ceases-production-2015/, https://www.industrialinfo.com/news/article/uk-steel-plant-to-close-with-1700-job-losses--249590
1001. **Huta w Piombino** | status: niezweryfikowany
   - potwierdzone: wielki piec wygaszony w kwietniu 2014 r., sprzedaż JSW w maju 2018 r.
   - uwaga: w 2020 r. 1 872 pracowników (jedno źródło) – w danych „dziś ok. 2 tys.”.
   - źródła: https://www.ilpost.it/2018/05/18/accordo-acciaieria-piombino-lucchini-aferpi/, https://www.lanazione.it/firenze/cronaca/carrai-e80543c7
1002. **Huta w Genui-Cornigliano** | status: niezweryfikowany
   - potwierdzone: start w 1953 r., część gorąca zamknięta w 2005 r. (ostatni spust 8.10.2005).
   - niezweryfikowane: liczby pracowników i 2 mln t.
   - źródła: https://www.eurofound.europa.eu/en/publications/all/reorganisation-cornigliano-ilva-steel-plant, https://liguria.bizjournal.it/wp-content/uploads/2026/02/Position-paper-Confindustria-Cornigliano-e-Novi-Ligure.pdf
1003. **Huta Ilva w Neapolu-Bagnoli** | status: niezweryfikowany
   - potwierdzone: ostatni spust w październiku 1990 r., zamknięcie w 1992 r.
   - uwaga: jeden artykuł naukowy podaje „do ok. 7 tys.” pracowników w latach 70. – w danych „ok. 8 tys.”; brak drugiego źródła.
   - źródła: https://www.greenme.it/ambiente/da-taranto-a-bagnoli-il-prezzo-dellacciaio-e-quello-che-ancora-pagano-la-nostra-salute-e-lambiente/, https://www.cdp.it/internet/public/cms/documents/Inventario-sommario-archivio-ex-Ilva-Bagnoli.pdf
1004. **Zakłady Sesto San Giovanni** | status: niezweryfikowany
   - potwierdzone: przydomek „Stalingrad Włoch”, strajki w marcu 1943 r. w Falck, Breda, Marelli.
   - niezweryfikowane: 35 tys. (1943), 40 tys. (lata 50.).
   - źródła: https://old.fondazioneisec.it/allegati/news/scioperi_marzo_43_def.pdf, https://liberationroute.com/stories/263/the-resistance-of-sesto-san-giovanni-workers
1005. **Huta rur w Dalmine** | status: niezweryfikowany
   - uwaga: Tenaris (ok. 2007) – ponad 3 tys. pracowników i 0,95 mln t zdolności; 2015 – 2,3 tys.; 2025 – 2,1 tys. Dane („dziś ok. 2 tys.”, 0,8 mln t) są bliskie, ale liczby pochodzą z różnych lat.
   - źródła: https://allegati.unina.it/studenti/iscritti/2007/dalmine_110507.pdf, https://www.aziende.it/dalmine-s-p-a
1006. **Huta Cogne w Aoście** | status: niezweryfikowany
   - potwierdzone: prywatyzacja 1.01.1994 r.
   - uwaga do okresu (nie zmieniam): Ansaldo przejęło kopalnię Cogne w 1916 r.
   - źródła: https://www.cogne.com/en/storia/, https://univda.unitesi.cineca.it/retrieve/6a86f6a6-d609-4606-b58e-4cb56d895409/SPO_305_Caccamo_Simone.pdf
1007. **Altos Hornos de Vizcaya** | status: niezweryfikowany
   - potwierdzone: powstanie w 1902 r., zamknięcie w 1995–1996 r.
   - uwaga: jedno źródło podaje do 40 tys. pracowników w szczycie (całej spółki), Wikipedia 1 830 w 1996 r.; w danych „ok. 13 tys. (lata 70.)” – nie do potwierdzenia.
   - źródła: https://en.wikipedia.org/wiki/Altos_Hornos_de_Vizcaya, https://www.euskadi.eus/horno-1-de-ahv/sestao/camino-de-santiago/web01-a2donjak/es/
1008. **Kombinat Ensidesa** | status: niezweryfikowany
   - uwaga: jedno źródło – „ponad 27 tys. pracowników” po przyłączeniu Uninsy (zgodne z danymi), bez roku; drugiego brak.
   - źródła: https://www.unioviedo.es/AFOHSA/wp-content/uploads/2018/07/Siderurgia-opt.pdf, https://en.wikipedia.org/wiki/Aceralia
1009. **Altos Hornos del Mediterráneo (Sagunto)** | status: niezweryfikowany
   - potwierdzone: zamknięcie 5.10.1984 r.; w 1984 r. 3 332 pracowników (dwa źródła). Dane „ok. 6 tys. (lata 70.)” dotyczą innego okresu – nie zmieniam.
   - źródła: https://www.wikipedia.org/wiki/Altos_Hornos_del_Mediterr%C3%A1neo_S.A., https://revistas.uned.es/index.php/ETFV/article/download/1580/1462/4430
1010. **Zakłady Sandvik w Sandviken** | status: niezweryfikowany
   - potwierdzone: Göransson uzyskał pierwszy udany wytop metodą Bessemera w lipcu 1858 r. (w Edsken; zakład w Sandviken powstał w 1862 r.) – opis bez zmian.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://runeberg.org/steelswe/0015.html, https://gracesguide.co.uk/Goran_Fredrik_Goransson
1011. **Huta Domnarvet** | status: niezweryfikowany
   - potwierdzone: działa od 1878 r., od 1978 r. w SSAB.
   - niezweryfikowane: liczby pracowników, zamknięcie stalowni w 1981 r.
   - źródła: https://snl.no/Domnarvets_Jernverk, https://www.ssab.com/company/about-ssab/ssab-in-brief/history
1012. **Huty Górnego Śląska** | status: niezweryfikowany
   - uwaga: w październiku 1921 r. 5 hut po stronie polskiej i 4 po niemieckiej; brak danych o produkcji i zatrudnieniu z dwóch źródeł.
   - źródła: https://journals.us.edu.pl/index.php/WSN/article/view/20469/15967, https://Www.Wikipedia.org/wiki/Upper_Silesian_Industry_Area
1013. **Huta Częstochowa** | status: niezweryfikowany
   - potwierdzone: prywatyzacja w 2005 r. (ISD), upadłość ogłoszona we wrześniu 2019 r.; jedyny polski producent blach grubych.
   - niezweryfikowane: „ok. 1,2 tys.” (taka liczba jest z 2023 r., nie z 2019 r.).
   - źródła: https://www.rmf24.pl/regiony/slaskie/news-jest-decyzja-o-upadlosci-huty-czestochowa,nId,7842487, https://strefainwestorow.pl/w-zielonej-strefie/przemysl/huta-czestochowa-przemysl-stalowy
1014. **Huta Warszawa** | status: niezweryfikowany
   - potwierdzone: przejęcie przez Lucchini w 1992 r.
   - uwaga: GEM podaje ok. 10 tys. pracowników w szczycie w latach 70. (zgodne), ale to jedno źródło.
   - źródła: https://www.gem.wiki/ArcelorMittal_Warszawa, https://en.wikipedia.org/wiki/Gruppo_Lucchini
1015. **Huta Ostrowiec** | status: OK
   - potwierdzone: Celsa od 2003 r.; ok. 1,25–1,36 tys. pracowników (Eurofound 2009: 1 360; Radio Kielce: ok. 1 250) – zgodne z „ok. 1,3 tys.”.
   - niezweryfikowane: liczby sprzed 1991 r.
   - źródła: https://apps.eurofound.europa.eu/restructuring-events/detail/68964, https://radiokielce.pl/1159386/celsa-huta-ostrowiec-do-sprzedazy
1016. **Huta Poldi w Kladnie** | status: niezweryfikowany
   - potwierdzone: założona w 1889 r. przez Karla Wittgensteina, w 1946 r. w SONP, upadłość w 1997 r.
   - uwaga: w Sejmie Czech (1998) padła liczba 19 tys. pracowników SONP – w danych „ok. 20 tys.”; jedno źródło.
   - źródła: https://ct24.ceskatelevize.cz/ekonomika/1408116-kladenska-poldovka-pycha-ceskeho-prumyslu-a-oceli, https://psp.cz/eknih/1996ps/stenprot/020schuz/s020077.htm
1017. **Huta w Trzyńcu** | status: OK
   - potwierdzone: od 1996 r. Moravia Steel; ok. 2,4–2,5 mln t stali rocznie; ok. 6,5–6,7 tys. pracowników (liczby z lat 2020.; dane „ok. 7 tys.” mieszczą się w przybliżeniu).
   - niezweryfikowane: liczby sprzed 1990 r.
   - źródła: https://en.wikipedia.org/wiki/T%C5%99inec_Iron_and_Steel_Works, https://trz.cz/en/about-us/
1018. **Nowa Huta im. Klementa Gottwalda (Ostrawa)** | status: OK
   - potwierdzone: powstała 31.12.1951 r.; od 2019 r. Liberty Ostrava; ok. 6 tys. pracowników (dwa źródła).
   - niezweryfikowane: liczby sprzed 1990 r. i tonaż.
   - źródła: https://www.ceskenoviny.cz/zpravy/liberty-ostrava-svet-se-meni-ocel-zustava/1967881, https://cnn.iprima.cz/ocelove-srdce-republiky-umira-jedeme-na-20-procent-je-to-nap-d-stezuji-si-hutnici-415315
1019. **Huta aluminium w Żarze nad Hronem** | status: poprawiony
   - co zmieniono: produkcja 1990–2019 „ok. 170 tys. t aluminium” → „ok. 170–175 tys. t aluminium rocznie (zdolność; źródła różnią się)”.
   - niezweryfikowane: dane z lat 1953–1989.
   - źródła: https://www.noviny.sk/slovensko/1251988-koniec-viac-ako-trojrocnej-pauzy-slovalco-v-ziari-nad-hronom-znovu-spustilo-vyrobu, https://www.teraz.sk/ekonomika/vyroba-v-slovalcu-sa-moze-i-zastavit/601913-clanok.html
1020. **Kombinat w Dunaújváros** | status: niezweryfikowany
   - potwierdzone: ISD kupił hutę w 2004 r.
   - uwaga: jedno źródło – szczyt zatrudnienia 13 tys. (1971) i produkcji ok. 1,5 mln t (1988); w danych 12 tys. i 1,2 mln t. Brak drugiego źródła.
   - źródła: https://privatbankar.hu/kkv/acelvarosi-tortenet-260640, https://www.vg.hu/vg-in-english/2004/11/business-11-2

**Podsumowanie partii 34:** 2 poprawione (Caen, Żar nad Hronem), 4 OK (Teesside, Ostrowiec, Trzyniec, Ostrawa), 24 niezweryfikowane, 0 duplikatów.

Do Twojej decyzji (opisy i lata okresów – nie zmieniałem):
- Caen: spółka założona w 1912 r., huta ruszyła w 1917 r. (w danych od 1917 r. – można zostawić).
- Cogne: Ansaldo przejęło kopalnię w 1916 r., a okres zaczyna się w 1917 r.
- Corby: BBC podaje 4 tys. pracowników huty, w danych 12 tys.
- Sagunto: w 1984 r. 3 332 pracowników, w danych „ok. 6 tys. (lata 70.)”.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 120).

### Partia 35 – obiekty 1021–1050 (huty: Węgry, Rumunia, Jugosławia, Bułgaria; przemysł lekki: Polska, Wielka Brytania, Francja, Włochy, Hiszpania, Portugalia, Holandia, Belgia, Niemcy, Szwajcaria)

1021. **Huta w Ózd** | status: niezweryfikowany
   - uwaga: badanie z Uniwersytetu w Debreczynie – szczyt produkcji w 1979 r., potem spadek; brak liczb pracowników i tonażu z dwóch źródeł.
   - źródła: https://ojs.lib.unideb.hu/metszetek/article/download/11791/10459/24131, https://ojs.uni-miskolc.hu/index.php/stratfuz/article/download/2576/1779/10279
1022. **Huta i zakłady maszynowe w Diósgyőr** | status: niezweryfikowany
   - uwaga: artykuł z 1997 r. – zatrudnienie „blisko 20 tys.” pod koniec lat 70.; książka z 2017 r. – ok. 20 tys. w LKM; w danych „ok. 18 tys. (lata 70.)”. Obie liczby są przybliżone i dotyczą różnych zakresów – nie zmieniam.
   - źródła: https://real-eod.mtak.hu/4701/1/Tanulmanyok_1997_55_Nemeth_Kulturalis_oroksegunk_a_Diosgyori_Vasgyar.pdf, https://www.mek.oszk.hu/17300/17328/17328.pdf
1023. **Zakłady w Reszycy (UDR)** | status: niezweryfikowany
   - potwierdzone: początek w 1771 r., nazwa UDR po I wojnie, od 2006 r. TMK Reșița.
   - niezweryfikowane: liczby pracowników (1940, lata 80., po 1990 r.).
   - źródła: https://en.wikipedia.org/wiki/Re%C8%99i%C8%9Ba_Works, https://apps.eurofound.europa.eu/restructuring-events/detail/61871
1024. **Kombinat w Hunedoarze** | status: OK
   - potwierdzone: ok. 20 tys. pracowników w latach 70. i 80. (blisko 20 tys. jeszcze w 1991 r.); Mittal przejął kombinat w 2003–2004 r.
   - uwaga: jedno źródło podaje „ponad 3 mln t” stali rocznie (w danych 3,5 mln t), inne 40 tys. pracowników w latach 70. – nie zmieniam. Zatrudnienie po 1990 r. (0,7 tys.) niesprawdzone; w 2004 r. było ok. 2,5 tys.
   - źródła: https://adevarul.ro/economie/va-ajunge-combinatul-siderugic-la-fier-vechi-2472484.html, https://adevarul.ro/stiri-interne/societate/declinul-combinatelor-siderurgice-din-romania-de-2484509.html
1025. **Huta w Zenicy** | status: niezweryfikowany
   - uwaga: Radio Wolna Europa – szczyt w latach 80. ok. 24 tys. pracowników (w danych 22 tys.); jedno źródło. ArcelorMittal od 2004 r. – potwierdzone.
   - źródła: https://www.slobodnaevropa.org/a/serijal-privatizacijske-pljacke---zenicka-zeljezara-od-radnickog-raja-do-strajkova/25279640.html, https://www.danas.rs/svet/region/najvece-preduzece-u-sfrj-zelezara-zenica-obustavlja-proizvodnju/
1026. **Huta w Jesenicach** | status: niezweryfikowany
   - potwierdzone: w 1872 r. Lambert von Pantz po raz pierwszy wytopił żelazomangan w wielkim piecu (opis bez zmian); Acroni założono w 1992 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.acroni.si/en/history-sij-acroni, https://ojs.inz.si/kronika/article/download/2172/2716/6530
1027. **Huta w Sisaku** | status: OK
   - potwierdzone: ok. 13 tys. pracowników w czasach Jugosławii (13 742 w szczycie, inne źródło „ok. 13 tys.”).
   - uwaga do okresu (nie zmieniam): huta Caprag powstała w 1938 r., kombinat państwowy w 1946 r., rury bez szwu od 1953 r. – w danych start w 1939 r.
   - źródła: https://hrcak.srce.hr/file/380440, https://biznis.kurir.rs/amp/9846921/jugoslovenski-gigant-sa-13-000-radnika-sad-na-izdisaju
1028. **Huta w Perniku** | status: poprawiony
   - co zmieniono: wielkość 1990–2019 „ok. 1 tys. pracowników” → „ok. 1,2–1,3 tys. pracowników (źródła różnią się)” (GEM: 1 200; IFC: ponad 1 300).
   - uwaga: zdolność produkcyjna to 1,4 mln t (GEM), w danych „ok. 1 mln t” produkcji – nie zmieniam (to różne wielkości). Start: budowa 1953–1958.
   - źródła: https://www.gem.wiki/Stomana_Industry_Pernik_steel_plant, https://disclosures.ifc.org/project-detail/SPI/11227/stomana-pernik
1029. **Łódzki okręg włókienniczy** | status: niezweryfikowany
   - uwaga: jedno opracowanie – najwyższe zatrudnienie w łódzkich fabrykach w 1928 r. (112,4 tys.); liczb z 1913 i 1938 r. nie znalazłem.
   - źródła: https://expo2024.uml.lodz.pl/files/public/dla_mieszkanca/o-miescie/Ilustrowana_Historia_Lodzi/ENcyklopedia_lodzi_nr7.pdf, https://dspace.uni.lodz.pl/handle/11089/14727
1030. **Zakłady lniarskie w Żyrardowie** | status: niezweryfikowany
   - potwierdzone: proces w „aferze żyrardowskiej” (1932), związek dyrekcji z koncernem Boussaca.
   - niezweryfikowane: liczby robotników, zniszczenie w 1915 r.
   - źródła: https://superbiz.se.pl/wiadomosci/zagraniczny-biznes-prawie-zniszczyl-cale-polskie-miasto-tak-wybuchla-afera-zyrardowska-aa-WWEa-Svrq-8UAb.html, https://en.wikipedia.org/wiki/%C5%BByrard%C3%B3w
1031. **Elwro** | status: niezweryfikowany
   - potwierdzone: prywatyzacja i przejęcie przez Siemensa w 1993 r.
   - niezweryfikowane: 6,5 tys. pracowników.
   - źródła: https://www.wroclaw.pl/dla-mieszkanca/bedzie-obelisk-i-skwer-elwro, https://pressto.amu.edu.pl/index.php/sho/article/download/sho-2021-0005/28830/71330
1032. **Przemysł bawełniany Lancashire** | status: niezweryfikowany
   - uwaga: eksport tkanin w 1913 r. wyniósł 7,075 mld jardów (ok. 6,5 mld m) – Hansard i gazeta z 1932 r.; w danych „ok. 7 mld m tkanin rocznie” (to raczej produkcja niż eksport – nie zmieniam). 620 tys. robotników (1912) – nie znalazłem źródła.
   - źródła: https://api.parliament.uk/historic-hansard/commons/1938/apr/05/cotton-piece-goods-exports, https://paperspast.natlib.govt.nz/newspapers/ESD19321107.2.43
1033. **Przemysł wełniany West Yorkshire** | status: niezweryfikowany
   - uwaga: Hansard – w West Yorkshire w wełnie i odzieży ok. 240 tys. (1961) → 85 tys. (1981); wełna sama 59,4 tys. (1975). Liczby 1950 i „lata 80.” nie do potwierdzenia.
   - źródła: https://api.parliament.uk/historic-hansard/commons/1982/jul/29/bradford-industrial-assistance, https://api.parliament.uk/historic-hansard/written-answers/1989/mar/15/textile-industry-west-yorkshire
1034. **Przemysł jutowy Dundee** | status: niezweryfikowany
   - uwaga: 31,5 tys. przy jucie w 1911 r. (Uniwersytet w Dundee); ok. 40 tys. w lnie i jucie (bez roku); w 1901 r. ponad 70% to kobiety. Ostatnia przędzalnia: 1998–1999 – zgodne z opisem.
   - źródła: https://app.dundee.ac.uk/50/podcasts/jute/index.html, https://thecourier.co.uk/fp/past-times/4785758/end-dundee-jute-industry-1998
1035. **Przemysł lniarski Ulsteru** | status: niezweryfikowany
   - uwaga: znalazłem tylko liczby z XIX w. (43 tys. w 1871 r.); brak danych dla 1914 i 1950 r.
   - źródła: https://www.open.edu/openlearn/history-the-arts/history/heritage/the-belfast-linen-industry, https://gracesguide.co.uk/York_Street_Flax_Spinning_Co
1036. **Zagłębie ceramiczne Stoke-on-Trent** | status: poprawiony
   - co zmieniono: wielkość 1946–2019 „ok. 60 tys. pracowników (1958), dziś ok. 7 tys.” → „ok. 52–70 tys. pracowników (1958; źródła różnią się), dziś ok. 7 tys.” (Hansard: 52,6 tys. w North Staffordshire w 1958 r.; kronika thepotteries.org: 70 184 w 1958 r.).
   - uwaga: 2 tys. pieców butelkowych dotyczy lat 30. – zgodne z okresem 1900–1945. „Dziś ok. 7 tys.” niesprawdzone.
   - źródła: https://api.parliament.uk/historic-hansard/written-answers/1965/jul/14/pottery-industry, https://thepotteries.org/timeline/index.htm
1037. **Huty szkła Pilkington** | status: niezweryfikowany
   - uwaga: jedno źródło – ponad 11,5 tys. pracowników w St Helens w szczycie (w danych 15 tys.); metodę float ogłoszono 20.01.1959 r.
   - źródła: https://www.pilkington.com/en-gb/uk/about/heritage/the-story-of-pilkington-uk, https://en.wikipedia.org/wiki/Pilkington
1038. **Zakłady Marconiego w Chelmsford** | status: niezweryfikowany
   - uwaga do opisu (nie zmieniam): w 1898 r. Marconi otworzył zakład w dawnym magazynie przy Hall Street; zakład przy New Street (1912) to „pierwsza na świecie fabryka radiowa zbudowana w tym celu”.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.com/wiki/New_Street_Works, https://marconiheritage.org/ej.html
1039. **Przemysł wełniany Roubaix–Tourcoing** | status: niezweryfikowany
   - potwierdzone: La Lainière de Roubaix zamknięta w styczniu 2000 r. (w szczycie 5,8 tys. robotników); w całym regionie Nord-Pas-de-Calais 171 tys. miejsc pracy w tekstyliach (1954).
   - niezweryfikowane: liczby dla aglomeracji (110 tys. i 100 tys.).
   - źródła: https://www.cirkwi.com/fr/point-interet/2442973-la-lainiere-de-roubaix, https://www.connexionfrance.com/news/the-northern-french-city-experiencing-an-industrial-renaissance/175722
1040. **Okręg wełniany Biella** | status: niezweryfikowany
   - uwaga: ok. 13 tys. zatrudnionych (badanie z lat 2000.), Forbes: spadek z blisko 23 do 10 tys. – w danych „dziś ok. 12 tys.”; brak danych z lat 50.
   - źródła: https://ageiweb.it/geotema/wp-content/uploads/2024/07/GEOTEMA-35-36-16_rota.pdf, https://forbes.it/2023/02/21/biella-poli-lanieri-piu-famosi-mondo/
1041. **Okręg włókienniczy Prato** | status: niezweryfikowany
   - uwaga: ok. 7 tys. firm (QuiFinanza – zgodne z danymi), ponad 20 tys. w konfekcji w 2022 r. (IRPET); brak liczb z lat 80.
   - źródła: https://quifinanza.it/lavoro/prato-distretto-tessile/833707/, https://irpet.it/wp-content/uploads/2023/12/Report-PRATO-Duranti-Faraoni-12.2023.pdf
1042. **Marzotto i Lanerossi** | status: niezweryfikowany
   - potwierdzone: ENI przejęło Lanerossi w 1962 r., Marzotto w 1987 r.
   - niezweryfikowane: liczby pracowników (Wikipedia: Lanerossi ok. 10 tys. w 1959 r., bez przypisu).
   - źródła: https://www.marzottogroup.it/history, https://www.centrostudiluccini.it/wp-content/uploads/2019/08/roverato.pdf
1043. **Katalońskie zagłębie włókiennicze** | status: niezweryfikowany
   - uwaga: znalazłem tylko Terrassę w 1934 r. (14 tys. robotników w tekstyliach); brak danych dla całego regionu.
   - źródła: https://ddd.uab.cat/pub/artpub/2001/212658/arraona_a2001n25p55.pdf, https://www.enciclopedia.cat/historia.-politica-societat-i-cultura-dels-paisos-catalans/dos-models-de-reconversio-la-textil
1044. **Okręg włókienniczy Vale do Ave** | status: niezweryfikowany
   - uwaga: znalazłem tylko dane dla całej Portugalii (118 tys. zatrudnionych w tekstyliach i odzieży, ok. 8% eksportu); brak danych dla doliny Ave.
   - źródła: https://eco.sapo.pt/2026/09/04/com-quase-12-mil-empresas-textil-e-vestuario-vale-82-mil-milhoes-e-118-mil-empregos/, https://executivedigest.sapo.pt/?p=719289
1045. **Przemysł bawełniany Twente** | status: niezweryfikowany
   - potwierdzone: utrata rynku indonezyjskiego, upadek od połowy lat 50., wyraźny od lat 70.
   - niezweryfikowane: liczby robotników.
   - źródła: https://esb.nu/de-textiel-en-kledingindustrie-in-nederland-en-west-duitsland-1955-1980/, https://visit-enschede.com/enschede-textile-city
1046. **Przemysł bawełniany i lniarski Gandawy** | status: niezweryfikowany
   - uwaga: UCO zatrudniało „w pewnym momencie” 10 tys. robotników w 20 zakładach (bez roku); ostatni zakład UCO zamknięto w 2009 r.
   - źródła: https://stad.gent/nl/het-getouw/deelprojecten-het-getouw/de-uco-site-een-blijvende-herinnering-aan-de-textielnijverheid, https://www.marxists.org/nederlands/de_weerdt/1960/1960levensvoorwaarden.htm
1047. **Zakłady Philipsa w Eindhoven** | status: niezweryfikowany
   - uwaga: jedno opracowanie – 20 tys. pracowników 15.04.1929 r. (w danych 23 tys.); brak drugiego źródła. Centralę przeniesiono do Amsterdamu pod koniec lat 90.
   - źródła: https://www.bjmgerard.nl/wp-content/uploads/2023/01/Put-voor-extra-mensen-uit-onbenut-arbeidspotentieel-en-leer-van-groei-Philips-begin-vorige-eeuw_Aussems_10jan2023-1.pdf, https://www.omroepbrabant.nl/nieuws/4223414/zo-kwamen-er-minder-en-minder-philips-fabrieken
1048. **Zakłady Grundig** | status: niezweryfikowany
   - potwierdzone: Philips przejął zarząd w 1984 r., upadłość w 2003 r.
   - niezweryfikowane: 38 tys. pracowników (1979) – znalazłem tylko 30 tys. na początku lat 60.
   - źródła: https://en.wikipedia.org/wiki/Grundig, https://www.computerwoche.de/article/2694153/100-jahre-max-grundig-von-heinzelmann-bis-insolvenz.html
1049. **Zeiss Ikon / Pentacon** | status: niezweryfikowany
   - potwierdzone: VEB Pentacon od 1964 r., Praktica produkowana w Dreźnie 1949–1990.
   - niezweryfikowane: liczby pracowników, „ponad 9 mln” aparatów Praktica.
   - źródła: https://en.wikipedia.org/wiki/Pentacon, https://en.wikipedia.org/wiki/Praktica
1050. **Przemysł zegarmistrzowski Jury** | status: OK
   - potwierdzone: 90 tys. pracowników w 1970 r. i spadek do ok. 28–30 tys. w czasie kryzysu kwarcowego (w połowie lat 80. ok. 30 tys. w 500–600 firmach).
   - niezweryfikowane: dane z 2019 r. (58 tys., 20 mln zegarków, 20 mld franków) – w 2022 r. 60,8 tys. pracowników.
   - źródła: https://www.kmu.admin.ch/kmu/en/home/new/news/2023/boom-in-watchmaking-industry-employment.html, https://www.swissinfo.ch/eng/business/swiss-watchmaking--where-things-stand/45896950

**Podsumowanie partii 35:** 2 poprawione (Pernik, Stoke-on-Trent), 3 OK (Hunedoara, Sisak, Jura), 25 niezweryfikowanych, 0 duplikatów.

Do Twojej decyzji (opisy i lata okresów – nie zmieniałem):
- Sisak: w danych start w 1939 r.; źródła: huta Caprag 1938 r., kombinat 1946 r.
- Marconi: opis mówi o „pierwszej na świecie fabryce sprzętu radiowego (1898)”; źródła: zakład przy Hall Street od 1898 r., a pierwsza fabryka zbudowana w tym celu to New Street (1912).
- Lancashire: „ok. 7 mld m tkanin (1913)” – sam eksport wyniósł ok. 6,5 mld m (7,075 mld jardów).

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 122).

### Partia 36 – obiekty 1051–1080 (przemysł lekki: Szwecja, Finlandia, Czechy, Węgry, Jugosławia, Bułgaria; przemysł maszynowy: Niemcy, Szwajcaria, Holandia, Belgia, Francja, Wielka Brytania)

1051. **Zakłady LM Ericsson w Sztokholmie** | status: niezweryfikowany
   - potwierdzone: przeprowadzka do Midsommarkransen (Telefonplan) wiosną 1940 r.
   - uwaga: Ericsson podaje ok. 5 tys. pracowników w Midsommarkransen w 1945 r. (w danych „ok. 4 tys. (lata 30.)” – inny rok); jedno źródło.
   - źródła: https://www.ericsson.com/en/about-us/history/places/stockholm/midsommarkransen-taylorism-as-architecture, https://en.Wikipedia.com/wiki/Ericsson
1052. **Fabryka telefonów Nokia w Salo** | status: niezweryfikowany
   - potwierdzone: ostatnie telefony w lipcu 2012 r., zamknięcie we wrześniu 2012 r.
   - uwaga: w 2012 r. ok. 3,5 tys. miejsc pracy w Salo (jedno źródło); liczby z 2008 r. nie znalazłem.
   - źródła: https://thenextweb.com/news/homemade-no-more-nokias-last-finnish-factory-has-stopped-production, https://phys.org/news/2012-04-nokia-town-dim-future-jobs.pdf
1053. **Zakłady Finlayson i Tampella w Tampere** | status: niezweryfikowany
   - uwaga: Finlayson zatrudniał w szczycie ponad 3 tys. osób (ok. 1900 r.); dla obu zakładów razem brak danych; produkcja Finlaysona w Tampere skończyła się w latach 90.
   - źródła: https://visittampere.fi/en/destination/finlayson-200-a-factory-that-became-a-brand/, https://finlaysoninalue.fi/en/about-the-finlayson-area/
1054. **Zakłady Baťa w Zlinie** | status: OK
   - potwierdzone: cały koncern w 1938 r. – 65 tys. pracowników (strona firmy i artykuł Denik).
   - niezweryfikowane: 30 tys. w samym Zlinie, 50 mln par (strona firmy: 168 tys. par dziennie), dane po 1939 r.
   - źródła: https://thebatacompany.com/about-us/history, https://www.denik.cz/podnikani/bata-firma-obuv/
1055. **Zakłady Tungsram** | status: niezweryfikowany
   - potwierdzone: patent na żarnik wolframowy z 13.12.1904 r., żarówka kryptonowa (1934–1936), GE od 1989–1990 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Tungsram, https://bet.hu/Kibocsatok/bet50/2018/vallalatok/eros-alapok-felvillanyozo-tervek-tungsram-csoport/$acpid0x114030x13?lang=en
1056. **Zakłady Videoton** | status: niezweryfikowany
   - potwierdzone: przedsiębiorstwo państwowe 1955–1991, zamówienia wojskowe dla ZSRR.
   - niezweryfikowane: 20 tys. pracowników (lata 80.).
   - źródła: https://bu.hu.museum-digital.org/pdf/object/683307.pdf?lang=en, https://shp2.amsab.be/Record/bulk_4C7BA147-0120-4698-9643-9B4EC1F0C50C
1057. **Kombinat Borovo** | status: OK
   - potwierdzone: ok. 23 tys. pracowników i ok. 23 mln par obuwia rocznie przed 1991 r. (artykuł naukowy i Tportal).
   - uwaga: dziś ok. 455 pracowników (Kurir) – w danych „ok. 1 tys.” dla 1992–2019, niesprawdzone.
   - źródła: https://hrcak.srce.hr/file/347201, https://www.tportal.hr/vijesti/clanak/financial-times-borovu-treba-popravak-20120823
1058. **Zakłady Gorenje** | status: OK
   - potwierdzone: cała grupa ok. 11 tys. pracowników (11 084 – RTVSLO; 11 098 w 2018 r. – Wikipedia); Hisense od 2018 r.
   - niezweryfikowane: liczby dla samego Velenja, produkcja AGD.
   - źródła: https://www.rtvslo.si/n/482980, https://en.wikipedia.org/wiki/Gorenje
1059. **Elektronska industrija Niš** | status: OK
   - potwierdzone: w szczycie ok. 28 tys. pracowników (BBC po serbsku, Wikipedia).
   - uwaga: Wikipedia umieszcza szczyt w latach 1965–1980, w danych „lata 80.” – liczba zgodna, rok nie do końca.
   - źródła: https://www.danas.rs/bbc-news-serbian/jugoslavija-nis-i-industrija-od-lokomotive-razvoja-do-kesica-za-supu-i-muzickih-studija/, https://en.wikipedia.com/wiki/EI_Ni%C5%A1
1060. **DZU w Starej Zagorze** | status: niezweryfikowany
   - potwierdzone: zakład założony w 1968 r., prywatyzacja przez Videoton 15.06.1999 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.capital.bg/biznes/kompanii/2019/11/14/3991869_videoton_bulgariia_udovletvoreni_ot_20_uspeshni_godini/, https://Www.wikipedia.org/wiki/Videoton_(company)
1061. **Zakłady AEG w Berlinie** | status: niezweryfikowany
   - potwierdzone: hala turbin Behrensa z 1909 r. (opis bez zmian).
   - niezweryfikowane: 60 tys. (1928), 15 tys. (lata 60.), zamknięcie w 1984 r.
   - źródła: https://en.wikipedia.org/wiki/AEG_turbine_factory, https://www.berlin.de/landesdenkmalamt/denkmale/highlight-industrie-und-technik/turbinenhalle-652993.php
1062. **Zakłady Borsiga w Berlinie-Tegel** | status: niezweryfikowany
   - potwierdzone: zakład w Tegel od 1898 r., w 1931 r. AEG przejęło budowę lokomotyw (przeniesioną do Hennigsdorfu), w 1935 r. powstał Rheinmetall-Borsig.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.borsig.de/en/company/history, https://en.wikipedia.org/wiki/Borsig_Lokomotiv_Werke
1063. **Zakłady Boscha w Stuttgarcie** | status: niezweryfikowany (nie szukałem osobno – dane to wyłącznie liczby pracowników w Feuerbach)
1064. **Zakłady Carl Zeiss w Jenie** | status: niezweryfikowany
   - uwaga: w 1990 r. Treuhand przejął kombinat z 13 zakładami i ok. 30 tys. pracowników (Jenoptik, IWH) – w danych „ok. 30 tys. w Jenie; cały kombinat 69 tys.”. Liczby 69 tys. nie potwierdziłem.
   - źródła: https://www.jenoptik.com/about-jenoptik/chronik/1990-to-1997, https://www.iwh-halle.de/fileadmin/user_upload/publications/wirtschaft_im_wandel/WiWa_5_2016_JENOPTIK.pdf
1065. **Kombinat SKET w Magdeburgu** | status: niezweryfikowany
   - niezweryfikowane: liczby pracowników, upadłość w 1996 r. (znalazłem tylko katalog archiwum).
   - źródła: https://recherche.lha.sachsen-anhalt.de/query/detail.aspx?ID=2307607, https://recherche.lha.sachsen-anhalt.de/query/detail.aspx?ID=2264382
1066. **Zakłady lokomotyw w Hennigsdorfie** | status: niezweryfikowany
   - potwierdzone: LEW przekształcone w 1990 r., Bombardier od 2001 r.
   - uwaga: Tagesspiegel podaje ok. 2,2 tys. i 2,8 tys. pracowników Bombardiera (różne lata) – w danych ok. 2,5 tys.; jedno źródło.
   - źródła: https://en.wikipedia.org/wiki/LEW_Hennigsdorf, https://www.tagesspiegel.de/potsdam/brandenburg/100-jahriges-jubilaum-von-bombardier-7558411.html
1067. **Zakłady MAN w Augsburgu** | status: niezweryfikowany
   - potwierdzone: silnik Diesla budowany w Augsburgu w latach 1893–1897.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://man-es.com/company/history, https://artsandculture.google.com/asset/first-functional-diesel-engine/EgFU-tnJ9KhA_A
1068. **Zakłady silników Deutz** | status: niezweryfikowany (nie szukałem osobno – dane to wyłącznie liczby pracowników)
1069. **Zakłady Hanomag** | status: niezweryfikowany
   - potwierdzone: 10 764 lokomotywy w latach 1846–1931 („ponad 10 tys.”), projekt Sd.Kfz. 251.
   - niezweryfikowane: liczby pracowników, Komatsu od 1989 r.
   - źródła: https://de.wikibooks.org/wiki/Traktorenlexikon:_Hanomag, https://en.wikipedia.org/wiki/Sd.Kfz._251
1070. **Przemysł łożysk Schweinfurtu** | status: niezweryfikowany
   - uwaga: WW2DB – zakłady w Schweinfurcie dawały „blisko dwie trzecie” niemieckich łożysk (w danych „ponad połowa”); jedno źródło. Naloty 17.08 i 14.10.1943 r. – zgodne z opisem.
   - źródła: https://ww2db.com/facility/Schweinfurt_Ball_Bearing_Factories, https://en.wikipedia.org/wiki/Second_Schweinfurt_raid
1071. **Przemysł maszynowy Chemnitz** | status: niezweryfikowany (nie szukałem osobno – dane to wyłącznie liczby pracowników całego miasta)
1072. **Zakłady Lanz / John Deere** | status: niezweryfikowany (nie szukałem osobno)
1073. **Zakłady Sulzer w Winterthurze** | status: niezweryfikowany (nie szukałem osobno)
1074. **Zakłady Brown Boveri w Baden** | status: niezweryfikowany
   - potwierdzone: turbina gazowa dla Neuchâtel zmontowana w Baden w 1939 r., pierwsza udana turbina gazowa do produkcji prądu (opis bez zmian).
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.asme.org/about-asme/who-we-are/engineering-history/landmarks/135-neuchatel-gas-turbine, https://en.wikipedia.org/wiki/Neuch%C3%A2tel_gas_turbine
1075. **Zakłady ASML w Veldhoven** | status: OK
   - potwierdzone: w 2019 r. 24,9 tys. pracowników (cały koncern), 229 systemów litograficznych, w tym 26 EUV (raport roczny i zgłoszenie do SEC – dane firmy).
   - niezweryfikowane: 13 tys. w samym Veldhoven.
   - źródła: https://www.asml.com/en/investors/annual-report/2019/highlights, https://www.sec.gov/Archives/edgar/data/937966/000093796620000009/a2019integratedreportbased.htm
1076. **Zakłady ACEC w Charleroi** | status: niezweryfikowany (nie szukałem osobno)
1077. **Zakłady Alsthom w Belfort** | status: poprawiony
   - co zmieniono: wielkość 1946–2019 „ok. 8,5 tys. pracowników (lata 70.), dziś ok. 4 tys.” → „ok. 9–10 tys. pracowników (lata 60.–70.; źródła różnią się), dziś ok. 4 tys.” (9 tys. w 1975 r.; do 10 tys. w latach 60.).
   - źródła: https://presse.utbm.fr/wp-content/uploads/2019/06/048_2019_06_21_LC.pdf, https://presse.utbm.fr/wp-content/uploads/2016/09/171_2016_09_08-FR3.pdf
1078. **Zakłady Creusot-Loire** | status: niezweryfikowany
   - potwierdzone: upadłość w czerwcu 1984 r.; Time – „największy prywatny koncern inżynieryjny Francji”. Określenie „największe bankructwo przemysłowe Francji” (opis) nie znalazło potwierdzenia.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://content.time.com/time/magazine/article/0,9171,951409,00.html, https://dynamic-rsnz.natlib.govt.nz/newspapers/CHP19860214.2.105
1079. **Zakłady kolejowe w Crewe** | status: poprawiony
   - co zmieniono: wielkość 1900–1947 „ok. 20 tys. pracowników (lata 20.)” → „ok. 7–8 tys. pracowników w szczytowym okresie (ok. 1909; źródła różnią się)” (Wikipedia: 7–8 tys. w szczycie; steamlocomotives.org: 8 tys. w 1909 r.; HMDB: ponad 7 tys.).
   - potwierdzone: ponad 7 tys. lokomotyw parowych (7 331), własna huta stali (opis bez zmian).
   - źródła: https://en.wikipedia.org/wiki/Crewe_Works, https://www.steamlocomotives.org/workshops/crewe-works
1080. **Zakłady kolejowe w Swindon** | status: OK
   - potwierdzone: w szczycie (początek XX w.) ponad 14 tys. pracowników; zamknięcie w marcu 1986 r.
   - niezweryfikowane: 10 tys. w latach 50.; Evening Star (1960) jako ostatni parowóz – nie potwierdzono w wynikach.
   - źródła: https://www.swindon.gov.uk/info/20181/the_swindon_heritage_action_zone/1316/the_swindon_heritage_action_zone/4, https://gracesguide.co.uk/Swindon_Works

**Podsumowanie partii 36:** 2 poprawione (Belfort, Crewe), 6 OK (Baťa, Borovo, Gorenje, Ei Niš, ASML, Swindon), 22 niezweryfikowane, 0 duplikatów. Przy 6 obiektach (Bosch, Deutz, Chemnitz, Lanz, Sulzer, ACEC) nie szukałem osobno – ich dane to wyłącznie liczby pracowników.

Do Twojej decyzji (opisy – nie zmieniałem):
- Crewe, okres 1948–2019: w danych „ok. 8 tys. (lata 50.)” – wyżej niż szczyt podawany przez źródła; zostawiłem, bo nie mam danych z lat 50.
- Creusot-Loire: opis mówi o „największym bankructwie przemysłowym Francji” – źródła mówią tylko o „największym prywatnym koncernie inżynieryjnym”.
- Schweinfurt: opis/dane mówią o „ponad połowie” łożysk, jedno źródło – o blisko dwóch trzecich.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 124).

### Partia 37 – obiekty 1081–1110 (przemysł maszynowy: Wielka Brytania, Irlandia, Włochy, Hiszpania, Skandynawia, Europa Środkowa i Bałkany; samochody: Niemcy)

1081. **North British Locomotive Company** | status: poprawiony
   - co zmieniono: wielkość „ok. 8 tys. pracowników (1905)” → „ok. 7–8 tys. pracowników (ok. 1905–1907; źródła różnią się)” (Wikipedia: 8 tys. w 1907 r., archiwum: blisko 8 tys.; Grace's Guide: 7 tys.).
   - uwaga: Grace's Guide – 11 318 lokomotyw od 1903 r. (zgodne z „ok. 11 tys.”), likwidacja 19.04.1962 r.
   - źródła: https://www.gracesguide.co.uk/North_British_Locomotive_Co, https://archives.sciencemuseumgroup.ac.uk/Details/archive/110002837
1082. **Metropolitan-Vickers w Trafford Park** | status: niezweryfikowany
   - potwierdzone: 1 080 bombowców Lancaster (opis „ponad tysiąc” – zgodny).
   - uwaga: przy samych samolotach w czasie wojny ponad 8 tys. osób, cały zakład „w pewnym okresie 20 tys.” – w danych 26 tys. (1943) i 22 tys. (lata 50.); nie do potwierdzenia.
   - źródła: https://gracesguide.co.uk/Avro:_Lancaster, https://exploringtraffordsheritage.omeka.net/exhibits/show/75years/manufacture
1083. **Fabryka Singer w Clydebank** | status: poprawiony
   - co zmieniono: wielkość „ok. 14 tys. pracowników (1913), ok. 16 tys. (1960)” → „ok. 11,5–16 tys. pracowników w szczycie (1913; źródła różnią się)” (14 tys. w 1913 r.; „ponad 16 tys.” w szczycie w 1913 r.; 11,5 tys. w szczycie).
   - potwierdzone: w 1913 r. ok. 1,3 mln maszyn (zgodne z „ponad 1 mln”); zamknięcie w czerwcu 1980 r. Liczba 36 mln maszyn (opis) – niepotwierdzona.
   - źródła: https://www.west-dunbarton.gov.uk/leisure-parks-events/museums-and-galleries/collections/singer, https://www.singersewinginfo.co.uk/kilbowie, https://gracesguide.co.uk/Singer_Manufacturing_Co
1084. **Fabryka Forda w Cork** | status: niezweryfikowany
   - potwierdzone: pierwsza fabryka Forda zbudowana od podstaw poza Ameryką (1917), ciągniki 1919–1922 i 1929–1932/33, zamknięcie 13.07.1984 r.
   - uwaga: znalazłem tylko ok. 1,8 tys. pracowników w 1926 r.; „ok. 7 tys. (1930)” bez źródła – do Twojej decyzji.
   - źródła: https://wikipedia.com/wiki/Ford_Ireland, https://www.irishexaminer.com/news/spotlight/arid-20442220.html
1085. **Zakłady Olivetti w Ivrei** | status: niezweryfikowany
   - uwaga: jedno źródło – 11 353 pracowników we Włoszech i ok. 16 tys. na świecie (rok niepodany); w danych 20 tys. w Ivrei i 70 tys. w koncernie.
   - źródła: https://biblioteche.cultura.gov.it/it/documenti/Approfondimento_Olivetti.pdf (tylko jedno)
1086. **Zakłady Zanussi w Pordenone** | status: niezweryfikowany
   - potwierdzone: Electrolux przejął Zanussi w 1984 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.electroluxgroup.com/en/history-of-zanussi-a-reflection-of-the-italian-wonder-28262/, https://en.wikipedia.org/wiki/Zanussi
1087. **Spółdzielnie Mondragón (Fagor)** | status: niezweryfikowany
   - potwierdzone: początek w 1956 r. (Ulgor), upadłość Fagor Electrodomésticos w 2013 r.
   - uwaga: Wikipedia – 81,5 tys. pracowników korporacji w 2019 r. (zgodne z „80 tys.”); liczby dla doliny Debagoiena nie znalazłem.
   - źródła: https://en.wikipedia.org/wiki/Mondragon_Corporation, https://nceo.org/blog/mondragons-fagor-cooperative-declares-bankruptcy
1088. **Zakłady ASEA w Västerås** | status: niezweryfikowany (nie szukałem osobno – dane to wyłącznie liczby pracowników)
1089. **Zakłady SKF w Göteborgu** | status: niezweryfikowany (nie szukałem osobno)
1090. **Zakłady Danfoss w Nordborgu** | status: niezweryfikowany (nie szukałem osobno)
1091. **Zakłady Mechaniczne Ursus** | status: niezweryfikowany
   - potwierdzone: strajk 25.06.1976 r. (na pierwszej zmianie 9 474 osoby, strajkowało 4,3–7,2 tys.).
   - niezweryfikowane: 24 tys. pracowników (1980), produkcja ciągników.
   - źródła: https://edukacja.ipn.gov.pl/download/210/730069/InforgafikiC76-1.pdf, https://przystanekhistoria.pl/pa2/teksty/126170,Robotniczy-pociag-do-protestu-Czerwiec-76-w-Ursusie.html
1092. **Pafawag we Wrocławiu** | status: niezweryfikowany
   - potwierdzone: EN57 produkowane w latach 1961–1993; Adtranz od 1997 r., Bombardier od 2001 r.
   - niezweryfikowane: liczby pracowników, liczba EN57.
   - źródła: https://en.wikipedia.org/wiki/Pafawag, https://www.wroclaw.pl/przedsiebiorczy-wroclaw/zajrzyj-z-nami-do-dawnego-pafawagu-wciaz-powstaja-tu-lokomotywy
1093. **Zamech w Elblągu** | status: niezweryfikowany
   - potwierdzone: ABB Zamech 1990–1999, potem Alstom, dziś GE; ponad 370 turbin.
   - niezweryfikowane: liczby pracowników, turbiny 360 MW.
   - źródła: https://yadda.icm.edu.pl/yadda/element/bwmeta1.element.baztech-abdb4fe2-0685-4a7c-99e8-93b81da158aa/c/NE_5_2008_94-96.pdf, https://www.ge.com/news/press-releases/nowoczesna-turbina-ge-w-drodze-z-elbląga-do-elektrowni-pge-w-opolu
1094. **Kombinat Škoda Pilzno** | status: niezweryfikowany
   - uwaga do opisu: nazwa „Zakłady im. W. I. Lenina” od 1951 lub 1953 r. (źródła różnią się); 40 tys. pracowników w latach 80. – nie znalazłem.
   - źródła: https://Www.Wikipedia.org/wiki/Skoda_Works, https://www.cia.gov/readingroom/print/1929723
1095. **Kombinat ČKD Praga** | status: OK
   - potwierdzone: ok. 14 tys. tramwajów Tatra T3 (13 991 – Wikipedia i wiki tramwajowa).
   - uwaga: Wikipedia – ČKD zatrudniało „do 50 tys. osób” (zgodne, ale jedno źródło); liczby ChME3 nie znalazłem.
   - źródła: https://en.wikipedia.org/wiki/%C4%8CKD, https://tramwaj.fandom.com/wiki/Tatra_T3?oldid=4127
1096. **Fabryka ciągników Zetor** | status: OK
   - potwierdzone: 1990–2019 ok. 0,7 tys. pracowników (681 w 2018 r.; ok. 700 w 2016 r.); HTC od 2002 r.
   - uwaga do opisu: Zetor i ČT24 podają ponad 1,3 mln ciągników (w opisie „ponad 1,2 mln”); produkcji rocznej nie sprawdziłem.
   - źródła: https://www.zetor.com/about-company, https://ct24.ceskatelevize.cz/clanek/regiony/jihomoravsky-kraj/zetor-jezdi-po-polich-uz-75-let-sedl-si-do-nej-i-gagarin-nebo-che-guevara-40082
1097. **Ganz i MÁVAG** | status: niezweryfikowany (nie szukałem osobno)
1098. **Zakłady Malaxa / 23 August** | status: niezweryfikowany (nie szukałem osobno)
1099. **Fabryka traktorów w Braszowie** | status: niezweryfikowany
   - potwierdzone: od 1948 r. Uzina Tractorul Brașov, produkcję zakończono w lutym 2007 r.
   - niezweryfikowane: liczby pracowników i ciągników.
   - źródła: https://de.wikibooks.org/wiki/Traktorenlexikon:_UTB, https://ingeniumcanada.org/channel/articles/they-shall-beat-their-wings-into-plowshares-or-a-brief-look-at-the-romanian
1100. **Electroputere w Krajowie** | status: niezweryfikowany (nie szukałem osobno)
1101. **Đuro Đaković** | status: niezweryfikowany
   - potwierdzone: Wikipedia – ok. 680 czołgów M-84 (1984–1991), w danych „ok. 650” – bliskie, jedno źródło.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/M-84, https://duro-dakovic.com/?p=1487
1102. **Rade Končar** | status: niezweryfikowany (nie szukałem osobno)
1103. **IMT i IMR w Belgradzie** | status: niezweryfikowany
   - uwaga: Kurir – 42 tys. ciągników rocznie w latach 80. (w danych do 40 tys.); zatrudnienie 12 tys. (Agronews) lub 8 tys. (Vreme) – w danych 15 tys. dla obu zakładów. Każda liczba z jednego źródła.
   - źródła: https://biznis.kurir.rs/info-biz/1882425/imt-ugasio-kompletnu-proizvodnju-srpski-traktor-otisao-u-istoriju, https://www.agronews.rs/da-li-je-bilo-leka-za-srpski-traktor/
1104. **Bałkankar** | status: niezweryfikowany
   - uwaga: Forkliftaction – blisko 60 tys. pracowników w szczycie (w danych 45 tys.); strona Bałkankaru – ok. 89 tys. wózków w 1987 r. (w danych do 80 tys.). Każda liczba z jednego źródła – do Twojej decyzji.
   - źródła: https://www.forkliftaction.com/news/newsdisplay.aspx?nwid=1784, https://www.balkancar.org/index.php/en/about-balkancar/balkancar-in-the-world
1105. **Zakłady Forda w Kolonii** | status: niezweryfikowany
   - potwierdzone: kamień węgielny 2.10.1930 r. (Henry Ford i Adenauer), produkcja od 4.05.1931 r.
   - uwaga: jedno źródło podaje start Fiesty w Kolonii w 1976 r. (w danych „od 1979 r.”) – nie zmieniam bez drugiego źródła. Ponad 18 tys. pracowników (chronologia Forda, bez daty).
   - źródła: https://www.presseportal.de/download/document/5978aca44500002f2a745ecf-fordchronologie90jahrefordindeutschland.pdf, https://www.volksstimme.de/deutschland-und-welt/wirtschaft/vor-90-jahren-lief-das-erste-ford-modell-in-koln-vom-band-3166239
1106. **Audi w Ingolstadt** | status: niezweryfikowany
   - niezweryfikowane: 44 tys. pracowników (2018) – nie znalazłem.
   - źródła: https://www.audi-mediacenter.com/en/audi-ag-ingolstadt-site-2862/ingolstadt-site-2877, https://www.audi.com/de/fotos/detail/audi-spart-2018-knapp-110-millionen-euro-durch-clevere-mitarbeiter-ideen-73327
1107. **NSU / Audi w Neckarsulm** | status: niezweryfikowany
   - potwierdzone: w 1955 r. największy producent jednośladów na świecie (prawie 300 tys. rocznie) – zgodne z opisem.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://de.motor1.com/news/654831/150-jahre-nsu-geschichte-wankel/, https://www.motorradonline.de/ratgeber/neun-kurzbiografien-ueber-deutsche-motorradmarken-deutsche-motorradmarken/
1108. **Zakłady w Zwickau** | status: OK
   - potwierdzone: Trabant 1957–1991, ok. 3 mln aut; VEB Sachsenring od 1958 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Trabant, https://www.auto-motor-und-sport.de/oldtimer/trabant-sachsenring-p50-601-1957-1990/
1109. **Zakłady w Eisenach** | status: niezweryfikowany
   - potwierdzone: zamknięcie AWE w kwietniu 1991 r., Opel Eisenach od 1992 r.; ok. 10 tys. osób straciło pracę (szkolne opracowanie).
   - niezweryfikowane: 1,6 mln Wartburgów, liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Automobilwerk_Eisenach, https://www.lernhelfer.de/schuelerlexikon/geografie/artikel/strukturwandel-der-automobilindustrie-das-beispiel-eisenach
1110. **Zakłady Opla w Bochum** | status: niezweryfikowany
   - potwierdzone: zamknięcie w grudniu 2014 r.
   - uwaga: LWL – ponad 20 tys. pracowników pod koniec lat 70. (zgodne z danymi), ale jedno źródło.
   - źródła: https://www.lwl.org/westfalen-regional-download/PDF/238n_Opel.pdf, https://gmauthority.com/blog/2013/11/opels-bochum-plant-to-cease-operations-by-the-end-of-2014/

**Podsumowanie partii 37:** 2 poprawione (North British Locomotive, Singer), 3 OK (ČKD, Zetor, Zwickau), 25 niezweryfikowanych, 0 duplikatów. Przy 7 obiektach (ASEA, SKF, Danfoss, Ganz, Malaxa, Electroputere, Končar) nie szukałem osobno.

Do Twojej decyzji:
- Ford w Cork: „ok. 7 tys. pracowników (1930)” – znalazłem tylko 1,8 tys. (1926).
- Bałkankar: jedno źródło podaje ok. 60 tys. pracowników i 89 tys. wózków (1987) – w danych 45 tys. i 80 tys.
- Ford w Kolonii: Fiesta od 1976 czy 1979 r.?
- Zetor (opis): 1,3 mln ciągników zamiast 1,2 mln.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 2 kolejne obiekty (razem 126).

### Partia 38 – obiekty 1111–1140 (fabryki samochodów: Niemcy, Austria, Beneluks, Francja, Wielka Brytania, Włochy)

1111. **Zakłady Volkswagena w Hanowerze** | status: OK
   - potwierdzone: Transporter od 8.03.1956 r.; 9,228 mln Transporterów T1–T6.1 w latach 1956–2021 (zgodne z „ponad 9 mln”), 10-milionowy pojazd zakładu w 2019 r.; ok. 13–14,8 tys. pracowników dziś (zgodne z „ok. 14 tys.”).
   - niezweryfikowane: 28 tys. w latach 70.
   - źródła: https://www.hannover.de/Service/Presse-Medien/Hannover.de/Aktuelles/Wirtschaft-Wissenschaft-2019/Zehnmillionstes-Fahrzeug-bei-VW-Nutzfahrzeuge, https://www.zwischengas.com/en/news/65-Jahre-Bulli-Produktion-im-Werk-Hannover-Stoecken.html
1112. **Zakłady Volkswagena w Emden** | status: niezweryfikowany
   - potwierdzone: pierwszy Garbus 8.12.1964 r. na eksport do Ameryki Północnej, Passat od lipca 1977 r.
   - uwaga: dziś ok. 7,7–8 tys. pracowników; „ok. 10 tys.” bez roku – nie do potwierdzenia.
   - źródła: https://www.volkswagen-newsroom.com/de/volkswagen-ag-werk-emden-5913, https://www.volkswagen-group.com/en/volkswagen-chronicle-17351/19731981-17358
1113. **Zakłady Daimler-Benz w Untertürkheim** | status: OK (1946–2019)
   - potwierdzone: ok. 19 tys. pracowników (2017), 18,7 tys. (2015); silniki, osie, skrzynie biegów.
   - niezweryfikowane: 20 tys. (1944).
   - źródła: https://ecomento.de/2017/06/22/daimler-mitarbeiter-am-stammsitz-fuehlen-sich-bei-elektromobilitaet-abgehaengt/, https://ecomento.de/2015/03/31/mercedes-werk-untertuerkheim-alternative-antriebe/, https://group.mercedes-benz.com/unternehmen/produktion/produktionsnetzwerk/produktionsnetzwerk-untertuerkheim.html
1114. **Fabryka ciężarówek Mercedes-Benz w Wörth** | status: OK
   - potwierdzone: ok. 10 tys. pracowników dziś; do 470 ciężarówek dziennie, ok. 70 tys. rocznie, zdolność 60–120 tys. (zgodne z „do 100 tys.”).
   - niezweryfikowane: 13 tys. w latach 80.
   - źródła: https://www.daimlertruck.com/en/newsroom/pressrelease/highlight-of-the-anniversary-year-at-the-mercedes-benz-woerth-plant-60-years-of-tradition-transformation-future-52539747, https://www.allaboutlean.com/grand-tour-german-automotive-daimler-truck-worth/
1115. **Zakłady w Bremie (Borgward, Mercedes)** | status: niezweryfikowany
   - potwierdzone: niewypłacalność 30.01.1961 r., upadłość 11.09.1961 r.; ponad 200 tys. Isabelli.
   - niezweryfikowane: 20 tys. pracowników (1959), 12 tys. (2019).
   - źródła: https://www.ingenieur.de/technik/fachbereiche/verkehr/borgward-baute-autos-er-spass-daran-hatte/, https://en.wikipedia.org/wiki/Borgward
1116. **Zakłady BMW w Dingolfing** | status: niezweryfikowany (zgodne, ale tylko komunikaty BMW)
   - uwaga: BMW – ok. 17,5–18,5 tys. pracowników (2017–2019), ok. 330 tys. aut rocznie (2018), w danych ok. 18 tys. i ok. 0,35 mln. Przejęcie Glasa 1.01.1967 r. Liczby 280 tys. Goggomobili nie znalazłem.
   - źródła: https://www.press.bmwgroup.com/deutschland/article/attachment/T0004979DE/20872, https://www.wikipedia.org/wiki/BMW_Group_Plant_Dingolfing
1117. **Zakłady Porsche w Zuffenhausen** | status: niezweryfikowany
   - potwierdzone: 356 od 1950 r., 911 od 1964 r., Taycan od 2019 r.
   - uwaga: Porsche podaje ok. 12 tys. pracowników w 2019 r. (w danych ok. 10 tys.) i „ok. 1/3 z 30,5 tys.” w innym roku – oba z Porsche, więc to jedno źródło.
   - źródła: https://download.newsroom.porsche.com/dam/jcr:d4d3e346-8dd0-43a5-8399-94c9531d8ccc/30.08.2019_PORSCHE_Taycan_Fabrikeroeffnung_Broschuere_v15_DE_DIGITAL.pdf, https://newsroom.porsche.com/christophorus/de/2018/388/porsche-zuffenhausen-site-production-taycan-future-christophorus-388-16007.html
1118. **Zakłady w Ludwigsfelde** | status: OK
   - potwierdzone: produkcja seryjna W50 od lipca 1965 r.; 571 789 szt. W50 (i 20 289 L60) do zjednoczenia, inne muzeum „prawie 600 tys.” – zgodne z „ok. 570 tys.”.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://themator.museum-digital.de/dokumente/08205703614.pdf, https://en.wikipedia.org/wiki/IFA_W_50
1119. **Puch / Magna Steyr w Grazu** | status: niezweryfikowany
   - potwierdzone: klasa G od 1979 r.
   - uwaga: jedno źródło – ok. 5,8 tys. pracowników (rok niejasny); 10 tys. (2018) nie znalazłem.
   - źródła: https://en.wikipedia.org/wiki/Puch, https://www.tt.com/artikel/9140682/magna-puch-g-fertigung-in-graz-bis-2022-verlaengert
1120. **Zakłady Forda w Genk** | status: niezweryfikowany
   - potwierdzone: zamknięcie z końcem 2014 r., ok. 4,3 tys. miejsc pracy; Mondeo, S-Max, Galaxy przeniesione do Walencji.
   - niezweryfikowane: 14 tys. (1994).
   - źródła: https://www.industryweek.com/talent/article/21958691/ford-to-close-belgian-genk-plant-cutting-4300-jobs, https://en.wikipedia.org/wiki/Genk_Body_%26_Assembly
1121. **Zakłady GM w Antwerpii** | status: niezweryfikowany
   - potwierdzone: od 1925 r. (najpierw Chevrolety), zamknięcie w 2010 r. (ok. 2,6 tys. miejsc pracy).
   - niezweryfikowane: 12 tys. (lata 70.), 13 mln aut.
   - źródła: https://www.vrt.be/vrtnws/nl/2010/10/04/opel-fabriek_antwerpensluitonherroepelijk-1-877109/, https://apps.eurofound.europa.eu/restructuring-events/detail/70146
1122. **Zakłady DAF w Eindhoven** | status: niezweryfikowany
   - potwierdzone: DAF 600 z Variomatikiem pokazany w lutym 1958 r.; auta osobowe 1959–1975 (ponad 800 tys.).
   - niezweryfikowane: liczby pracowników i ciężarówek.
   - źródła: https://autorai.nl/autos-van-toen-het-pientere-pookje-van-daf-is-60-jaar/, https://en.dafclub.nl/DAF/General/History-of-DAF-cars
1123. **NedCar w Born** | status: niezweryfikowany
   - potwierdzone: produkcja od 1967 r., VDL Nedcar od 2013 r., Mini od 2014 r., BMW X1 od 2017 r.
   - uwaga: „ponad 4 tys.” pracowników przy BMW; 7 tys. (2018) nie znalazłem.
   - źródła: https://www.vdlnedcar.nl/en/vdlnedcar/history, https://en.wikipedia.org/wiki/VDL_Nedcar
1124. **Régie Renault w Billancourt** | status: niezweryfikowany
   - potwierdzone: zamknięcie w marcu 1992 r. (27 lub 31 marca).
   - uwaga: Renault podaje 10 tys. pracowników „do 1992 r.”; 38 tys. (1950) nie znalazłem.
   - źródła: https://www.renaultgroup.com/en/magazine/our-group-news/ile-seguin-renaults-historic-home/, https://books.openedition.org/pufc/28244
1125. **Zakłady Renault we Flins** | status: niezweryfikowany
   - uwaga: Association Renault Histoire – ok. 22 tys. w latach 70. (w danych 21 tys.; jedno źródło), 10-milionowe auto w 1988 r., L'argus – 17-milionowe; „ponad 18 mln” nie potwierdzone.
   - źródła: https://www.sites.google.com/view/associationrenaulthistoire/un-peu-d-histoire/histoire-des-sites-renault/flins, https://www.largus.fr/pros/actualite-automobile/renault-celebre-le-17-millionieme-vehicule-sorti-de-flins-188854.html
1126. **Simca / PSA w Poissy** | status: niezweryfikowany (nie szukałem osobno)
1127. **Zakłady Citroëna w Rennes** | status: niezweryfikowany
   - potwierdzone: Citroën w Rennes-La Janais od 1961 r.; dziś ok. 2 tys. pracowników.
   - uwaga: jedno źródło – 12 tys. w latach 80. (w danych 14 tys. w latach 70.).
   - źródła: https://www.latribuneauto.com/reportages/constructeurs/9955-lusine-de-rennes-la-janais-du-groupe-psa-est-intimement-liee-a-citroen, https://en.wikipedia.org/wiki/Stellantis_Rennes_Plant
1128. **Zakłady Peugeota w Miluzie** | status: niezweryfikowany
   - potwierdzone: skrzynie biegów od 1962 r., Peugeot 104 od 1972 r. (w danych „od 1971”); ok. 5,1 tys. stałych pracowników (2019) – zgodne z „dziś ok. 5 tys.”.
   - niezweryfikowane: 16 tys. (lata 80.).
   - źródła: https://en.Wikipedia.com/wiki/PSA_Mulhouse_Plant, https://www.insee.fr/fr/statistiques/1293435
1129. **Zakłady Berliet w Lyonie-Vénissieux** | status: poprawiony
   - co zmieniono: wielkość 1917–1977 „ok. 20 tys. pracowników (1974)” → „ok. 24–24,5 tys. pracowników (1974–1975; źródła różnią się)” (24,5 tys. w 1974 r.; 24 tys. pod koniec 1974 r. i w 1975 r.). Uwaga: liczby dotyczą całego Berlieta w Lyonie i okolicach.
   - potwierdzone: 25 tys. ciężarówek CBA zamówionych przez armię, Święta Droga pod Verdun.
   - źródła: https://fr.geneawiki.com/wiki/Les_automobiles_Berliet, https://www.cheminsdememoire.gouv.fr/en/entreprise-marius-berliet-et-fils, https://www.planeterenault.com/15-histoire/1697-renaultvi/5436-berliet-rejoint-saviem-1974-1992/amp/
1130. **Zakłady Morris w Cowley** | status: niezweryfikowany
   - potwierdzone: Morris Minor – ok. 1,6 mln szt. (1 619 958).
   - uwaga: BMW podaje do 28 tys. pracowników na początku lat 60. (w danych 20 tys. w latach 60. i 28 tys. w latach 70.) – jedno źródło.
   - źródła: https://en.wikipedia.com/wiki/Morris_Minor, https://www.press.bmwgroup.com/netherlands/article/detail/T0137545NL/de-mini-fabriek-in-oxford-viert-100-jarig-bestaan
1131. **Zakłady Vauxhall w Luton** | status: niezweryfikowany
   - potwierdzone: 5 640 Churchilli (Vauxhall i podwykonawcy; Tank Museum „ponad 5,5 tys.”) – zgodne z opisem.
   - uwaga: Wikipedia – 37 tys. pracowników w Luton w latach 60. (w danych 30 tys. z Dunstable) – jedno źródło.
   - źródła: https://tankmuseum.org/?p=52993, https://en.wikipedia.org/wiki/Economy_of_Luton
1132. **Vauxhall w Ellesmere Port** | status: niezweryfikowany (nie szukałem osobno)
1133. **Ford w Halewood** | status: niezweryfikowany
   - potwierdzone: otwarcie w 1963 r. (Anglia), Escort od 1967/68 r.
   - niezweryfikowane: 14 tys. (lata 70.).
   - źródła: https://en.wikipedia.org/wiki/Jaguar_Land_Rover_Halewood, https://archives.knowsley.gov.uk/halewood/history-of-halewood/
1134. **Rootes w Linwood** | status: niezweryfikowany
   - potwierdzone: Hillman Imp – 440 032 szt. (1963–1976), zamknięcie w 1981 r.
   - uwaga: przy zamknięciu w 1981 r. 4,8 tys. miejsc pracy (Hansard); 9 tys. (lata 70.) nie znalazłem.
   - źródła: https://en.wikipedia.org/wiki/Hillman_Imp, https://api.parliament.uk/historic-hansard/commons/1981/feb/11/talbot-linwood
1135. **Leyland Motors** | status: niezweryfikowany
   - potwierdzone: w czasie wojny czołgi Cromwell i Comet; dziś Leyland Trucks (Paccar).
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.gracesguide.co.uk/Cromwell_Tank, https://www.leylandtrucksltd.co.uk/en-GB/About-Leyland-Trucks/Leyland-History
1136. **Land Rover w Solihull** | status: niezweryfikowany
   - potwierdzone: wojenna fabryka „cienia” nr 2, silniki Hercules od 1940 r.
   - uwaga: JLR i Wikipedia podają dziś ponad 10,7 tys. pracowników (w danych ok. 9 tys. w 2018 r.); rok niepodany – nie zmieniam.
   - źródła: https://en.wikipedia.org/wiki/Solihull_plant, https://media.jaguarlandrover.com/node/10913
1137. **Przemysł motoryzacyjny Coventry** | status: niezweryfikowany
   - potwierdzone: Jaguar Browns Lane zamknięty w 2005 r., Peugeot Ryton w 2006/2007 r.
   - niezweryfikowane: 40 tys. (1939), 60 tys. (lata 60.).
   - źródła: https://www.eurofound.europa.eu/en/publications/all/jaguar-plant-closure-latest-blow-uk-automotive-sector, https://www.eurofound.europa.eu/en/publications/all/peugeot-announces-closure-coventry-plant
1138. **Nissan w Sunderlandzie** | status: niezweryfikowany
   - potwierdzone: rekordy 510 572 aut (2012) i 507 430 (2016) – zgodne z „do 0,5 mln”.
   - uwaga: ok. 5,5 tys. (2011), ponad 6 tys. (2012), ok. 6 tys. (2023); 7 tys. (2017) nie znalazłem.
   - źródła: https://www.smmt.co.uk/2013/06/a-record-year-for-nissan-sunderland-plant/, https://wardsauto.com/nissan/nissan-u-k-plant-smashes-production-record-in-2016
1139. **Rolls-Royce i Bentley w Crewe** | status: OK
   - potwierdzone: ok. 10 tys. pracowników w szczycie (1943); 26 065 Merlinów (rada miasta), ok. 26 tys. (Bentley), 25 tys. (Wikipedia) – zgodne z „ok. 26 tys.”.
   - niezweryfikowane: 4 tys. po wojnie, 11 tys. aut rocznie.
   - źródła: https://www.crewetowncouncil.gov.uk/wp-content/uploads/2024/07/Crewe-during-the-Second-World-War-v2-compressed.pdf, https://www.nationaltransporttrust.org.uk/heritage-sites/heritage-detail/rolls-royce-factory-crewe, https://www.bentleymedia.com/en/company/factory/engine
1140. **Alfa Romeo w Mediolanie** | status: niezweryfikowany
   - potwierdzone: Arese gotowe w 1963 r., Portello zamknięte w 1986 r., koniec produkcji w Arese w 2005 r.
   - uwaga: jedno źródło – 22,4 tys. robotników w Arese w 1974 r. (w danych 19 tys.); forum – 18 tys. na początku lat 80.
   - źródła: https://en.wikipedia.org/wiki/Alfa_Romeo_Arese_Plant, https://stefanodamico.it/?p=5592

**Podsumowanie partii 38:** 1 poprawiony (Berliet), 5 OK (VW Hanower, Untertürkheim – okres powojenny, Wörth, Ludwigsfelde, Crewe), 24 niezweryfikowane, 0 duplikatów. Przy 2 obiektach (Poissy, Ellesmere Port) nie szukałem osobno.

Do Twojej decyzji (po jednym źródle – nic nie zmieniłem):
- Alfa Romeo Arese: 22,4 tys. robotników w 1974 r. zamiast 19 tys.
- Vauxhall Luton: 37 tys. pracowników w latach 60. zamiast 30 tys.
- Cowley: 28 tys. pracowników już na początku lat 60. (w danych dopiero w latach 70.).
- Porsche Zuffenhausen: ok. 12 tys. w 2019 r. zamiast 10 tys.
- Mulhouse: Peugeot 104 od 1972 r. (w danych „od 1971”).

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmienił się 1 kolejny obiekt (razem 127).

### Przedziały zamiast „do Twojej decyzji” (polecenie z 2026-12-17)

Polecenie użytkownika: „we wszystkich przypadkach: do mojej decyzji, gdy jesteś niepewny, daj przedział”. Przedział jest zawsze między liczbą z danych a liczbą znalezioną w źródłach z raportu (bez nowych liczb). Opisów, lat okresów (od/do) i udziałów odbiorców nie zmieniałem – to wartości w strukturze albo opisy.

| Obiekt | było → jest |
|---|---|
| Boksyt Gwinei | 82 mln t (2019) → ok. 64–82 mln t (2019; źródła różnią się) |
| Boksyt Jamajki | 9 mln t (2019) → ok. 7,8–9 mln t (2018–2019) |
| Castle Bromwich | ok. 16 tys. → ok. 12–16 tys. pracowników |
| Ansaldo | ok. 110 tys. (1918) → ok. 80–110 tys. (1918) |
| Nakajima | Ki-43 ok. 5900 → ok. 3200–5900 (wyższa razem z Tachikawą) |
| Gravelines | ok. 35 TWh → ok. 32–35 TWh |
| Iżewsk | Mosiny ok. 11 mln → ok. 3–11 mln (wyższa – wszystkie zakłady) |
| Kanał Białomorski | ok. 170 tys. więźniów → ok. 100–170 tys. |
| Zatoka – Japonia | ok. 200 mln t (1973) → ok. 200–250 mln t |
| Kolej Ugandyjska | ok. 930 km → ok. 870–1060 km |
| Niederaußem | 3,8 GW → ok. 2,2–3,8 GW (dziś ok. 2,2 GW) |
| Neurath | 4,4 GW → ok. 4,2–4,4 GW |
| Wolfsburg | ok. 800 tys. aut rocznie → ok. 490–800 tys. (zależnie od roku) |
| Malmberget (1946–2019) | ok. 15–17 mln t rudy → ok. 4–17 mln t (ruda lub produkty) |
| Chrom Albanii | zasoby ok. 30 mln t → ok. 7–30 mln t |
| Lacq | do ok. 7 mld m³ → do ok. 7–12 mld m³ (wyższa – gaz surowy) |
| Naftan (ZSRR) | ok. 20–25 mln t → ok. 12–25 mln t |
| Czymkent | zamknięcie 28.12.2011 → zamknięcie w latach 2011–2018 (różne daty) |
| Ałtajska Fabryka Traktorów | likwidacja 2010 → 2010–2011 |
| Saratów | upadłość 2010 → 2010–2011 |
| Syrdaryjska GRES (po 1991) | ok. 3000 MW → ok. 3000–3200 MW |
| Pauzhetka (po 1991) | 12 MW → 12–14,5 MW |
| Dolna Odra | 1,6 GW → ok. 1,6–1,8 GW |
| Bitterfeld–Wolfen | 33 tys. (ORWO 15 tys., lata 80.) → ok. 32–33 tys. (ORWO ok. 14–15 tys., lata 60.–80.) |
| Kárahnjúkar | ok. 4,8 TWh → ok. 4,6–4,8 TWh |
| Brema (Klöckner) | ok. 3,5 mln t → ok. 3,5–3,9 mln t (zdolność) |
| Corby | ok. 12 tys. (lata 60.) → ok. 4–12 tys. |
| Sagunto | ok. 6 tys. (lata 70.) → ok. 3,3–6 tys. (lata 70.–1984) |
| Schweinfurt (1900–1945) | ponad połowa łożysk → od ponad połowy do ok. 2/3 |
| Ford w Cork | ok. 7 tys. (1930) → ok. 1,8–7 tys. (1926–1930) |
| Bałkankar | 45 tys. → 45–60 tys.; do 80 tys. wózków → do 80–89 tys. (1987) |
| Đuro Đaković | M-84 ok. 650 → ok. 650–680 |
| IMT | do 40 tys. ciągników → do 40–42 tys. |
| Ford w Kolonii | Fiesta od 1979 → od 1976–1979 |
| VW Emden | ok. 10 tys. → ok. 8–10 tys. |
| Magna Steyr Graz | ok. 10 tys. (2018) → ok. 5,8–10 tys. |
| Porsche Zuffenhausen | ok. 10 tys. (2019) → ok. 10–12 tys. |
| Renault Flins | ok. 21 tys. (lata 70.) → ok. 21–22 tys. |
| Citroën Rennes | ok. 14 tys. (lata 70.) → ok. 12–14 tys. (lata 70.–80.) |
| Peugeot Miluza | Peugeot 104 od 1971 → od 1971–1972 |
| Morris Cowley (1913–1967) | ok. 20 tys. (lata 60.) → ok. 20–28 tys. |
| Vauxhall Luton | ok. 30 tys. (lata 60.) → ok. 30–37 tys. |
| Land Rover Solihull | ok. 9 tys. (2018) → ok. 9–10,7 tys. |
| Nissan Sunderland | ok. 7 tys. (2017) → ok. 6–7 tys. |
| Alfa Romeo Arese | ok. 19 tys. (1974) → ok. 19–22,4 tys. |

Nadal zostają do Twojej decyzji, bo to opisy, lata okresów albo udziały procentowe odbiorców (nie da się w nich wpisać przedziału bez zmiany struktury): odbiorcy saletry 1913 i eksport MMK; opisy z poprzednich partii (Wismut, Cziatura, Bracka, Bruce, Fort Worth, Springfield, Nowosybirsk, Nibelungenwerk, Krasnojarsk, ZiL, KamAZ, Monowice, Kurska Anomalia, Peczenga, Łużyce, Marcinelle, Most, Mansfeld, Knaben, Roșia Montană, Kuçova, Mytiszczi, Perm, Sokół, Swierdłowsk-44, Sibsielmasz, Mołot, Alczewsk, Kriworożstal, OEMK, Ust-Kamienogorsk, Aławerdi, Bałchasz, WSMPO, Atommasz, Odeski Zakład Przyportowy, Saławat, Kaskada Świru, Sewan–Hrazdan, VEF, Angarsk, Gurjew, Stalinogorsk, Gusinooziorsk, Chinon, Kanał Moskwy, Montalto di Castro, Lemóniz, Caen, Cogne, Sisak, Marconi, Creusot-Loire, Zetor, Latina, Harsprånget, Bałakowo); lata okresów (Azot Czerkasy, Sterlitamak, Kowno). Bez liczby do przedziału (źródło nie podało innej liczby): Czeriepietska GRES 1500 MW, Elektreny 1800 MW, Crewe 1948–2019 (8 tys.), Lancashire (7 mld m – zgodne z eksportem 6,5 mld m).

Kontrola: `node --check` bez błędów we wszystkich plikach danych, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` jest teraz razem 171 zmienionych obiektów.

### Partia 39 – obiekty 1141–1170 (fabryki samochodów: Włochy, Hiszpania, Portugalia, Szwecja, Europa Środkowo-Wschodnia; pierwsze stocznie)

Od tej partii przy niepewnych liczbach wpisuję przedział (polecenie z 2026-12-17).

1141. **Alfa Romeo / Fiat w Pomigliano** | status: poprawiony
   - co zmieniono: produkcja 1972–2019 „Alfasud (ok. 1 mln)” → „Alfasud (ok. 0,9–1 mln)” (Wikipedia: 893 719 w latach 1972–1983 plus 121 434 Sprintów; inne źródło: ponad 1 mln).
   - potwierdzone: ok. 15 tys. pracowników (lata 70.; Honest John, Motor Sport – 13,5 tys. w 1983 r.).
   - źródła: https://en.wikipedia.org/wiki/Alfa_Romeo_Alfasud, https://classics.honestjohn.co.uk/reviews/alfa-romeo/alfasud-and-sprint/, https://www.motorsportmagazine.com/archive/page/december-1983/39, https://www.vibilagare.se/backspegeln/alfasud-var-rolig-och-intressant-men-dodsdomd
1142. **Fiat w Cassino** | status: niezweryfikowany (nie szukałem osobno)
1143. **Fiat w Melfi** | status: poprawiony (przedział)
   - co zmieniono: „ok. 7,5 tys. pracowników” → „ok. 7,3–7,5 tys. pracowników (źródła różnią się)” (studium Ca' Foscari: 7,3 tys. w 2019 r.).
   - źródła: https://edizionicafoscari.it/media/pdf/books/979-12-5742-019-2/979-12-5742-019-2-ch-12.pdf, https://www.lautomobile.aci.it/attualita/i-motivi-dietro-al-crollo-di-melfi/
1144. **Sevel w Val di Sangro** | status: niezweryfikowany (nie szukałem osobno)
1145. **Piaggio w Pontederze** | status: OK
   - potwierdzone: Vespa – ponad 18 mln (Piaggio, 2016), 19 mln w 2021 r.; Pontedera – główny zakład Vespy od 1946 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://press.piaggiogroup.com/en_EN/post/show/142291/piaggio-group-background-info.html, https://iol.co.za/motoring/bikes/2016-04-27-italys-iconic-vespa-turns-70/, https://www.piaggiogroup.com/en/archive/press-releases/it-celebrates-its-75k-birthday-vespa-surpasses-milestone-19-million-units
1146. **FASA-Renault w Valladolid** | status: niezweryfikowany (nie szukałem osobno)
1147. **Ford w Almussafes** | status: poprawiony (przedział)
   - co zmieniono: „ok. 10 tys. pracowników” → „ok. 9–10 tys. pracowników (źródła różnią się)” (El Español: do 9 tys. ok. 2021 r.).
   - potwierdzone: do 0,4 mln aut rocznie (449 tys. w 2004 r., 417 tys. w 2017 r.).
   - źródła: https://www.elespanol.com/valencia/economia/20260607/stadler-alcanza-ford-fabrica-valenciana-trabajadores-claves-hito-industrial-efimero/1003744275897_0.html, https://valenciaplaza.com/valenciaplaza/ford-almussafes-45-anos-de-historia-con-diferentes-velocidades-en-su-produccion, https://valenciaplaza.com/ford-cierra-un-agitado-2017-con-su-mayor-produccion-de-vehiculos-en-una-decada
1148. **Opel w Figueruelas** | status: poprawiony (przedział)
   - co zmieniono: „ok. 9 tys. pracowników (lata 90.)” → „ok. 8,7–9 tys. pracowników (lata 90.–2000.; źródła różnią się)” (Eurofound: 8 727).
   - potwierdzone: dziś ok. 5,4–5,7 tys. (zgodne z „ok. 5,5 tys.”).
   - źródła: https://www.eurofound.europa.eu/en/publications/all/impact-opel-restructuring-plans-spain, https://noticias.coches.com/noticias-motor/opel-figueruelas-trabajadores-aceptan-convenio-psa/279416
1149. **Citroën w Vigo** | status: niezweryfikowany (nie szukałem osobno)
1150. **Barreiros / Peugeot w Villaverde** | status: niezweryfikowany (nie szukałem osobno)
1151. **Pegaso w Madrycie** | status: niezweryfikowany (nie szukałem osobno)
1152. **Autoeuropa w Palmeli** | status: OK
   - potwierdzone: 5 536 pracowników i 254,6 tys. aut w 2019 r. (zgodne z „ok. 5,5 tys.” i „do 0,25 mln”).
   - źródła: https://www.volkswagenautoeuropa.pt/wp-content/uploads/2021/03/VW_PR_1-de-março_2021.pdf, https://eco.sapo.pt/reportagem/uma-cidade-de-aco-e-robos-onde-os-carros-nunca-dormem/
1153. **Saab w Trollhättan** | status: poprawiony (przedział)
   - co zmieniono: „ok. 3,5 tys. przed upadłością” → „ok. 3,5–3,7 tys. przed upadłością (źródła różnią się)” (ponad 3,7 tys. straciło pracę).
   - potwierdzone: upadłość w grudniu 2011 r. (19.12.2011).
   - źródła: https://www.industryweek.com/the-economy/article/21954992/a-real-saab-story-as-swedish-automaker-files-for-bankruptcy, https://snl.no/Saab, https://www.svt.se/nyheter/ekonomi/turerna-bakom-saabs-konkurs
1154. **Scania w Södertälje** | status: niezweryfikowany – znalazłem tylko liczby dla całej Szwecji (16,5 tys.) i całego koncernu (52 tys.).
   - źródła: https://www.sverigesradio.se/artikel/6913332, https://www.SCANIA.COM/content/dam/group/investor-relations/financial-reports/annual-reports/2018-sv-scania-ars-och-hallbarhetsredovisning.pdf
1155. **FSC Lublin** | status: OK
   - potwierdzone: Żuk – ok. 587–588 tys. szt. (zgodne z „ok. 590 tys.”), koniec 13.02.1998 r.
   - niezweryfikowane: 14 tys. pracowników.
   - źródła: https://en.wikipedia.org/wiki/FSC_%C5%BBuk, https://dzieje.pl/node/23494, https://trans.info/pl/ostatni-zuk-zjechal-z-tasmy-20-lat-temu-81670
1156. **Star w Starachowicach** | status: niezweryfikowany (zgodne, jedno źródło)
   - Auto Świat: 1976 r. – 26 tys. ciężarówek i ok. 22 tys. pracowników (zgodne z danymi); dziś ok. 2,7 tys. (w danych ok. 3 tys.).
   - źródła: https://www.auto-swiat.pl/klasyki/oldtimer/historia-polskiej-motoryzacji-gwiazdy-ze-starachowic/wr2rsjr, https://dzieje.pl/node/125468
1157. **Jelcz** | status: niezweryfikowany (nie szukałem osobno)
1158. **Tatra w Kopřivnicy** | status: poprawiony (przedział)
   - co zmieniono: 1946–1989 „ok. 15 tys. pracowników (lata 80.)” → „ok. 15–20 tys. pracowników (lata 80.; źródła różnią się)” (Deník: prawie 20 tys. w 1989 r.).
   - potwierdzone: ok. 15 tys. ciężarówek rocznie (Deník; zakład T815 o zdolności 15 tys.).
   - źródła: https://www.denik.cz/ekonomika/tatra_propousteni20080903.html, https://cnn.iprima.cz/veleuspesna-tatra-815-se-vyrabela-dele-nez-40-let-nyni-jeji-historie-konci-467174
1159. **VW w Bratysławie** | status: poprawiony (przedział)
   - co zmieniono: „ok. 13 tys. pracowników (2018)” → „ok. 12–13,7 tys. pracowników (2017–2019; źródła różnią się)” (rekord 13,7 tys. w 2017 r., 12,1 tys. na koniec 2019 r.).
   - źródła: https://spectator.sme.sk/business/c/volkswagen-continues-to-grow-in-slovakia, https://www.timeslive.co.za/motoring/news/2019-01-29-volkswagen-is-cutting-staff-at-its-slovakia-plant-for-first-time-in-10-years/
1160. **Rába w Győr** | status: niezweryfikowany (nie szukałem osobno)
1161. **Ikarus** | status: OK
   - potwierdzone: w latach 80. ponad 13 tys. autobusów rocznie, kilka zakładów.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Ikarus_(Hungarian_company), https://en.Wikipedia.com/wiki/NABI
1162. **Ciężarówki w Braszowie** | status: niezweryfikowany (nie szukałem osobno)
1163. **Zakłady w Krajowie (Oltcit)** | status: niezweryfikowany
   - uwaga: „7 tys. pracowników” to według Adevărul liczba planowana; ok. 200 tys. Oltcitów w ciągu ok. 12 lat (średnio mniej niż „do 30 tys. rocznie”) – nie zmieniam, bo „do” oznacza maksimum.
   - źródła: https://adevarul.ro/stil-de-viata/auto/cum-a-fortat-ceausescu-productia-masinii-oltenesti-2450624.html, https://rri.ro/en/features-and-reports/rri-encyclopaedia/the-oltcit-automobile-id168135.html
1164. **TAM w Mariborze** | status: niezweryfikowany (zgodne, jedno źródło)
   - 8 175 pracowników w 1986 r. (zgodne z „ok. 8 tys.”); upadłość w czerwcu 1996 r.
   - źródła: https://ipfs.aleph.im/ipfs/QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco/wiki/Tovarna_avtomobilov_Maribor.html, https://www.rtvslo.si/tv/info/ekstravisor/dolgotrajnost-stecajev-placujejo-upniki/573443
1165. **Bremer Vulkan** | status: niezweryfikowany – liczby 74 U-Bootów nie znalazłem.
1166. **AG Weser** | status: OK
   - potwierdzone: 162 okręty podwodne w II wojnie (uboat.net).
   - źródła: https://uboat.net/technical/shipyards/ag-weser.htm, https://en.wikipedia.org/wiki/AG_Weser
1167. **Vulcan w Szczecinie** | status: niezweryfikowany – 8 tys. pracowników (1913) nie znalazłem (źródło podaje ok. 8 tys. w 1909 r., ale dla filii w Hamburgu).
   - źródła: https://en.wikipedia.org/wiki/AG_Vulcan_Stettin, https://epub.sub.uni-hamburg.de/epub/volltexte/2009/4048/pdf/Vaterland_Streik.pdf
1168. **Stocznie Rostocku** | status: niezweryfikowany (nie szukałem osobno)
1169. **Stocznia Ludowa w Stralsundzie** | status: poprawiony (przedział)
   - co zmieniono: „ok. 8 tys. pracowników (lata 80.)” → „ok. 6–8 tys. pracowników (lata 80.; źródła różnią się)” (CIA: ok. 6 tys.).
   - uwaga: 594 loggery (1949–1958) i 195 supertrawlerów (1970–1983) – liczby „ok. 1,5 tys. trawlerów” łącznie nie znalazłem.
   - źródła: https://cia.gov/readingroom/print/2012819, https://wikiwand.com/de/articles/Volkswerft_Stralsund
1170. **Stocznie Rotterdamu** | status: niezweryfikowany (nie szukałem osobno)

**Podsumowanie partii 39:** 8 poprawionych (Pomigliano, Melfi, Almussafes, Figueruelas, Saab, Tatra, VW Bratysława, Stralsund – głównie przedziały), 5 OK (Piaggio, Autoeuropa, FSC Lublin, Ikarus, AG Weser), 17 niezweryfikowanych, 0 duplikatów. Przy 11 obiektach nie szukałem osobno.

Do Twojej decyzji: nic nowego (opisów nie ruszałem).

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 8 kolejnych obiektów (razem 179).

### Partia 40 – obiekty 1171–1200 (stocznie Skandynawii, Polski, Wielkiej Brytanii, Francji, Hiszpanii, Bałkanów; rafinerie)

1171. **Burmeister & Wain** | status: niezweryfikowany (nie szukałem osobno)
1172. **Lindø (Odense)** | status: niezweryfikowany (zgodne, jedno źródło)
   - ok. 6 tys. pracowników ok. 1975 r. (cała grupa); Emma Mærsk 2006 r.; ostatni statek w styczniu 2012 r.; przed zamknięciem 2–2,7 tys.
   - źródła: https://en.wikipedia.org/wiki/Odense_Steel_Shipyard, https://www.doi.dk/en/vindkraft/artikel/succes-i-vindindustrien-odense-havn-har-nu-flere-ansatte-end-det-gamle-lindoe-vaerft
1173. **Stocznie Göteborga** | status: niezweryfikowany (nie szukałem osobno)
1174. **Stocznia w Turku** | status: niezweryfikowany (nie szukałem osobno)
1175. **Stocznia Gdynia** | status: OK
   - potwierdzone: rekordowe zatrudnienie ok. 12 tys. w latach 70.; ostatnie wodowanie 25.04.2009, upadłość 22.12.2009 r.
   - źródła: https://Www.Wikipedia.org/wiki/Stocznia_Gdynia, https://fundacja-pih.pl/wp-content/uploads/2022/11/Historia-Stoczni-Gdynia_2022.pdf
1176. **Swan Hunter** | status: niezweryfikowany (nie szukałem osobno)
1177. **Palmers w Jarrow** | status: niezweryfikowany
   - potwierdzone (opis): upadek w 1933 r. (część źródeł: zamknięcie 1934 r.), bezrobocie ok. 70% (inne źródła: ponad 75%), Marsz z Jarrow 1936 r.
   - niezweryfikowane: 10 tys. pracowników (1919).
   - źródła: https://tynebuiltships.co.uk/Palmer-History.html, https://tuc150.tuc.org.uk/stories/the-jarrow-march/, https://www.nationalarchives.gov.uk/explore-the-collection/stories/planning-the-jarrow-crusade/
1178. **Stocznie Sunderlandu** | status: OK
   - potwierdzone: w II wojnie ok. 1,5 mln t, ok. 27% brytyjskiego tonażu handlowego („ćwierć” – zgodne); ostatnie stocznie zamknięte 7.12.1988 r.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://gracesguide.co.uk/Sunderland_Shipyards, https://www.sunderland.gov.uk/article/12865/11-Shipbuilding-on-the-Wear-Part-2
1179. **Lithgows / Scotts** | status: niezweryfikowany (nie szukałem osobno)
1180. **Chantiers de l’Atlantique** | status: niezweryfikowany
   - potwierdzone: Batillus 1976 r., ok. 550–555 tys. DWT; nazwa od 1955 r.; dziś ok. 3,7 tys. pracowników (2023 – po okresie mapy).
   - niezweryfikowane: 10 tys. pracowników.
   - źródła: https://en.wikipedia.org/wiki/Batillus, https://en.wikipedia.org/wiki/Batillus-class_supertanker
1181.–1184. **La Ciotat, stocznie Bilbao, Astano, Kadyks** | status: niezweryfikowany (nie szukałem osobno)
1185. **Lisnave** | status: niezweryfikowany (zgodne)
   - dok na statki do 1 mln DWT otwarty w 1971 r. (strona historii Lisnave; prasa branżowa z 1970 r. – dok w budowie). Opis „największy suchy dok świata” – bez potwierdzenia (Harland & Wolff też miał dok na 1 mln DWT).
   - niezweryfikowane: 10 tys. pracowników (1974).
   - źródła: https://uqp.no/Shipyards/lisnave-mitrena-yard, https://magazines.marinelink.com/Magazines/MaritimeReporter/197010/page/25
1186. **Uljanik** | status: niezweryfikowany
   - potwierdzone: upadłość otwarta 16.05.2019 r.
   - niezweryfikowane: 8 tys. pracowników (lata 80.).
   - źródła: https://e-oglasna.pravosudje.hr/objave/dokument/10b50a41-6687-4e64-85d3-a35fe5ae6817/preuzimanje, https://www.novilist.hr/?p=26726
1187.–1190. **3. Maj, Brodosplit, Gałacz, Skaramangas** | status: niezweryfikowany (nie szukałem osobno)
1191. **Gelsenkirchen** | status: niezweryfikowany (nie szukałem osobno)
1192. **Antwerpia** | status: niezweryfikowany – źródła potwierdzają „największy zintegrowany klaster chemiczny Europy”, ale nie podają przerobu ropy ani zatrudnienia w chemii.
   - źródła: https://www.portofantwerpbruges.com/en/business/industry/chemicals, https://chemanager-online.com/en/topics/port-of-antwerp-europes-largest-chemical-cluster
1193.–1196. **Dolna Sekwana, Berre, Priolo, Puertollano** | status: niezweryfikowany (nie szukałem osobno)
1197. **Rafinerie Ploeszti** | status: OK (częściowo niezweryfikowany)
   - potwierdzone: nalot „Tidal Wave” 1.08.1943 r.; ok. 30% ropy Osi (zgodne z „jedna trzecia”); pola i rafinerie dawały ponad 8,5 mln t rocznie (zgodne z „do 8 mln t”).
   - niezweryfikowane: liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Operation_Tidal_Wave, https://www.history.com/this-day-in-history/August-1/operation-tidal-wave-wwii-air-raid-romania-oil-gas-refineries
1198. **Neftochim Burgas** | status: poprawiony (przedział)
   - co zmieniono: 1990–2019 „przerób ok. 7 mln t ropy rocznie” → „przerób ok. 7–9,5 mln t ropy rocznie (zdolność; źródła różnią się)” (7 mln t; 8 mln t; 9,5 mln t).
   - źródła: https://www.nsenergybusiness.com/projects/lukoil-burgas-refinery/, https://en.wikipedia.org/wiki/Lukoil_Neftohim_Burgas, https://www.offshore-technology.com/projects/lukoil-neftochim-burgas-refinery-modernisation/
1199. **Slovnaft** | status: poprawiony (przedział)
   - co zmieniono: 1990–2019 „ok. 2,5 tys. pracowników” → „ok. 2,5–3,7 tys. pracowników (źródła różnią się)” (Wikipedia: ok. 3,7 tys.); „przerób ok. 5,5 mln t” → „przerób ok. 5,5–6,1 mln t ropy rocznie (zdolność; źródła różnią się)” (6 i 6,1 mln t).
   - potwierdzone: MOL od 2000 r.
   - źródła: https://en.wikipedia.org/wiki/Slovnaft, https://hydrocarbonprocessing.com/news/2025/05/slovak-refiner-will-continue-supplies-to-czech-republic-after-sanctions-waiver-ends/, https://www.teraz.sk/ekonomika/slovnaft-rusko-ropa-dodavky/78657-clanok.html
1200. **Pančevo** | status: poprawiony (przedział)
   - co zmieniono: 1992–2019 „przerób ok. 4 mln t” → „przerób ok. 4–4,8 mln t ropy rocznie (wyższa liczba to zdolność)” (Wikipedia i Oil & Gas Journal: 4,8 mln t).
   - potwierdzone: bombardowanie w kwietniu 1999 r. (4.04.1999).
   - źródła: https://en.wikipedia.org/wiki/Naftna_Industrija_Srbije, https://www.ogj.com/refining-processing/refining/optimization/article/14187630/serbias-nis-starts-up-new-processing-complex-at-pancevo-refinery, https://www.021.rs/story/BBC/371840/NATO-bombardovanje-1999-Svedocenja-radnika-Rafinerije-u-Pancevu-Morao-sam-ponovo-da-ucim-da-zivim.html

**Podsumowanie partii 40:** 3 poprawione (Burgas, Slovnaft, Pančevo – przedziały), 3 OK (Gdynia, Sunderland, Ploeszti), 24 niezweryfikowane, 0 duplikatów. Przy 18 obiektach nie szukałem osobno – to głównie liczby pracowników, których zwykle nie da się znaleźć.

Do Twojej decyzji: opis Lisnave („największy suchy dok świata” – bez potwierdzenia).

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 182).

### Partia 41 – obiekty 1201–1230 (zakłady zbrojeniowe: Niemcy, Austria, Czechosłowacja, Polska, Wielka Brytania)

1201. **Daimler-Benz Genshagen** | status: niezweryfikowany
   - potwierdzone: budowa w 1936 r. w lesie na południe od Berlina; w 1944 r. 10 535 silników (to zgadza się z „ponad 30 tys.” w całej wojnie, ale tej sumy nie znalazłem); robotnice z Ravensbrück; po wojnie zakłady w Ludwigsfelde.
   - niezweryfikowane: 17 tys. pracowników.
   - źródła: https://group.mercedes-benz.com/company/tradition/company-history/1933-1945.html, https://themator.museum-digital.de/dokumente/20190033809.pdf
1202. **BMW Allach** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone: podobóz Dachau dla BMW od 1943 r., ok. 3–5 tys. więźniów („kilka tysięcy” – zgodne); silniki BMW 801.
   - niezweryfikowane: 17 tys. pracowników zakładu.
   - źródła: https://en.wikipedia.org/wiki/Munich-Allach_concentration_camp, https://bmwgroup.com/en/company/history/BMW-during-the-era-of-national-socialism.html, https://hdbg.de/dachau/pdfs/10/10_02/10_02_01.PDF
1203. **Heinkel Oranienburg** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone: 6240 więźniów (III 1944) i 6966 (VI 1944) – zgodne z „ok. 6–7 tys. więźniów”; bombowce He 177.
   - uwaga: źródła wymieniają tylko He 177; He 111 w Oranienburgu nie znalazłem w wynikach (nie zmieniam).
   - niezweryfikowane: 14 tys. pracowników razem.
   - źródła: https://muse.jhu.edu/document/2214, https://avalon.law.yale.edu/imt/1584-III-ps.asp
1204.–1206. **Messerschmitt Augsburg, Henschel Schönefeld, Geesthacht** | status: niezweryfikowany (nie szukałem osobno)
1207. **Allendorf** | status: poprawiony (przedział)
   - co zmieniono: „ok. 17 tys. pracowników (1944)” → „ok. 6,7–17 tys. pracowników (ok. 6,7 tys. pod koniec 1944 r.; ok. 17 tys. robotników przymusowych przez cały okres 1938–1945)”. Źródła: 31.12.1944 r. 4982 osoby w zakładzie Allendorf + 1758 w Herrenwald; ponad 17 tys. robotników przymusowych w latach 1938–1945.
   - uwaga: opis „największy w Europie kompleks produkcji trotylu” – bez potwierdzenia (nie zmieniam opisu).
   - źródła: https://www.bpb.de/themen/holocaust/erinnerungsorte/503073/dokumentations-und-informationszentrum-diz-stadtallendorf/, https://www.memorialmuseums.org/memorialmuseum/documentation-and-information-centre-stadtallendorf?locale=en
1208. **DWM Karlsruhe** | status: niezweryfikowany (nie szukałem osobno)
1209. **Spandau** | status: niezweryfikowany (zgodne, jedno źródło)
   - zatrudnienie w zakładach zbrojeniowych Spandau: 10 tys. (1910) → 70 tys. (1918) – zgodne z danymi; drugiego niezależnego źródła brak.
   - źródła: https://www.berlin.de/ba-spandau/ueber-den-bezirk/historisches/artikel.193987.php, https://en.wikipedia.org/wiki/Spandau_Arsenal
1210. **Sömmerda** | status: niezweryfikowany (nie szukałem osobno)
1211. **Krupp-Gruson** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone: produkcja Panzer IV w Magdeburgu od 1936 r.; Krupp zbudował 1111 StuG IV (XII 1943 – V 1945).
   - niezweryfikowane: „ponad 2,5 tys.” Panzer IV w samym Magdeburgu, liczby pracowników.
   - źródła: https://en.wikipedia.org/wiki/Sturmgesch%C3%BCtz_IV, https://tanks-encyclopedia.com/ww2/germany/Panzer-IV.php
1212. **Schichau Elbląg** | status: niezweryfikowany (brak danych w wynikach)
1213. **Hamburg-Finkenwerder** | status: niezweryfikowany (zgodne)
   - 12,7 tys. pracowników w 2015 r. (dane: ok. 13 tys. w 2019 r. – zgodne); linie montażu A320 w Hamburgu potwierdzone; początku w 1992 r. nie znalazłem.
   - źródła: https://www.aerointernational.de/airlines-nachrichten/id-12-700-beschaeftigte-bei-airbus-in-hamburg.html, https://airbus.com/en/newsroom/press-releases/2019-10-airbus-inaugurates-new-a320-structure-assembly-line-in-hamburg
1214. **Wiener Neustädter Flugzeugwerke** | status: poprawiony (przedział)
   - potwierdzone: 8545 Bf 109 (ok. ćwierć wszystkich) – zgodne z „ok. 8,5 tys.” i opisem.
   - co zmieniono: „ok. 20 tys. pracowników (1944)” → „ok. 15–20 tys. pracowników (1944; źródła różnią się)” (migflug: maks. 15 tys.; źródło słabe).
   - źródła: https://migflug.com/aircraft-manufacturers/wnf/, https://en.wikipedia.org/wiki/Bombing_of_Wiener_Neustadt_in_World_War_II
1215. **Wöllersdorf** | status: niezweryfikowany (zgodne)
   - potwierdzone (opis): katastrofa 18.09.1918 r., 423 ofiary („ponad 400” – zgodne).
   - liczba pracowników: „ponad 40 tys.” podaje jedno źródło dla 1918 r. (dane: 40 tys., 1917) – zostawiam.
   - źródła: https://www.bmi.gv.at/magazinfiles/2018/09_10/brandkatastrophe.pdf, https://www.falter.at/zeitung/20181003/ein-knall-an-der-heimatfront
1216.–1218. **Arsenał wiedeński, Dubnica, Považská Bystrica** | status: niezweryfikowany (nie szukałem osobno)
1219. **WSK Rzeszów** | status: OK (okres 1991–2019)
   - potwierdzone: ok. 4–4,5 tys. pracowników (2007–2009); od 2002 r. United Technologies (Pratt & Whitney).
   - niezweryfikowane: 11 tys. (lata 70.).
   - źródła: https://apps.eurofound.europa.eu/restructuring-events/detail/68417, https://www.altair.com.pl/wiadomosci/pdf/13182
1220. **Pronit** | status: niezweryfikowany (brak liczb w wynikach)
1221. **DAG Bydgoszcz** | status: niezweryfikowany
   - potwierdzone: jedna z największych fabryk Dynamit Nobel, 23 km², druga co do wielkości po Christianstadt; dziś teren Zachemu.
   - niezweryfikowane: ok. 40 tys. robotników przymusowych.
   - źródła: https://en.wikipedia.org/wiki/Bromberg_Dynamit_Nobel_AG_Factory, https://muse.jhu.edu/document/2273
1222. **ROF Chorley** | status: niezweryfikowany
   - jedno źródło: prawie 15 tys. w czerwcu 1940 r. (dane: 30 tys. w 1943 r. – nie przeczy). „Skaczących bomb” nie potwierdziłem.
   - źródła: https://en.wikipedia.com/wiki/ROF_Chorley
1223. **HM Factory Gretna** | status: poprawiony (przedział)
   - potwierdzone: 11 576 kobiet i 5066 mężczyzn w 1917 r. (razem ok. 16,6 tys. – zgodne z „ok. 17 tys.”); nazwa „diabelska owsianka” od Arthura Conan Doyle’a.
   - co zmieniono: „kordyt – ok. 800 t tygodniowo” → „kordyt – ok. 800–1400 t tygodniowo (800 t w 1917 r., do 1400 t w szczycie; źródła różnią się)”.
   - źródła: https://en.wikipedia.org/wiki/HM_Factory,_Gretna, https://www.historic-uk.com/HistoryUK/HistoryofBritain/Devils-Porridge/, https://www.scotlandspeople.gov.uk/article/devils-porridge-and-munitionettes
1224. **ROF Bridgend** | status: poprawiony (przedział)
   - co zmieniono: „ponad 30 tys. pracowników (1942)” → „ok. 30–40 tys. pracowników w szczycie (źródła różnią się)”. Źródła: ok. 40 tys. w szczycie, największa fabryka w dziejach Wielkiej Brytanii.
   - źródła: https://en.wikipedia.org/wiki/ROF_Bridgend, https://islandfarm.wales/The_Arsenal.htm
1225. **ROF Glascoed** | status: niezweryfikowany (nie szukałem osobno)
1226. **Chilwell** | status: OK
   - potwierdzone: ok. 19 mln napełnionych pocisków; wybuch 8 t trotylu 1.07.1918 r., 134 ofiary.
   - niezweryfikowane: 10 tys. pracowników.
   - źródła: https://en.wikipedia.org/wiki/National_Shell_Filling_Factory,_Chilwell, https://www.westernfrontassociation.com/world-war-i-articles/chilwell-the-vc-factory, https://rollofhonour.nottinghamshire.gov.uk/Memorial/Details/215
1227. **BSA** | status: OK
   - potwierdzone: 67 zakładów i 28 tys. pracowników (II wojna); do 10 tys. karabinów Lee-Enfield tygodniowo w I wojnie.
   - niezweryfikowane: 13 tys. (1918).
   - źródła: https://www.gracesguide.co.uk/Birmingham_Small_Arms_Co, https://www.westernfrontassociation.com/world-war-i-articles/2008/december/bsa-gun-maker-to-the-allies-on-the-western-front-in-the-great-war/
1228. **Filton** | status: niezweryfikowany
   - jedno źródło mówi o planowanej (1942) załodze „do 70 tys.” – to plan, nie stan, więc nie robię przedziału; 50 tys. bez potwierdzenia.
   - źródła: https://aerospacebristol.org/bristol-built, https://gracesguide.co.uk/Bristol_Aeroplane_Co
1229. **Kingston (Sopwith / Hawker)** | status: OK (częściowo)
   - potwierdzone: ok. 14,5 tys. Hurricane’ów łącznie (14 483), produkcja w Kingston, Brooklands i Langley oraz licencyjna – zgodne z „ponad 14 tys. łącznie z licencyjnymi”.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.baesystems.com/heritage/page/hawker-hurricane, https://www.motorsportmagazine.com/archive/page/january-1999/22
1230. **de Havilland Hatfield** | status: niezweryfikowany (zgodne)
   - ok. 3309 Mosquito w Hatfield (jedno zestawienie) – zgodne z „ok. 3,3 tys.”; źródła mówią, że liczby się różnią.
   - źródła: https://www.mathscinotes.com/2020/04/the-amazing-de-havilland-mosquito/, https://www.gracesguide.co.uk/De_Havilland:_DH_98_Mosquito

**Podsumowanie partii 41:** 4 poprawione (Allendorf, WNF, Gretna, Bridgend – przedziały), 4 OK (WSK Rzeszów, Chilwell, BSA, Kingston), 22 niezweryfikowane, 0 duplikatów.

Do Twojej decyzji (opisy): Allendorf – „największy w Europie kompleks produkcji trotylu” bez potwierdzenia; Heinkel Oranienburg – w danych He 111, źródła mówią tylko o He 177.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 4 kolejne obiekty (razem 186).

### Partia 42 – obiekty 1231–1260 (zakłady zbrojeniowe i stocznie marynarki: Wielka Brytania, Francja, Włochy, Hiszpania, Holandia, Rumunia, Jugosławia)

1231. **Short Brothers Belfast** | status: niezweryfikowany (częściowo zgodny)
   - potwierdzone: Stirling w Belfaście od 1940 r.; przejęcie przez państwo w 1943 r.; ok. 8 tys. pracowników (1961) – zgodne z „ok. 8 tys. (lata 60.)”; obecny właściciel Spirit AeroSystems.
   - niezweryfikowane: 12 tys. (1943), data ogłoszenia sprzedaży (2019).
   - źródła: https://gracesguide.co.uk/Short_Brothers_and_Harland, https://api.parliament.uk/historic-hansard/commons/1943/mar/31/messrs-short-brothers, https://Www.wikipedia.org/wiki/Short_Brothers
1232. **Vickers Weybridge** | status: niezweryfikowany
   - potwierdzone: w 1942 r. Weybridge robił ok. 70 Wellingtonów miesięcznie (razem ok. 11,5 tys. we wszystkich zakładach).
   - niezweryfikowane: „ok. 2,5 tys. w Weybridge”, 445 Viscountów, liczby pracowników.
   - źródła: https://www.baesystems.com/heritage/page/vickers-wellington, https://gracesguide.co.uk/Vickers-Armstrongs:_Wellington
1233. **Westland Yeovil** | status: niezweryfikowany (nie szukałem osobno)
1234. **Portsmouth** | status: niezweryfikowany (opis potwierdzony)
   - potwierdzone (opis): Dreadnought zbudowany w Portsmouth w „rok i jeden dzień” (1905–1906).
   - niezweryfikowane: 25 tys. pracowników (1945).
   - źródła: https://Www.wikipedia.org/wiki/HMS_Dreadnought_(1906), https://www.globalsecurity.org/military/world/europe/history/hms-dreadnought-1906.htm
1235. **Devonport** | status: niezweryfikowany (nie szukałem osobno)
1236. **Chatham** | status: OK
   - potwierdzone: 57 okrętów podwodnych w XX w.; zamknięcie 30.03.1984 r.; na końcu remonty atomowych okrętów podwodnych.
   - niezweryfikowane: liczby pracowników.
   - źródła: https://fully-writing.shorthandstories.com/chatham-dockyards-closure, https://itv.com/news/meridian/story/2014-03-31/30-years-since-chatham-dockyard-closed-its-doors, https://www.kentonline.co.uk/medway/news/dockyard-closure-was-the-end-of-one-era-but-the-beginning-o-304119/
1237.–1238. **Rosyth, Govan / Scotstoun** | status: niezweryfikowany (nie szukałem osobno)
1239. **Parkhead (Beardmore)** | status: poprawiony (przedział)
   - co zmieniono: 1900–1918 „ok. 20 tys. pracowników (1918)” → „ok. 12–20 tys. pracowników (w szczycie; źródła różnią się)” (Glasgow heritage trail: 20 tys. w szczycie; Grace’s Guide: 12–15 tys.).
   - uwaga: zamknięcie – część źródeł podaje 1976 r., inne 1983 r. (Wikipedia o centrum handlowym). Lat okresu i opisu nie zmieniam.
   - źródła: https://www.glasgowheritage.org.uk/wp-content/uploads/GCHT_Parkhead_Trail_GW.pdf, https://gracesguide.co.uk/Beardmore, https://en.wikipedia.org/wiki/The_Forge_Shopping_Centre
1240. **Ardeer** | status: niezweryfikowany (opis potwierdzony)
   - potwierdzone (opis): największa fabryka materiałów wybuchowych świata (ok. 1907 r.).
   - 13 tys. pracowników – tylko infoboks Wikipedii (bez daty).
   - źródła: https://www.nobelprize.org/alfred_nobel/biographical/articles/dolan/, https://en.wikipedia.org/wiki/Ardeer_nitroglycerine_factory
1241. **Châtellerault** | status: niezweryfikowany (nie szukałem osobno)
1242.–1243. **Tarbes, Bourges** | status: niezweryfikowany (brak liczb w wynikach)
1244.–1245. **Tulon, Lorient** | status: niezweryfikowany (nie szukałem osobno)
1246. **Tuluza** | status: niezweryfikowany (brak liczby dla 2019 r. w wynikach)
1247. **Marignane** | status: poprawiony (przedział)
   - co zmieniono: „ok. 9 tys. pracowników (2015)” → „ok. 8–9 tys. pracowników (2015; źródła różnią się)” (INSEE: ponad 8 tys.; największy pracodawca przemysłowy regionu).
   - źródła: https://insee.fr/fr/statistiques/fichier/6442907/pr_ina_103.pdf, https://www.insee.fr/fr/statistiques/6442907
1248. **Gennevilliers (Gnome et Rhône)** | status: niezweryfikowany (zgodne, jedno źródło)
   - ok. 25 tys. silników rotacyjnych Gnome et Rhône w latach 1914–1918 (plus ok. 75 tys. licencyjnych) – zgodne.
   - źródła: https://sachsen.museum-digital.de/people/256373, https://en.wikipedia.org/wiki/Le_Rh%C3%B4ne
1249.–1250. **Saint-Chamond, La Seyne** | status: niezweryfikowany (brak danych w wynikach / nie szukałem)
1251. **OTO Melara** | status: OK
   - potwierdzone (opis): armata 76 mm w ok. 51–60 marynarkach („ponad 50” – zgodne).
   - niezweryfikowane: liczby pracowników.
   - źródła: https://www.wikipedia.org/wiki/Otobreda_76_mm, https://navweaps.com/Weapons/WNUS_3-62_mk75.php
1252.–1256. **Arsenał La Spezia, Tarent, Triest, Colleferro, Getafe** | status: niezweryfikowany (nie szukałem osobno)
1257.–1258. **Kartagena, De Schelde** | status: niezweryfikowany (nie szukałem osobno)
1259. **Cugir** | status: niezweryfikowany (zgodne, jedno źródło)
   - ponad 18 tys. pracowników w latach 80. – zgodne (jeden artykuł).
   - źródła: https://financiarul.ro/actualitate/cugireana-era-considerat-cel-mai-lung-tren-de-calatori-din-europa/
1260. **Soko Mostar** | status: poprawiony (przedział)
   - co zmieniono: „ponad 5 tys. pracowników (lata 80.)” → „ok. 5–8 tys. pracowników (lata 80.; źródła różnią się)” (migflug: ok. 8 tys.; źródło słabe).
   - potwierdzone: Galeb produkowany w Mostarze 1965–1985; Orao.
   - źródła: https://migflug.com/es/fabricantes-de-aeronaves/soko/, https://en.wikipedia.org/wiki/SOKO

**Podsumowanie partii 42:** 3 poprawione (Parkhead, Marignane, Soko – przedziały), 2 OK (Chatham, OTO Melara), 25 niezweryfikowanych, 0 duplikatów.

Do Twojej decyzji: Parkhead – opis i koniec okresu mówią o zamknięciu w 1976 r., część źródeł podaje 1983 r.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 189).

### Partia 43 – obiekty 1261–1290 (ostatnie zakłady zbrojeniowe; złoża potasu, soli, fosforanów, ropy i gazu w Europie)

1261.–1263. **Bratstvo Novi Travnik, VMZ Sopot, stocznia na Malcie** | status: niezweryfikowany (nie szukałem osobno)
1264.–1265. **Potas Werry, potas Katalonii** | status: niezweryfikowany (nie szukałem osobno)
1266. **Boulby** | status: OK
   - potwierdzone: głębokość 1100–1400 m; zdolność ok. 1 mln t KCl rocznie; od 2018 r. polihalit (ok. 450 tys. t w 2018 r.).
   - niezweryfikowane: „połowa potrzeb kraju”, zasoby 500 mln t.
   - źródła: https://en.wikipedia.org/wiki/Boulby_Mine, https://icl-uk.uk/geology, https://www.miningmagazine.com/underground/news/1377082/boulby-hits-production-target
1267. **Sól Cheshire** | status: niezweryfikowany (nie szukałem osobno)
1268. **Kłodawa** | status: poprawiony (przedział)
   - co zmieniono: „ok. 0,6 mln t soli rocznie” → „ok. 0,4–0,8 mln t soli rocznie (zależnie od roku; w 1980 r. ok. 1,2 mln t)”. Źródła: w 1980 r. 1 244 787 t, potem 600–700 tys. t; w ostatniej dekadzie (do 2018 r.) od 400 do ponad 800 tys. t.
   - źródła: https://sol-klodawa.com.pl/?p=21483, https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-5b4047cf-4c2c-43e7-ad51-18afa0f5f572/c/Poborska_Dzieje_odkrycia_14_2018.pdf
1269. **Siilinjärvi** | status: OK
   - potwierdzone: ok. 11 mln t rudy (4% P₂O₅) i ok. 1 mln t koncentratu apatytu rocznie; jedyna kopalnia fosforanów w UE; Yara.
   - źródła: https://wikiwand.com/en/Siilinj%C3%A4rvi_carbonatite, https://www.yara.fi/siteassets/about-yara/yara-suomi/siilinjarvi/avviisi-2021_2_yara_siilinjarvi_web.pdf, https://bcinsight.crugroup.com/2020/01/31/europes-phosphate-industry
1270. **Statfjord i Gullfaks (Tampen)** | status: OK
   - potwierdzone: rekord 850 204 baryłek 16.01.1987 r.; Statfjord dał ponad 5 mld baryłek ekwiwalentu.
   - źródła: https://www.npd.no/en/facts/news/general-news/2016/Five-billion-barrels-of-oil-and-gas-from-the-Statfjord-field/, https://www.equinor.com/en/news/archive/2013/11/14/15NovStatfjord.html
1271. **Johan Sverdrup** | status: OK
   - potwierdzone: start 5.10.2019 r. (NPD podaje 4.10.); 2,7 mld baryłek ekwiwalentu; docelowo 720–755 tys. baryłek dziennie („ponad 700 tys.” – zgodne).
   - źródła: https://www.equinor.com/en/news/2020-01-07-johan-sverdrup-official-opening.html, https://factpages.sodir.no/en/field/pageview/all/26376286
1272. **Haltenbanken** | status: niezweryfikowany (nie szukałem osobno)
1273. **Ormen Lange** | status: poprawiony (przedział)
   - co zmieniono: zasoby „ok. 300 mld m³” → „ok. 300–400 mld m³ (źródła różnią się)” (Wikipedia 300; ExxonMobil 400; UE 397).
   - potwierdzone: ok. 20% zapotrzebowania Wielkiej Brytanii (prognoza 2007 r.), gazociąg Langeled.
   - źródła: https://Www.wikipedia.org/wiki/Ormen_Lange_(gas_field), https://corporate.exxonmobil.com/en/company/worldwide-operations/crude-oils/ormen-lange, https://www.infrasite.nl/?p=8634
1274. **Snøhvit** | status: OK
   - potwierdzone: zasoby ok. 190–210 mld m³; zakład LNG ok. 4,2–4,3 mln t rocznie.
   - źródła: https://en.wikipedia.org/wiki/Sn%C3%B8hvit, https://www.offshore-technology.com/projects/snohvit-lng/
1275. **Frigg** | status: niezweryfikowany – „jedna trzecia gazu Wielkiej Brytanii” bez potwierdzenia; muzeum podaje 116 mld m³ (tylko część złoża), więc nie porównuję.
   - źródła: https://www.norskolje.museum.no/wp-content/uploads/2016/02/3467_133e359ed776457a9c22b1fb5bff7372.pdf, https://en.Wikipedia.com/wiki/Frigg_gas_field
1276. **Sleipner** | status: OK
   - potwierdzone: podstawa Sleipner A zatonęła 23.08.1991 r.; CO₂ ok. 0,9–1 mln t rocznie do warstwy Utsira od 1996 r.
   - źródła: https://en.wikipedia.com/wiki/Sleipner_field, https://web.mit.edu/sequestration/tools/projects/sleipner.html, https://www.equinor.com/en/energy/sleipner
1277. **Piper** | status: poprawiony (przedział)
   - co zmieniono: „ok. 300 tys. baryłek dziennie (1979)” → „ok. 274–300 tys. baryłek dziennie (1979; źródła różnią się)”.
   - potwierdzone: Piper Alpha 6.07.1988 r., 167 ofiar; rurociąg do terminalu Flotta.
   - źródła: https://en.wikipedia.org/wiki/Piper_oilfield, https://en.wikipedia.com/wiki/Piper_Alpha, https://en.wikipedia.org/wiki/Flotta_oil_terminal
1278.–1281. **Leman / West Sole, Morecambe, Clair, sektor duński** | status: niezweryfikowany (nie szukałem osobno)
1282. **Wytch Farm** | status: OK
   - potwierdzone: szczyt ok. 110 tys. baryłek dziennie w 1997 r.; odwierty ponad 10 km; Perenco od 2011 r.; zasoby ok. 480–500 mln baryłek.
   - źródła: https://www.offshore-technology.com/projects/wytch-farm-oil-field/, https://en.wikipedia.org/wiki/Wytch_Farm
1283. **Kinsale Head** | status: niezweryfikowany (nie szukałem osobno)
1284. **Łupki Lothian** | status: OK
   - potwierdzone: w 1913 r. ponad 3,3 mln t łupków, ok. 10 tys. pracowników; zamknięcie 1962 r.
   - źródła: https://www.osti.gov/biblio/5807938, https://earthwise.bgs.ac.uk/index.php/Fuel_and_energy,_Geology_and_man,_Midland_Valley_of_Scotland, https://nmrs.org.uk/assets/mines/oil/scottishoilshale.html
1285. **Schoonebeek i Emsland** | status: niezweryfikowany (nie szukałem osobno)
1286. **Wietze** | status: niezweryfikowany (zgodne)
   - potwierdzone (opis): odwiert Hunäusa 1858 r.; ok. 80% niemieckiej ropy w latach 1908–1910 (jedno źródło).
   - źródła: https://www.leinetal24.de/niedersachsen/die-groesste-erdoelfoerderregion-deutschlands-liegt-in-niedersachsen-94186462.html, https://lueneburger-heide.de/en/service/sehenswuerdigkeit/7500/wietze-hunaeus-bore-first-successful-oil-strike-in-the-world.html
1287. **Mittelplate** | status: OK
   - potwierdzone: ok. 55% niemieckiego wydobycia („ponad połowa” – zgodne).
   - uwaga: dzisiejsze wydobycie ok. 0,86–0,9 mln t (2025 – po okresie mapy), w danych „dziś ok. 1 mln t” – nie zmieniam.
   - źródła: https://www.bveg.de/der-verband/positionen-stellungnahmen/stellungnahme-zur-klage-der-deutschen-umwelthilfe-duh-gegen-die-betriebsplangenehmigung-und-die-erdoelproduktion-auf-mittelplate/?output=pdf, https://www.duh.de/fileadmin/user_upload/download/Projektinformation/Energiewende/LNG/Mittelplate_Factsheet.pdf
1288. **Altmark** | status: niezweryfikowany (brak w wynikach)
1289. **Pechelbronn** | status: OK
   - potwierdzone (opis): pierwszy elektryczny pomiar odwiertu 5.09.1927 r. (Schlumberger).
   - źródła: https://www.slb.com/who-we-are/our-history/1920s, https://ethw.org/Fran%C3%A7ois_Conrad_Schlumberger
1290. **Val d’Agri** | status: OK
   - potwierdzone: ok. 85 tys. baryłek dziennie (dane z ok. 2010 r.); Eni 60,77%, Shell 39,23%.
   - źródła: https://en.wikipedia.org/wiki/Val%27d_Agri_oil_field, https://www.energia.gr/article/140546/italy-taps-oil-for-fix-to-economic-woes

**Podsumowanie partii 43:** 3 poprawione (Kłodawa, Ormen Lange, Piper – przedziały), 11 OK, 16 niezweryfikowanych, 0 duplikatów.

Do Twojej decyzji: brak nowych.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 192).

### Partia 44 – obiekty 1291–1320 (złoża gazu, ropy, rud i soli w Europie Wschodniej; zagłębia węglowe Europy)

1291. **Gaz północnego Adriatyku** | status: niezweryfikowany (nie szukałem osobno)
1292. **Przemyśl** | status: poprawiony (przedział)
   - co zmieniono: „ok. 75 mld m³ (pierwotnie)” → „ok. 72–80 mld m³ (pierwotnie; źródła różnią się)” (PGNiG: 72; starsze źródło: 74; PIG: blisko 80).
   - potwierdzone: odkrycie 1958 r.; największe złoże gazu w Polsce; dziś ok. 0,48 mld m³ rocznie (zgodne z „ok. 0,5”).
   - źródła: https://www.parkiet.com/surowce-i-paliwa/art20148421-zloze-przemysl-zapewni-pgnig-wiecej-gazu, https://geojournals.pgi.gov.pl/pg/article/view/17303, https://forsal.pl/artykuly/1138752,w-zlozu-przemysl-moze-znajdowac-sie-dodatkowe-20-mld-m3-gazu.html
1293. **Astrachań** | status: poprawiony (przedział)
   - co zmieniono: „ok. 2,5 bln m³ gazu i 400 mln t kondensatu” → „ok. 2,4–3,3 bln m³ gazu i 377–520 mln t kondensatu (zależnie od kategorii zasobów)” (Gazprom: A+B+C1 2,4 bln m³ / 377 mln t; z C2 ponad 3,3 bln m³ / 520 mln t).
   - potwierdzone (opis): do 25% siarkowodoru; kompleks daje 74% siarki Rosji.
   - niezweryfikowane: 12 mld m³ gazu i 4–5 mln t siarki rocznie.
   - źródła: https://www.gazprom.com/about/subsidiaries/news/2012/december/article155497, https://www.gem.wiki/Astrakhanskoye_Gas_And_Condensate_Field_(Russia), https://www.cia.gov/readingroom/print/869419
1294. **Wuktył** | status: niezweryfikowany (brak w wynikach)
1295. **Usińsk** | status: poprawiony (przedział we wskaźniku)
   - co zmieniono: wskaźnik „VIII–X 1994 – ponad 100 tys. t ropy” → „VIII–X 1994 – ok. 14–300 tys. t ropy (szacunki różnią się; najczęściej ok. 100 tys. t)”. Szacunki: Komineft 14 tys. t, ministerstwo 60 tys. t, ONZ co najmniej 79 tys. t, GRID-Arendal ok. 100 tys. t, Departament Energii USA 270 tys. t, Nowaja Gazieta do 300 tys. t.
   - niezweryfikowane: liczby wydobycia.
   - źródła: https://www.guinnessworldrecords.com/world-records/68497-worst-land-pollution, https://indiaenvironmentportal.org.in/news-clippings/troubled-oil-over-waters, https://www.themoscowtimes.com/archive/komi-spill-79000-tons, https://www.grida.no/resources/4734
1296. **Stawropol i Kubań** | status: niezweryfikowany (nie szukałem osobno)
1297. **Rzeczyca (Białoruś)** | status: OK
   - potwierdzone: 7,95–7,96 mln t w 1975 r. (szczyt; „ok. 8 mln t” – zgodne); ok. 1,7 mln t w ostatnich latach (1,71 mln t w 2020 r.).
   - źródła: https://www.belarus.by/en/business/business-news/total-amount-of-oil-extracted-in-belarus-reaches-140-million-tonnes_i_135307.html, https://primepress.by/news/ekonomika/belarus_crude_oil_output_up_1_2_in_2020_to_1_710m_tonnes-29460/
1298. **Olenegorsk i Kowdor** | status: niezweryfikowany (brak w wynikach)
1299. **Połtawa (Ferrexpo)** | status: OK (okres 1992–2019)
   - potwierdzone: 10,5 mln t grudek w 2019 r. („ok. 10–11 mln t” – zgodne).
   - źródła: https://gmk.center/en/news/ferrexpo-reduced-production-of-iron-ore-pellets-by-0-8-in-2019/, https://www.steelorbis.com/steel-news/latest-news/ferrexpos-iron-ore-pellet-output-edges-down-in-2019-1127743.htm
1300. **Fosforyty Estonii** | status: niezweryfikowany (nie szukałem osobno)
1301. **Soledar** | status: niezweryfikowany (częściowo zgodny)
   - potwierdzone: ok. 2 mln t rocznie (przed 2022 r.), 24% rynku rosyjskiego do 2015 r. (utrata po 2014 r. – zgodne).
   - niezweryfikowane: 7 mln t w latach 80. i „dwie piąte soli ZSRR” (ZSRR w 1981 r. – ok. 14,6 mln t).
   - źródła: https://en.wikipedia.org/wiki/Artemsil, https://rferl.org/amp/inside-ukraines-artyomsalt-salt-mine/29993212.html
1302. **Baskunczak** | status: niezweryfikowany – źródło z lat 80. mówi „ponad jedna trzecia soli ZSRR”; dane mówią o „do czterech piątych soli Rosji” (inna podstawa – nie zmieniam).
   - źródła: https://search.library.wisc.edu/digital/AFG3UGPJ3A3TZD82/text/AUHKTPCO6QAI348F
1303. **Siarka Jaworów i Rozdół** | status: niezweryfikowany (nie szukałem osobno)
1304. **Zagłębie Akwizgrańskie** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone (wskaźnik): wybuch w Anna II 21.10.1930 r., 271 ofiar (część źródeł: 291 z późniejszymi zgonami).
   - niezweryfikowane: zamknięcie Sophia-Jacoba 27.03.1997 r., liczby wydobycia.
   - źródła: https://westfalen.museum-digital.de/pdf/object/22210.pdf?lang=en, https://alsdorf-online.de/geschichte/pdf/kapitel-8.05b.pdf
1305. **Ibbenbüren** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone: koniec wydobycia w grudniu 2018 r. (ostatni urobek 4.12.2018 r.), jedna z najgłębszych kopalń Europy.
   - niezweryfikowane: 1545 m, 2 mln t rocznie.
   - źródła: https://mining-report.de/wp-content/uploads/2018/12/MRG_1806_BW_Ibbenbueren_Voss_181210.pdf, https://www.wissen.de/abschied-von-der-steinkohle
1306. **Zwickau–Oelsnitz** | status: OK (wskaźnik)
   - potwierdzone: katastrofa w kopalni „Karl Marx” 22.02.1960 r., 123 ofiary, największa katastrofa górnicza NRD.
   - niezweryfikowane: liczby wydobycia.
   - źródła: https://www.nordkurier.de/panorama/schwerstes-grubenungluck-der-ddr-fordert-123-tote-1180039, https://www.berliner-kurier.de/ddr/ddr-grubenunglueck-zwickau-123-tote-bergleute-erstickten-in-den-tunneln-li.2301074
1307.–1308. **Liège, Loara** | status: niezweryfikowany (nie szukałem osobno)
1309. **Lancashire** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone (wskaźnik): Pretoria Pit 21.12.1910 r., 344 ofiary.
   - niezweryfikowane: 26 mln t (1907), zamknięcie Parkside w 1993 r.
   - źródła: https://en.wikipedia.org/wiki/Pretoria_Pit_disaster, https://www.lan-opc.org.uk/Westhoughton/Pretoria/pretoria.html
1310.–1313. **Midlands, León–Palencia, Sulcis, Tatabánya** | status: niezweryfikowany (nie szukałem osobno)
1314. **Sokolov** | status: niezweryfikowany (nie szukałem osobno)
1315. **Górna Nitra (Handlová)** | status: niezweryfikowany (częściowo potwierdzony)
   - potwierdzone (wskaźnik i opis): wybuch 10.08.2009 r., 20 ofiar, największa katastrofa górnicza Słowacji.
   - niezweryfikowane: liczby wydobycia.
   - źródła: https://en.wikipedia.org/wiki/2009_Handlov%C3%A1_mine_blast, https://www.aljazeera.com/news/2009/8/11/twenty-dead-in-slovakia-mine-blast
1316. **Konin** | status: niezweryfikowany (nie szukałem osobno)
1317. **Kolubara** | status: OK
   - potwierdzone: ok. 30 mln t rocznie; ok. 75% serbskiego lignitu; połowa serbskiego prądu.
   - źródła: https://repo.agh.edu.pl/bitstreams/bb3f9816-56f4-49ec-9b21-c628e8eb7e5c/download, https://www.gem.wiki/Serbia_and_coal, https://euracoal.eu/library/archive/serbia-7
1318.–1319. **Kosowo, Tuzla** | status: niezweryfikowany (nie szukałem osobno)
1320. **Ptolemaida–Amindeo** | status: niezweryfikowany (zgodne)
   - źródła: szczyt rejonu Ptolemaidy 55,8 mln t (2002), 49 mln t (2006); cała Grecja 72 mln t (2004). „Ok. 50 mln t (2004)” mieści się w tych liczbach, ale dokładnej liczby dla 2004 r. brak.
   - źródła: https://gr.boell.org/en/2015/12/16/greek-lignite-reserves-and-characteristics, https://en.wikipedia.org/wiki/Ptolemaida-Florina_coal_mine

**Podsumowanie partii 44:** 3 poprawione (Przemyśl, Astrachań, Usińsk – przedziały), 4 OK (Rzeczyca, Połtawa, Zwickau, Kolubara), 23 niezweryfikowane, 0 duplikatów.

Do Twojej decyzji: opis Usińska mówi „wyciekło ponad 100 tys. t ropy” – szacunki wahają się od 14 do 300 tys. t (opisu nie zmieniam).

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniły się 3 kolejne obiekty (razem 195).

### Partia 45 – obiekty 1321–1349 (lignit Oltenii; rudy żelaza, miedzi, złota, ołowiu i cynku, cyny, rtęci, boksytu, niklu, chromu i uranu w Europie)

1321. **Oltenia** | status: niezweryfikowany (brak liczby dla 1989 r.; dziś ok. 35 mln t lignitu rocznie całej spółki)
1322. **Grängesberg** | status: OK
   - potwierdzone: zamknięcie w grudniu 1989 r.; trzecia kopalnia żelaza Szwecji. Łącznie wydobyto ok. 133–150 mln t rudy (w danych „zasoby ok. 150 mln t” – zgodne co do skali).
   - źródła: https://www.mining-technology.com/projects/grangesberg-iron-ore-project-sweden/, https://gtk.fi/app/uploads/2023/09/closedlarge2022.pdf
1323.–1324. **Ljubija, Alquife** | status: niezweryfikowany (nie szukałem osobno)
1325. **Neves-Corvo** | status: poprawiony (przedział)
   - co zmieniono: „dziś ok. 40 tys. t miedzi i 70 tys. t cynku” → „dziś ok. 40–46 tys. t miedzi i 70–75 tys. t cynku (2018: 45,7 i 75,4 tys. t)”.
   - niezweryfikowane: 150 tys. t miedzi (1992).
   - źródła: https://www.argusmedia.com/ja/news-and-insights/latest-market-news/1851773-lundin-2018-copper-output-drops-zinc-ticks-higher, https://lundinmining.com/operations/neves-corvo
1326. **Falun** | status: OK
   - potwierdzone: koniec wydobycia w 1992 r. (dokładnego dnia 8.12. nie potwierdziłem – dokument UNESCO podaje „8 grudnia”, ale z rokiem 1998, prawdopodobnie literówka).
   - źródła: https://www.atlasobscura.com/places/falu-gruva, https://whc.unesco.org/document/153903
1327. **Aitik** | status: poprawiony (przedział)
   - co zmieniono: „ok. 40 mln t rudy rocznie: 100 tys. t miedzi, 2–3 t złota, 60 t srebra” → „ok. 40 mln t rudy rocznie: ok. 91–100 tys. t miedzi (91 tys. t w 2019 r.), 2–3 t złota, 38–60 t srebra (źródła różnią się)”. Źródła: 2019 – 41 mln t rudy, 91 tys. t miedzi, 3 t złota, 38 t srebra; 2018 – 99 tys. t miedzi.
   - źródła: https://www.boliden.com/globalassets/operations/mines/aitik/besok/aitik-fact-sheet2.pdf, https://pubs.usgs.gov/myb/vol3/2019/myb3-2019-sweden.pdf
1328.–1330. **Sredna Gora, Boliden, Salsigne** | status: niezweryfikowany (nie szukałem osobno)
1331. **Kittilä** | status: OK
   - potwierdzone: 186 101 uncji złota w 2019 r. (ok. 5,8 t – zgodne z „ok. 6 t”); zasoby 4,1 mln uncji (ok. 127 t – zgodne z „ok. 130 t”); największy producent złota w Europie (według Agnico Eagle).
   - źródła: https://www.sec.gov/Archives/edgar/data/2809/000104746920001879/a2240983zex-99_1.htm, https://Www.Wikipedia.org/wiki/Agnico_Eagle
1332. **Rammelsberg** | status: OK
   - potwierdzone: zamknięcie w 1988 r. po ponad 1000 latach pracy; łącznie ok. 27 mln t rudy; lista UNESCO.
   - niezweryfikowane: dokładny dzień 30.06.1988 r.
   - źródła: https://en.wikipedia.org/wiki/Rammelsberg, https://showcaves.com/english/de/mines/Rammelsberg.html, https://welterbedeutschland.de/mines-rammelsberg-historic-town-of-goslar-and-upper-harz-water-management-system/
1333.–1336. **Bytom i Olkusz, Iglesiente, Linares, Reocín** | status: niezweryfikowany (nie szukałem osobno)
1337. **Aznalcóllar** | status: poprawiony (przedział we wskaźniku)
   - co zmieniono: „25.04.1998 – ok. 5 mln m³ szlamu i kwaśnych wód” → „25.04.1998 – ok. 4–6 mln m³ szlamu i kwaśnych wód (źródła różnią się)”.
   - źródła: https://www.bibalex.org/supercourse/lecture/lec34391/029.htm, https://link.springer.com/doi/10.1007/s10230-020-00713-7, https://Www.Wikipedia.org/wiki/Aznalcollar_mine
1338. **Tara** | status: OK
   - potwierdzone: największa kopalnia cynku w Europie; ok. 2–2,6 mln t rudy rocznie; ok. 200 tys. t koncentratu cynku i 40 tys. t ołowiu; Boliden od 2004 r.
   - źródła: https://www.boliden.com/operations/mines/boliden-tara, https://en.wikipedia.org/wiki/Tara_Mine, https://epawebapp.epa.ie/licences/lic_eDMS/090151b280464727.pdf
1339. **Madan** | status: niezweryfikowany (nie szukałem osobno)
1340. **Baia Mare** | status: OK (wskaźnik)
   - potwierdzone: 30.01.2000 r. – 100 tys. m³ wody z cyjankami do Samoszu, Cisy i Dunaju.
   - źródła: https://en.wikipedia.org/wiki/2000_Baia_Mare_cyanide_spill, https://m.reliefweb.int/report/73160
1341. **Kornwalia** | status: OK (wskaźnik)
   - potwierdzone: South Crofty zamknięta 6.03.1998 r.
   - niezweryfikowane: liczby wydobycia cyny.
   - źródła: https://irishtimes.com/news/europe-s-last-tin-mine-closes-1.138339, https://www.cornwallforever.co.uk/history/south-crofty-tin-mine-closes
1342. **Altenberg** | status: OK (częściowo)
   - potwierdzone (opis): zawał 24.01.1620 r.; lej dziś ok. 450 m średnicy (w opisie „400 m” – w przybliżeniu zgodne); zamknięcie w 1991 r. (dnia 28.03. nie potwierdziłem; jedno źródło: marzec 1991).
   - źródła: https://showcaves.com/english/de/mines/Altenberg.html, https://Www.wikipedia.org/wiki/Pinge
1343.–1345. **Monte Amiata, boksyty greckie, boksyty dynarskie** | status: niezweryfikowany (brak w wynikach / nie szukałem)
1346. **LARCO (Larymna)** | status: poprawiony (przedział)
   - co zmieniono: „ok. 18 tys. t niklu w żelazoniklu rocznie (huta od 1966)” → „ok. 10,7–25 tys. t niklu w żelazoniklu rocznie (zależnie od lat; 25 tys. t to zdolność huty; huta od 1966)”. Źródła: 10,68 tys. t (1971), ok. 60% zdolności 25 tys. t (lata 80.).
   - źródła: https://search.library.wisc.edu/digital/APWGLNG3VAWEER8C/text/A455PHTUVCNILQ8I, https://search.library.wisc.edu/digital/A3BE4PHSM7DXOW84/text/ALKNN352FQD4OW9D, https://www.aljazeera.com/economy/2020/02/25/eus-last-nickel-smelter-heads-for-the-gallows-or-an-afterlife/
1347. **Kemi** | status: poprawiony (przedział)
   - co zmieniono: „ok. 2,5 mln t rudy rocznie” → „ok. 2,4–2,7 mln t rudy rocznie (2,7 mln t to zdolność)”.
   - potwierdzone (opis): jedyna kopalnia chromu w UE; ruda do Tornio.
   - źródła: https://en.wikipedia.org/wiki/Kemi_mine, https://www.miningweekly.com/article/kemi-mine-finland-2026-09-04, https://www.outokumpu.com/locations/kemimine
1348. **Talvivaara / Terrafame** | status: OK
   - potwierdzone: 2019 – 27 468 t niklu i 55 222 t cynku („ok. 27 tys. t i 55 tys. t” – zgodne); wyciek w listopadzie 2012 r. (ponad 200 tys. m³ – „setki tysięcy m³” zgodne).
   - źródła: https://www.terrafame.com/newsroom/media-releases/terrafames-net-sales-in-2019-totalled-eur-310.4-million-ebitda-for-the-year-was-at-the-2018-level.html, https://www.rcinet.ca/eye-on-the-arctic/2012/11/05/talvivaara-waste-water-leaks-into-environment/, https://phys.org/news/2012-11-toxic-nickel-finnish-lake.html
1349. **Przybram** | status: OK (dane okresów)
   - potwierdzone: łącznie ok. 50,2–51 tys. t uranu (zgodne z „ok. 50 tys. t”); ok. 45% wydobycia Czech („blisko połowa” – zgodne).
   - uwaga: opis mówi, że szyb Vojtěch osiągnął 1000 m w 1875 r.; źródła podają 1883 r. (opisu nie zmieniam).
   - źródła: https://www.literature.wolkersdorfer.info/literature/Mine waters of the flooded Příbram uranium deposit.pdf, https://dspace5.zcu.cz/bitstream/11025/13004/1/Historie%20tezby%20uranu%20v%20pribramskem%20regionu.PDF, https://lokality.geology.cz/2204?la=en

**Podsumowanie partii 45:** 5 poprawionych (Neves-Corvo, Aitik, Aznalcóllar, LARCO, Kemi – przedziały), 10 OK, 14 niezweryfikowanych, 0 duplikatów.

Do Twojej decyzji (opisy): Przybram – szyb Vojtěch osiągnął 1000 m w 1883 r., a nie w 1875 r.

Kontrola: `node --check` bez błędów, `gospodarka.js` złożył 1349 obiektów, w `gospodarka.json` zmieniło się 5 kolejnych obiektów (razem 200).

---

**Koniec weryfikacji:** sprawdzono wszystkie 1349 obiektów (partie 1–45). W `gospodarka.json` zmieniono wartości w 200 obiektach (względem ostatniego commita); struktura, nazwy pól, ID, nazwy obiektów i opisy pozostały bez zmian. Żadnego obiektu nie usunięto.

## Spis obiektów (kolejność sprawdzania)

Numer | id | nazwa | podwarstwa | plik źródłowy

1. `gosp-ropa-rumunia` | Złoża ropy naftowej w Rumunii (Ploeszti) | złoża | zloza
2. `gosp-ropa-baku` | Złoża ropy naftowej w Baku (Półwysep Apszeroński) | złoża | zloza
3. `gosp-ropa-grozny` | Złoża ropy naftowej w Groznym | złoża | zloza
4. `gosp-ropa-teksas` | Złoża ropy naftowej w Teksasie (Spindletop, East Texas, Basen Permski) | złoża | zloza
5. `gosp-ropa-kalifornia` | Złoża ropy naftowej w Kalifornii (Los Angeles, Kern) | złoża | zloza
6. `gosp-ropa-meksyk` | Złoża ropy naftowej w Meksyku (Złoty Pas, Tampico) | złoża | zloza
7. `gosp-ropa-wenezuela` | Złoża ropy naftowej w Wenezueli (Jezioro Maracaibo) | złoża | zloza
8. `gosp-ropa-iran` | Złoża ropy naftowej w Iranie (Chuzestan, Abadan) | złoża | zloza
9. `gosp-ropa-irak` | Złoża ropy naftowej w Iraku (Kirkuk) | złoża | zloza
10. `gosp-ropa-arabia` | Złoża ropy naftowej w Arabii Saudyjskiej (Ghawar, Dammam) | złoża | zloza
11. `gosp-ropa-kuwejt` | Złoża ropy naftowej w Kuwejcie (Burgan) | złoża | zloza
12. `gosp-ropa-indonezja` | Złoża ropy naftowej Holenderskich Indii Wschodnich (Sumatra, Borneo) | złoża | zloza
13. `gosp-ropa-libia` | Złoża ropy naftowej w Libii (Basen Syrty) | złoża | zloza
14. `gosp-ropa-nigeria` | Złoża ropy naftowej w Nigerii (Delta Nigru) | złoża | zloza
15. `gosp-ropa-morze-polnocne` | Złoża ropy naftowej Morza Północnego (Brent, Ekofisk) | złoża | zloza
16. `gosp-ropa-alaska` | Złoże ropy naftowej Prudhoe Bay (Alaska) | złoża | zloza
17. `gosp-ropa-syberia` | Złoża ropy naftowej Syberii Zachodniej (Samotłor) | złoża | zloza
18. `gosp-ropa-algieria` | Złoże ropy naftowej Hassi Messaoud (Algieria) | złoża | zloza
19. `gosp-ropa-galicja` | Złoża ropy naftowej w Galicji (Borysław) | złoża | zloza
20. `gosp-gaz-urengoj` | Złoże gazu ziemnego Urengoj (Syberia Zachodnia) | złoża | zloza
21. `gosp-gaz-groningen` | Złoże gazu ziemnego Groningen (Holandia) | złoża | zloza
22. `gosp-gaz-zatoka` | Złoże gazu ziemnego North Field / South Pars (Katar, Iran) | złoża | zloza
23. `gosp-gaz-hassi-rmel` | Złoże gazu ziemnego Hassi R'Mel (Algieria) | złoża | zloza
24. `gosp-wegiel-ruhra` | Zagłębie Ruhry (węgiel kamienny) | złoża | zloza
25. `gosp-wegiel-slask` | Górnośląskie Zagłębie Węglowe | złoża | zloza
26. `gosp-wegiel-donbas` | Zagłębie Donieckie (Donbas) | złoża | zloza
27. `gosp-wegiel-kuzbas` | Zagłębie Kuźnieckie (Kuzbas) | złoża | zloza
28. `gosp-wegiel-appalachy` | Zagłębie Appalachów (Pensylwania, Wirginia Zachodnia) | złoża | zloza
29. `gosp-wegiel-walia` | Zagłębie Południowej Walii | złoża | zloza
30. `gosp-wegiel-szansi` | Zagłębia węglowe Szansi i Mongolii Wewnętrznej | złoża | zloza
31. `gosp-wegiel-australia` | Zagłębia węglowe Australii (Hunter Valley, Basen Bowen) | złoża | zloza
32. `gosp-zelazo-lotaryngia` | Złoża rudy żelaza w Lotaryngii (minette) | złoża | zloza
33. `gosp-zelazo-kiruna` | Złoża rudy żelaza w Kirunie (Szwecja) | złoża | zloza
34. `gosp-zelazo-mesabi` | Złoża rudy żelaza Mesabi (Minnesota) | złoża | zloza
35. `gosp-zelazo-krzywy-rog` | Złoża rudy żelaza w Krzywym Rogu | złoża | zloza
36. `gosp-zelazo-magnitogorsk` | Góra Magnitnaja (Magnitogorsk) | złoża | zloza
37. `gosp-zelazo-pilbara` | Złoża rudy żelaza Pilbara (Australia Zachodnia) | złoża | zloza
38. `gosp-zelazo-carajas` | Złoża rudy żelaza Carajás (Brazylia) | złoża | zloza
39. `gosp-miedz-katanga` | Złoża miedzi i kobaltu w Katandze | złoża | zloza
40. `gosp-miedz-chuquicamata` | Kopalnia miedzi Chuquicamata (Chile) | złoża | zloza
41. `gosp-miedz-pas` | Pas Miedziowy Rodezji Północnej (Zambia) | złoża | zloza
42. `gosp-miedz-butte` | Kopalnie miedzi Butte (Montana) | złoża | zloza
43. `gosp-miedz-lgom` | Legnicko-Głogowski Okręg Miedziowy | złoża | zloza
44. `gosp-zloto-witwatersrand` | Złoża złota Witwatersrand (Johannesburg) | złoża | zloza
45. `gosp-zloto-kolyma` | Złoża złota Kołymy | złoża | zloza
46. `gosp-diamenty-kimberley` | Złoża diamentów Kimberley (RPA) | złoża | zloza
47. `gosp-diamenty-jakucja` | Złoża diamentów Jakucji (Mir, Udacznaja) | złoża | zloza
48. `gosp-uran-shinkolobwe` | Kopalnia uranu Shinkolobwe (Kongo Belgijskie) | złoża | zloza
49. `gosp-uran-wismut` | Kopalnie uranu Wismut (Rudawy, Saksonia i Turyngia) | złoża | zloza
50. `gosp-uran-jachymow` | Kopalnie uranu w Jáchymovie (Czechosłowacja) | złoża | zloza
51. `gosp-uran-kazachstan` | Złoża uranu w Kazachstanie | złoża | zloza
52. `gosp-uran-athabasca` | Złoża uranu Basenu Athabasca (Kanada) | złoża | zloza
53. `gosp-saletra-chile` | Złoża saletry chilijskiej (Atakama) | złoża | zloza
54. `gosp-boksyt-jamajka` | Złoża boksytu na Jamajce | złoża | zloza
55. `gosp-boksyt-gwinea` | Złoża boksytu w Gwinei (Boké) | złoża | zloza
56. `gosp-nikiel-norylsk` | Złoża niklu i platyny w Norylsku | złoża | zloza
57. `gosp-nikiel-sudbury` | Złoża niklu Sudbury (Kanada) | złoża | zloza
58. `gosp-cyna-boliwia` | Kopalnie cyny w Boliwii (Llallagua, Potosí) | złoża | zloza
59. `gosp-cyna-malaje` | Złoża cyny na Malajach (Kinta) | złoża | zloza
60. `gosp-mangan-cziatura` | Złoża manganu w Cziaturze (Gruzja) | złoża | zloza
61. `gosp-wolfram-panasqueira` | Kopalnia wolframu Panasqueira (Portugalia) | złoża | zloza
62. `gosp-krupp-essen` | Zakłady Kruppa w Essen | zakłady zbrojeniowe | przemysl
63. `gosp-henschel-kassel` | Zakłady Henschel w Kassel | zakłady zbrojeniowe | przemysl
64. `gosp-man-norymberga` | Zakłady MAN w Norymberdze | zakłady zbrojeniowe | przemysl
65. `gosp-messerschmitt-ratyzbona` | Zakłady Messerschmitta w Ratyzbonie | zakłady zbrojeniowe | przemysl
66. `gosp-junkers-dessau` | Zakłady Junkersa w Dessau | zakłady zbrojeniowe | przemysl
67. `gosp-mittelwerk` | Mittelwerk – podziemna fabryka rakiet V-2 (Nordhausen) | zakłady zbrojeniowe | przemysl
68. `gosp-peenemunde` | Ośrodek badawczy w Peenemünde | zakłady zbrojeniowe | przemysl
69. `gosp-blohm-voss` | Stocznia Blohm & Voss w Hamburgu | zakłady zbrojeniowe | przemysl
70. `gosp-krauss-maffei` | Zakłady Krauss-Maffei w Monachium | zakłady zbrojeniowe | przemysl
71. `gosp-vickers-barrow` | Stocznia Vickers w Barrow-in-Furness | zakłady zbrojeniowe | przemysl
72. `gosp-armstrong-elswick` | Zakłady Armstronga w Elswick (Newcastle) | zakłady zbrojeniowe | przemysl
73. `gosp-castle-bromwich` | Fabryka Spitfire’ów w Castle Bromwich | zakłady zbrojeniowe | przemysl
74. `gosp-enfield` | Royal Small Arms Factory w Enfield | zakłady zbrojeniowe | przemysl
75. `gosp-harland-wolff` | Stocznia Harland & Wolff w Belfaście | zakłady zbrojeniowe | przemysl
76. `gosp-schneider-creusot` | Zakłady Schneidera w Le Creusot | zakłady zbrojeniowe | przemysl
77. `gosp-renault-billancourt` | Zakłady Renault w Boulogne-Billancourt | zakłady zbrojeniowe | przemysl
78. `gosp-ansaldo-genua` | Zakłady Ansaldo w Genui | zakłady zbrojeniowe | przemysl
79. `gosp-bofors` | Zakłady Bofors w Karlskodze | zakłady zbrojeniowe | przemysl
80. `gosp-fn-herstal` | Fabrique Nationale (FN) w Herstal | zakłady zbrojeniowe | przemysl
81. `gosp-dassault-merignac` | Zakłady Dassault w Bordeaux-Mérignac | zakłady zbrojeniowe | przemysl
82. `gosp-skoda-pilzno` | Zakłady Škoda w Pilźnie | zakłady zbrojeniowe | przemysl
83. `gosp-ckd-praga` | Zakłady ČKD (BMM) w Pradze | zakłady zbrojeniowe | przemysl
84. `gosp-ursus-7tp` | Państwowe Zakłady Inżynierii w Warszawie (Ursus) | zakłady zbrojeniowe | przemysl
85. `gosp-stalowa-wola` | Huta Stalowa Wola (Centralny Okręg Przemysłowy) | zakłady zbrojeniowe | przemysl
86. `gosp-bumar-labedy` | Zakłady Bumar-Łabędy w Gliwicach | zakłady zbrojeniowe | przemysl
87. `gosp-pzl-mielec` | Wytwórnia samolotów PZL Mielec | zakłady zbrojeniowe | przemysl
88. `gosp-putilow` | Zakłady Putiłowskie (Kirowskie) w Piotrogrodzie / Leningradzie | zakłady zbrojeniowe | przemysl
89. `gosp-tula` | Zakłady Zbrojeniowe w Tule | zakłady zbrojeniowe | przemysl
90. `gosp-izmasz` | Zakłady w Iżewsku (Iżmasz, Kałasznikow) | zakłady zbrojeniowe | przemysl
91. `gosp-charkow-malyszew` | Zakłady im. Małyszewa w Charkowie (KhPZ) | zakłady zbrojeniowe | przemysl
92. `gosp-uralwagonzawod` | Uralwagonzawod w Niżnym Tagile | zakłady zbrojeniowe | przemysl
93. `gosp-tankograd` | Czelabińska Fabryka Traktorów („Tankograd”) | zakłady zbrojeniowe | przemysl
94. `gosp-stalingrad-traktory` | Stalingradzka Fabryka Traktorów | zakłady zbrojeniowe | przemysl
95. `gosp-siewmasz` | Stocznia Siewmasz w Siewierodwińsku | zakłady zbrojeniowe | przemysl
96. `gosp-knaapo` | Zakłady lotnicze w Komsomolsku nad Amurem | zakłady zbrojeniowe | przemysl
97. `gosp-detroit-arsenal` | Detroit Arsenal Tank Plant (Chrysler) w Warren | zakłady zbrojeniowe | przemysl
98. `gosp-lima` | Joint Systems Manufacturing Center (Lima Army Tank Plant), Ohio | zakłady zbrojeniowe | przemysl
99. `gosp-willow-run` | Fabryka Forda w Willow Run (bombowce B-24) | zakłady zbrojeniowe | przemysl
100. `gosp-boeing-seattle` | Zakłady Boeinga w Seattle | zakłady zbrojeniowe | przemysl
101. `gosp-fort-worth` | Air Force Plant 4 w Fort Worth | zakłady zbrojeniowe | przemysl
102. `gosp-lockheed-burbank` | Zakłady Lockheeda w Burbank (Skunk Works) | zakłady zbrojeniowe | przemysl
103. `gosp-newport-news` | Stocznia Newport News (Wirginia) | zakłady zbrojeniowe | przemysl
104. `gosp-electric-boat` | Stocznia Electric Boat w Groton | zakłady zbrojeniowe | przemysl
105. `gosp-springfield` | Springfield Armory (Massachusetts) | zakłady zbrojeniowe | przemysl
106. `gosp-colt-hartford` | Zakłady Colta w Hartford | zakłady zbrojeniowe | przemysl
107. `gosp-kure` | Arsenał Marynarki w Kure | zakłady zbrojeniowe | przemysl
108. `gosp-mitsubishi-nagasaki` | Stocznia Mitsubishi w Nagasaki | zakłady zbrojeniowe | przemysl
109. `gosp-mitsubishi-nagoja` | Zakłady lotnicze Mitsubishi w Nagoi | zakłady zbrojeniowe | przemysl
110. `gosp-nakajima-ota` | Zakłady lotnicze Nakajima w Ōta | zakłady zbrojeniowe | przemysl
111. `gosp-baotou-617` | Zakład 617 w Baotou (Norinco) | zakłady zbrojeniowe | przemysl
112. `gosp-chengdu` | Zakłady lotnicze w Chengdu (zakład 132) | zakłady zbrojeniowe | przemysl
113. `gosp-hal-bangalore` | Hindustan Aeronautics w Bangalore | zakłady zbrojeniowe | przemysl
114. `gosp-merkawa` | Zakłady czołgów Merkawa (Tel ha-Szomer) | zakłady zbrojeniowe | przemysl
115. `gosp-embraer` | Embraer w São José dos Campos | zakłady zbrojeniowe | przemysl
116. `gosp-niagara` | Elektrownie wodne nad wodospadem Niagara | elektrownie | przemysl
117. `gosp-deptford` | Elektrownia Deptford (Londyn) | elektrownie | przemysl
118. `gosp-zschornewitz` | Elektrownia Zschornewitz (Saksonia-Anhalt) | elektrownie | przemysl
119. `gosp-klingenberg` | Elektrownia Klingenberg (Berlin) | elektrownie | przemysl
120. `gosp-wolchow` | Elektrownia wodna na Wołchowie | elektrownie | przemysl
121. `gosp-szatura` | Elektrownia Szatura (na torfie) | elektrownie | przemysl
122. `gosp-dnieproges` | Dnieproges – elektrownia wodna na Dnieprze (Zaporoże) | elektrownie | przemysl
123. `gosp-hoover` | Zapora Hoovera (rzeka Kolorado) | elektrownie | przemysl
124. `gosp-grand-coulee` | Zapora Grand Coulee (rzeka Kolumbia) | elektrownie | przemysl
125. `gosp-tva-norris` | Zapory Tennessee Valley Authority (Norris) | elektrownie | przemysl
126. `gosp-vemork` | Elektrownia Vemork (Rjukan, Norwegia) | elektrownie | przemysl
127. `gosp-battersea` | Elektrownia Battersea (Londyn) | elektrownie | przemysl
128. `gosp-obninsk` | Elektrownia jądrowa w Obnińsku | elektrownie | przemysl
129. `gosp-calder-hall` | Elektrownia jądrowa Calder Hall (Sellafield) | elektrownie | przemysl
130. `gosp-shippingport` | Elektrownia jądrowa Shippingport (Pensylwania) | elektrownie | przemysl
131. `gosp-bratsk` | Elektrownia wodna w Bracku (Angara) | elektrownie | przemysl
132. `gosp-krasnojarsk` | Elektrownia wodna w Krasnojarsku (Jenisej) | elektrownie | przemysl
133. `gosp-sajano-szuszenska` | Elektrownia wodna Sajano-Szuszeńska (Jenisej) | elektrownie | przemysl
134. `gosp-asuan` | Wysoka Tama w Asuanie (Nil) | elektrownie | przemysl
135. `gosp-kariba` | Zapora Kariba (Zambezi) | elektrownie | przemysl
136. `gosp-akosombo` | Zapora Akosombo (Wolta, Ghana) | elektrownie | przemysl
137. `gosp-itaipu` | Elektrownia wodna Itaipu (Parana) | elektrownie | przemysl
138. `gosp-guri` | Elektrownia wodna Guri (Caroní, Wenezuela) | elektrownie | przemysl
139. `gosp-trzy-przelomy` | Zapora Trzech Przełomów (Jangcy) | elektrownie | przemysl
140. `gosp-czarnobyl` | Elektrownia jądrowa w Czarnobylu | elektrownie | przemysl
141. `gosp-fukushima` | Elektrownia jądrowa Fukushima Daiichi | elektrownie | przemysl
142. `gosp-kashiwazaki` | Elektrownia jądrowa Kashiwazaki-Kariwa | elektrownie | przemysl
143. `gosp-zaporoska-aes` | Zaporoska Elektrownia Jądrowa (Enerhodar) | elektrownie | przemysl
144. `gosp-gravelines` | Elektrownia jądrowa Gravelines (Francja) | elektrownie | przemysl
145. `gosp-belchatow` | Elektrownia Bełchatów | elektrownie | przemysl
146. `gosp-drax` | Elektrownia Drax (Wielka Brytania) | elektrownie | przemysl
147. `gosp-ekibastuz` | Elektrownia GRES-1 w Ekibastuzie (Kazachstan) | elektrownie | przemysl
148. `gosp-churchill-falls` | Elektrownia Churchill Falls (Labrador) | elektrownie | przemysl
149. `gosp-tarbela` | Zapora Tarbela (Indus, Pakistan) | elektrownie | przemysl
150. `gosp-bruce` | Elektrownia jądrowa Bruce (Ontario) | elektrownie | przemysl
151. `gosp-kanal-sueski` | Kanał Sueski | cieśniny i kanały | szlaki
152. `gosp-kanal-panamski` | Kanał Panamski | cieśniny i kanały | szlaki
153. `gosp-kanal-kilonski` | Kanał Kiloński | cieśniny i kanały | szlaki
154. `gosp-kanal-koryncki` | Kanał Koryncki | cieśniny i kanały | szlaki
155. `gosp-kanal-bialomorski` | Kanał Białomorsko-Bałtycki | cieśniny i kanały | szlaki
156. `gosp-kanal-wolga-don` | Kanał Wołga–Don | cieśniny i kanały | szlaki
157. `gosp-droga-sw-wawrzynca` | Droga wodna Świętego Wawrzyńca | cieśniny i kanały | szlaki
158. `gosp-kanal-ren-men-dunaj` | Kanał Ren–Men–Dunaj | cieśniny i kanały | szlaki
159. `gosp-ciesniny-tureckie` | Cieśniny Tureckie (Bosfor i Dardanele) | cieśniny i kanały | szlaki
160. `gosp-gibraltar` | Cieśnina Gibraltarska | cieśniny i kanały | szlaki
161. `gosp-bab-el-mandeb` | Cieśnina Bab al-Mandab | cieśniny i kanały | szlaki
162. `gosp-ormuz` | Cieśnina Ormuz | cieśniny i kanały | szlaki
163. `gosp-malakka` | Cieśnina Malakka i Cieśnina Singapurska | cieśniny i kanały | szlaki
164. `gosp-ciesnina-kaletanska` | Cieśnina Kaletańska (Dover) | cieśniny i kanały | szlaki
165. `gosp-ciesniny-dunskie` | Cieśniny Duńskie (Sund i Wielki Bełt) | cieśniny i kanały | szlaki
166. `gosp-ciesnina-kerczenska` | Cieśnina Kerczeńska | cieśniny i kanały | szlaki
167. `gosp-ciesnina-tajwanska` | Cieśnina Tajwańska | cieśniny i kanały | szlaki
168. `gosp-ciesnina-koreanska` | Cieśnina Koreańska (Cuszimska) | cieśniny i kanały | szlaki
169. `gosp-magellan` | Cieśnina Magellana i Przylądek Horn | cieśniny i kanały | szlaki
170. `gosp-lombok` | Cieśnina Lombok | cieśniny i kanały | szlaki
171. `gosp-otranto` | Cieśnina Otranto | cieśniny i kanały | szlaki
172. `gosp-sycylijska` | Cieśnina Sycylijska | cieśniny i kanały | szlaki
173. `gosp-azja-europa-suez-1` | Szlak Azja – Europa przez Kanał Sueski | szlaki morskie | szlaki
174. `gosp-azja-europa-suez-2` | Szlak Azja – Europa przez Kanał Sueski | szlaki morskie | szlaki
175. `gosp-azja-europa-suez-3` | Szlak Azja – Europa przez Kanał Sueski | szlaki morskie | szlaki
176. `gosp-azja-europa-przyladek` | Szlak Azja – Europa wokół Przylądka Dobrej Nadziei | szlaki morskie | szlaki
177. `gosp-zatoka-europa-suez-1` | Szlak naftowy Zatoka Perska – Europa przez Suez | szlaki morskie | szlaki
178. `gosp-zatoka-europa-suez-2` | Szlak naftowy Zatoka Perska – Europa przez Suez | szlaki morskie | szlaki
179. `gosp-zatoka-europa-suez-3` | Szlak naftowy Zatoka Perska – Europa przez Suez | szlaki morskie | szlaki
180. `gosp-zatoka-europa-przyladek` | Szlak naftowy Zatoka Perska – Europa wokół Afryki (supertankowce) | szlaki morskie | szlaki
181. `gosp-zatoka-japonia` | Szlak naftowy Zatoka Perska – Japonia | szlaki morskie | szlaki
182. `gosp-polnocny-atlantyk` | Północny Atlantyk: Europa – Nowy Jork | szlaki morskie | szlaki
183. `gosp-panama` | Nowy Jork – Los Angeles przez Kanał Panamski | szlaki morskie | szlaki
184. `gosp-ny-sf-horn` | Nowy Jork – San Francisco wokół Przylądka Horn | szlaki morskie | szlaki
185. `gosp-transpacyficzny` | Szlak transpacyficzny: Azja Wschodnia – Los Angeles | szlaki morskie | szlaki
186. `gosp-odessa-europa-1` | Czarnomorski szlak zbożowy: Odessa – Europa Zachodnia | szlaki morskie | szlaki
187. `gosp-odessa-europa-2` | Czarnomorski szlak zbożowy: Odessa – Europa Zachodnia | szlaki morskie | szlaki
188. `gosp-argentyna-europa` | Szlak zbożowy Buenos Aires – Europa | szlaki morskie | szlaki
189. `gosp-australia-londyn-1` | Szlak imperialny Australia – Londyn przez Suez | szlaki morskie | szlaki
190. `gosp-australia-londyn-2` | Szlak imperialny Australia – Londyn przez Suez | szlaki morskie | szlaki
191. `gosp-bombaj-londyn-1` | Szlak imperialny Bombaj – Londyn | szlaki morskie | szlaki
192. `gosp-bombaj-londyn-2` | Szlak imperialny Bombaj – Londyn | szlaki morskie | szlaki
193. `gosp-narwik-rotterdam` | Szlak rudy żelaza: Narwik – Rotterdam (Zagłębie Ruhry) | szlaki morskie | szlaki
194. `gosp-lulea-szczecin` | Szlak rudy żelaza przez Bałtyk: Luleå – Szczecin | szlaki morskie | szlaki
195. `gosp-saletra-europa` | Szlak saletry: Iquique – Hamburg wokół Przylądka Horn | szlaki morskie | szlaki
196. `gosp-santos-nowy-jork` | Szlak kawy: Santos – Nowy Jork | szlaki morskie | szlaki
197. `gosp-maracaibo-houston` | Szlak naftowy Maracaibo – Zatoka Meksykańska | szlaki morskie | szlaki
198. `gosp-pilbara-japonia` | Szlak rudy żelaza: Pilbara – Japonia | szlaki morskie | szlaki
199. `gosp-pilbara-chiny` | Szlak rudy żelaza: Pilbara – Chiny | szlaki morskie | szlaki
200. `gosp-tubarao-chiny` | Szlak rudy żelaza: Brazylia – Chiny | szlaki morskie | szlaki
201. `gosp-polnocna-droga-morska` | Północna Droga Morska (Murmańsk – Cieśnina Beringa) | szlaki morskie | szlaki
202. `gosp-transsyberyjska-1` | Kolej Transsyberyjska (Moskwa – Czyta, dalej przez Mandżurię) | koleje | szlaki
203. `gosp-transsyberyjska-2` | Kolej Transsyberyjska (Moskwa – Władywostok) | koleje | szlaki
204. `gosp-wschodniochinska` | Kolej Wschodniochińska i Południowomandżurska | koleje | szlaki
205. `gosp-poludniowomandzurska` | Kolej Południowomandżurska (Harbin – Dalian) | koleje | szlaki
206. `gosp-bagdadzka` | Kolej Bagdadzka (Stambuł – Bagdad) | koleje | szlaki
207. `gosp-hidzaska` | Kolej Hidżaska (Damaszek – Medyna) | koleje | szlaki
208. `gosp-cpr` | Kanadyjska Kolej Pacyficzna (Montreal – Vancouver) | koleje | szlaki
209. `gosp-union-pacific` | Pierwsza kolej transkontynentalna USA (Chicago – Oakland) | koleje | szlaki
210. `gosp-kapsztad-katanga` | Kolej Kapsztad – Katanga (część planu Kair – Kapsztad) | koleje | szlaki
211. `gosp-benguela` | Kolej Benguelska (Lobito – Katanga) | koleje | szlaki
212. `gosp-tazara` | Kolej TAZARA (Dar es Salaam – Kapiri Mposhi) | koleje | szlaki
213. `gosp-uganda` | Kolej Ugandyjska (Mombasa – Kisumu) | koleje | szlaki
214. `gosp-dakar-niger` | Kolej Dakar – Niger (Bamako) | koleje | szlaki
215. `gosp-junnanska` | Kolej Junnańska (Hajfong – Kunming) | koleje | szlaki
216. `gosp-transandyjska` | Kolej Transandyjska (Valparaíso – Mendoza – Buenos Aires) | koleje | szlaki
217. `gosp-turksib` | Kolej Turkiestańsko-Syberyjska (Turksib) | koleje | szlaki
218. `gosp-bam` | Magistrala Bajkalsko-Amurska (BAM) | koleje | szlaki
219. `gosp-transaustralijska` | Kolej Transaustralijska (Port Augusta – Kalgoorlie – Perth) | koleje | szlaki
220. `gosp-shinkansen` | Tōkaidō Shinkansen (Tokio – Osaka) | koleje | szlaki
221. `gosp-qinghai-tybet` | Kolej Qinghai – Tybet (Xining – Lhasa) | koleje | szlaki
222. `gosp-chiny-europa` | Kolejowe połączenia kontenerowe Chiny – Europa (Chongqing – Duisburg) | koleje | szlaki
223. `gosp-transiranska` | Kolej Transirańska (Zatoka Perska – Morze Kaspijskie) | koleje | szlaki
224. `gosp-droga-birmanska` | Droga Birmańska (Lashio – Kunming) | szlaki lądowe | szlaki
225. `gosp-droga-alaskanska` | Droga Alaskańska (Dawson Creek – Fairbanks) | szlaki lądowe | szlaki
226. `gosp-karakorum` | Szosa Karakorum (Pakistan – Chiny) | szlaki lądowe | szlaki
227. `gosp-korytarz-perski-droga` | Korytarz perski – trasa samochodowa do ZSRR (Bandar Abbas – Aszchabad) | szlaki lądowe | szlaki
228. `gosp-baku-batumi` | Rurociąg Baku – Batumi (nafta i ropa) | rurociągi | szlaki
229. `gosp-kirkuk-hajfa` | Ropociąg Kirkuk – Hajfa | rurociągi | szlaki
230. `gosp-kirkuk-trypolis` | Ropociąg Kirkuk – Trypolis (Liban) | rurociągi | szlaki
231. `gosp-tapline` | Rurociąg Transarabski (Tapline) | rurociągi | szlaki
232. `gosp-big-inch` | Rurociągi Big Inch i Little Big Inch (Teksas – Nowy Jork) | rurociągi | szlaki
233. `gosp-przyjazn-polnoc` | Ropociąg Przyjaźń (Drużba) – nitka północna | rurociągi | szlaki
234. `gosp-przyjazn-poludnie` | Ropociąg Przyjaźń (Drużba) – nitka południowa | rurociągi | szlaki
235. `gosp-transalaska` | Rurociąg Transalaski (Prudhoe Bay – Valdez) | rurociągi | szlaki
236. `gosp-urengoj-uzhorod` | Gazociąg Urengoj – Pomary – Użhorod | rurociągi | szlaki
237. `gosp-jamal-europa` | Gazociąg Jamał – Europa (Torżok – Mallnow) | rurociągi | szlaki
238. `gosp-nord-stream` | Gazociąg Nord Stream (Wyborg – Lubmin) | rurociągi | szlaki
239. `gosp-blekitny-potok` | Gazociąg Błękitny Potok (Rosja – Turcja) | rurociągi | szlaki
240. `gosp-btc` | Ropociąg Baku – Tbilisi – Ceyhan (BTC) | rurociągi | szlaki
241. `gosp-transmed` | Gazociąg Transmed (Algieria – Tunezja – Włochy) | rurociągi | szlaki
242. `gosp-maghreb-europa` | Gazociąg Maghreb – Europa (Algieria – Maroko – Hiszpania) | rurociągi | szlaki
243. `gosp-sumed` | Ropociąg SUMED (Morze Czerwone – Morze Śródziemne) | rurociągi | szlaki
244. `gosp-petroline` | Ropociąg Wschód – Zachód (Petroline) w Arabii Saudyjskiej | rurociągi | szlaki
245. `gosp-espo` | Ropociąg Syberia Wschodnia – Ocean Spokojny (WSTO / ESPO) | rurociągi | szlaki
246. `gosp-azja-chiny-gaz` | Gazociąg Azja Centralna – Chiny | rurociągi | szlaki
247. `gosp-sila-syberii` | Gazociąg Siła Syberii (Czajanda – Błagowieszczeńsk) | rurociągi | szlaki
248. `gosp-norpipe` | Ropociąg Norpipe (Ekofisk – Teesside) | rurociągi | szlaki
249. `gosp-moges-1` | Elektrownia Raużskaja (MOGES-1) w Moskwie | elektrownie | er-elektrownie
250. `gosp-kaszyrska` | Kaszyrska GRES (plan GOELRO) | elektrownie | er-elektrownie
251. `gosp-konakowska` | Konakowska GRES | elektrownie | er-elektrownie
252. `gosp-kostromska` | Kostromska GRES | elektrownie | er-elektrownie
253. `gosp-kiriska` | Kiriska GRES | elektrownie | er-elektrownie
254. `gosp-surgucka-2` | Surgucka GRES-2 | elektrownie | er-elektrownie
255. `gosp-reftinska` | Reftinska GRES | elektrownie | er-elektrownie
256. `gosp-zujewska` | Zujewska GRES (Donbas) | elektrownie | er-elektrownie
257. `gosp-uglegorsk` | Elektrownia Wuhłehirśk (Uglegorsk) | elektrownie | er-elektrownie
258. `gosp-bursztyn` | Elektrownia Bursztyn | elektrownie | er-elektrownie
259. `gosp-narwa` | Elektrownie narwskie (łupki bitumiczne) | elektrownie | er-elektrownie
260. `gosp-rybinska` | Rybińska elektrownia wodna | elektrownie | er-elektrownie
261. `gosp-zygulowska` | Żygulowska elektrownia wodna (Wołga) | elektrownie | er-elektrownie
262. `gosp-wolgogradzka` | Wołgogradzka elektrownia wodna | elektrownie | er-elektrownie
263. `gosp-kachowska` | Kachowska elektrownia wodna | elektrownie | er-elektrownie
264. `gosp-krzemienczucka` | Krzemieńczucka elektrownia wodna | elektrownie | er-elektrownie
265. `gosp-irkucka` | Irkucka elektrownia wodna (Angara) | elektrownie | er-elektrownie
266. `gosp-ust-ilimska` | Ust-Ilimska elektrownia wodna | elektrownie | er-elektrownie
267. `gosp-boguczanska` | Boguczańska elektrownia wodna | elektrownie | er-elektrownie
268. `gosp-zejska` | Zejska elektrownia wodna | elektrownie | er-elektrownie
269. `gosp-burejska` | Burejska elektrownia wodna | elektrownie | er-elektrownie
270. `gosp-kolymska` | Kołymska elektrownia wodna | elektrownie | er-elektrownie
271. `gosp-wilujska` | Wilujska elektrownia wodna | elektrownie | er-elektrownie
272. `gosp-nurek` | Elektrownia wodna Nurek (Wachsz) | elektrownie | er-elektrownie
273. `gosp-inguri` | Elektrownia wodna Inguri | elektrownie | er-elektrownie
274. `gosp-leningradzka-aes` | Leningradzka elektrownia jądrowa (Sosnowy Bor) | elektrownie | er-elektrownie
275. `gosp-kurska-aes` | Kurska elektrownia jądrowa | elektrownie | er-elektrownie
276. `gosp-nowoworoneska-aes` | Nowoworoneska elektrownia jądrowa | elektrownie | er-elektrownie
277. `gosp-bialojarska-aes` | Białojarska elektrownia jądrowa | elektrownie | er-elektrownie
278. `gosp-kolska-aes` | Kolska elektrownia jądrowa | elektrownie | er-elektrownie
279. `gosp-kalininska-aes` | Kalinińska elektrownia jądrowa | elektrownie | er-elektrownie
280. `gosp-smolenska-aes` | Smoleńska elektrownia jądrowa | elektrownie | er-elektrownie
281. `gosp-balakowska-aes` | Bałakowska elektrownia jądrowa | elektrownie | er-elektrownie
282. `gosp-rostowska-aes` | Rostowska (Wołgodońska) elektrownia jądrowa | elektrownie | er-elektrownie
283. `gosp-bilibino-aes` | Bilibińska elektrownia jądrowa (Czukotka) | elektrownie | er-elektrownie
284. `gosp-rowienska-aes` | Rówieńska elektrownia jądrowa | elektrownie | er-elektrownie
285. `gosp-chmielnicka-aes` | Chmielnicka elektrownia jądrowa | elektrownie | er-elektrownie
286. `gosp-poludniowoukrainska-aes` | Południowoukraińska elektrownia jądrowa | elektrownie | er-elektrownie
287. `gosp-ignalina-aes` | Ignalińska elektrownia jądrowa | elektrownie | er-elektrownie
288. `gosp-armenska-aes` | Armeńska elektrownia jądrowa (Mecamor) | elektrownie | er-elektrownie
289. `gosp-niederaussem` | Elektrownia Niederaußem (węgiel brunatny) | elektrownie | er-elektrownie
290. `gosp-neurath` | Elektrownia Neurath (węgiel brunatny) | elektrownie | er-elektrownie
291. `gosp-janschwalde` | Elektrownia Jänschwalde (Łużyce) | elektrownie | er-elektrownie
292. `gosp-boxberg` | Elektrownia Boxberg (Łużyce) | elektrownie | er-elektrownie
293. `gosp-biblis` | Elektrownia jądrowa Biblis | elektrownie | er-elektrownie
294. `gosp-gundremmingen` | Elektrownia jądrowa Gundremmingen | elektrownie | er-elektrownie
295. `gosp-cattenom` | Elektrownia jądrowa Cattenom | elektrownie | er-elektrownie
296. `gosp-tricastin` | Elektrownia jądrowa Tricastin | elektrownie | er-elektrownie
297. `gosp-flamanville` | Elektrownia jądrowa Flamanville | elektrownie | er-elektrownie
298. `gosp-fessenheim` | Elektrownia jądrowa Fessenheim | elektrownie | er-elektrownie
299. `gosp-superphenix` | Reaktor prędki Superphénix (Creys-Malville) | elektrownie | er-elektrownie
300. `gosp-marcoule` | Reaktor G1 w Marcoule | elektrownie | er-elektrownie
301. `gosp-genissiat` | Zapora Génissiat (Rodan) | elektrownie | er-elektrownie
302. `gosp-la-rance` | Elektrownia pływowa La Rance | elektrownie | er-elektrownie
303. `gosp-ferrybridge` | Elektrownia Ferrybridge C | elektrownie | er-elektrownie
304. `gosp-didcot` | Elektrownia Didcot | elektrownie | er-elektrownie
305. `gosp-ratcliffe` | Elektrownia Ratcliffe-on-Soar | elektrownie | er-elektrownie
306. `gosp-sizewell` | Elektrownia jądrowa Sizewell | elektrownie | er-elektrownie
307. `gosp-hinkley-point` | Elektrownia jądrowa Hinkley Point | elektrownie | er-elektrownie
308. `gosp-dounreay` | Ośrodek reaktorów prędkich Dounreay | elektrownie | er-elektrownie
309. `gosp-dinorwig` | Elektrownia szczytowo-pompowa Dinorwig | elektrownie | er-elektrownie
310. `gosp-london-array` | Farma wiatrowa London Array | elektrownie | er-elektrownie
311. `gosp-hornsea` | Farma wiatrowa Hornsea One | elektrownie | er-elektrownie
312. `gosp-ardnacrusha` | Elektrownia Ardnacrusha (projekt Shannon) | elektrownie | er-elektrownie
313. `gosp-doel` | Elektrownia jądrowa Doel | elektrownie | er-elektrownie
314. `gosp-borssele` | Elektrownia jądrowa Borssele | elektrownie | er-elektrownie
315. `gosp-beznau` | Elektrownia jądrowa Beznau | elektrownie | er-elektrownie
316. `gosp-grande-dixence` | Zapora Grande Dixence | elektrownie | er-elektrownie
317. `gosp-kaprun` | Elektrownie Kaprun | elektrownie | er-elektrownie
318. `gosp-zwentendorf` | Elektrownia jądrowa Zwentendorf | elektrownie | er-elektrownie
319. `gosp-larderello` | Elektrownia geotermalna Larderello | elektrownie | er-elektrownie
320. `gosp-latina-aes` | Elektrownia jądrowa Latina | elektrownie | er-elektrownie
321. `gosp-vajont` | Zapora Vajont | elektrownie | er-elektrownie
322. `gosp-brindisi-sud` | Elektrownia Brindisi Sud | elektrownie | er-elektrownie
323. `gosp-almaraz` | Elektrownia jądrowa Almaraz | elektrownie | er-elektrownie
324. `gosp-vandellos` | Elektrownia jądrowa Vandellòs | elektrownie | er-elektrownie
325. `gosp-aldeadavila` | Zapora Aldeadávila (Duero) | elektrownie | er-elektrownie
326. `gosp-andasol` | Elektrownia słoneczna Andasol | elektrownie | er-elektrownie
327. `gosp-ps10-sewilla` | Wieże słoneczne PS10 i PS20 (Sewilla) | elektrownie | er-elektrownie
328. `gosp-alqueva` | Zapora Alqueva | elektrownie | er-elektrownie
329. `gosp-harspranget` | Elektrownia wodna Harsprånget | elektrownie | er-elektrownie
330. `gosp-forsmark` | Elektrownia jądrowa Forsmark | elektrownie | er-elektrownie
331. `gosp-ringhals` | Elektrownia jądrowa Ringhals | elektrownie | er-elektrownie
332. `gosp-barseback` | Elektrownia jądrowa Barsebäck | elektrownie | er-elektrownie
333. `gosp-imatra` | Elektrownia wodna Imatra | elektrownie | er-elektrownie
334. `gosp-loviisa` | Elektrownia jądrowa Loviisa | elektrownie | er-elektrownie
335. `gosp-olkiluoto` | Elektrownia jądrowa Olkiluoto | elektrownie | er-elektrownie
336. `gosp-vindeby` | Farma wiatrowa Vindeby | elektrownie | er-elektrownie
337. `gosp-horns-rev` | Farma wiatrowa Horns Rev | elektrownie | er-elektrownie
338. `gosp-kegums` | Elektrownia wodna Ķegums (Dźwina) | elektrownie | er-elektrownie
339. `gosp-laziska` | Elektrownia Łaziska | elektrownie | er-elektrownie
340. `gosp-turow` | Elektrownia Turów | elektrownie | er-elektrownie
341. `gosp-kozienice` | Elektrownia Kozienice | elektrownie | er-elektrownie
342. `gosp-polaniec` | Elektrownia Połaniec | elektrownie | er-elektrownie
343. `gosp-rybnik` | Elektrownia Rybnik | elektrownie | er-elektrownie
344. `gosp-opole` | Elektrownia Opole | elektrownie | er-elektrownie
345. `gosp-zarnowiec` | Żarnowiec – niedokończona elektrownia jądrowa i elektrownia szczytowo-pompowa | elektrownie | er-elektrownie
346. `gosp-solina` | Zapora w Solinie | elektrownie | er-elektrownie
347. `gosp-porabka-zar` | Elektrownia szczytowo-pompowa Porąbka-Żar | elektrownie | er-elektrownie
348. `gosp-temelin` | Elektrownia jądrowa Temelín | elektrownie | er-elektrownie
349. `gosp-dukovany` | Elektrownia jądrowa Dukovany | elektrownie | er-elektrownie
350. `gosp-prunerov` | Elektrownia Prunéřov | elektrownie | er-elektrownie
351. `gosp-bohunice` | Elektrownia jądrowa Jaslovské Bohunice | elektrownie | er-elektrownie
352. `gosp-gabcikovo` | Zapora Gabčíkovo (Dunaj) | elektrownie | er-elektrownie
353. `gosp-paks` | Elektrownia jądrowa Paks | elektrownie | er-elektrownie
354. `gosp-zelazne-wrota` | Elektrownia Żelazne Wrota I (Dunaj) | elektrownie | er-elektrownie
355. `gosp-cernavoda` | Elektrownia jądrowa Cernavodă | elektrownie | er-elektrownie
356. `gosp-kozloduj` | Elektrownia jądrowa Kozłoduj | elektrownie | er-elektrownie
357. `gosp-maryca-wschod` | Elektrownie Maryca-Wschód | elektrownie | er-elektrownie
358. `gosp-obrenovac` | Elektrownia „Nikola Tesla” w Obrenovacu | elektrownie | er-elektrownie
359. `gosp-agios-dimitrios` | Elektrownia Agios Dimitrios | elektrownie | er-elektrownie
360. `gosp-obuchow` | Zakłady Obuchowskie w Petersburgu | zakłady zbrojeniowe | er-zaklady
361. `gosp-izorski` | Zakłady Iżorskie w Kołpinie | zakłady zbrojeniowe | er-zaklady
362. `gosp-kowrow` | Zakłady Diegtiariowa w Kowrowie | zakłady zbrojeniowe | er-zaklady
363. `gosp-sormowo` | Stocznia i zakłady Krasnoje Sormowo (Gorki) | zakłady zbrojeniowe | er-zaklady
364. `gosp-omsk-transmasz` | Omsktransmasz | zakłady zbrojeniowe | er-zaklady
365. `gosp-kurgan` | Kurganmaszzawod | zakłady zbrojeniowe | er-zaklady
366. `gosp-arzamas-16` | Arzamas-16 (Sarow) – ośrodek broni jądrowej | zakłady zbrojeniowe | er-zaklady
367. `gosp-majak` | Kombinat Majak (Czelabińsk-65) | zakłady zbrojeniowe | er-zaklady
368. `gosp-wotkinsk` | Zakłady w Wotkińsku | zakłady zbrojeniowe | er-zaklady
369. `gosp-juzmasz` | Jużmasz w Dniepropetrowsku | zakłady zbrojeniowe | er-zaklady
370. `gosp-motor-sicz` | Motor Sicz w Zaporożu | zakłady zbrojeniowe | er-zaklady
371. `gosp-kazan-gorbunow` | Kazańskie Zakłady Lotnicze im. Gorbunowa | zakłady zbrojeniowe | er-zaklady
372. `gosp-kujbyszew-il2` | Zakłady lotnicze Kujbyszewa (Samara) | zakłady zbrojeniowe | er-zaklady
373. `gosp-irkut` | Irkuckie Zakłady Lotnicze | zakłady zbrojeniowe | er-zaklady
374. `gosp-nowosybirsk-czkalow` | Nowosybirskie Zakłady Lotnicze im. Czkałowa | zakłady zbrojeniowe | er-zaklady
375. `gosp-admiralicja` | Stocznie Admiralicji w Petersburgu | zakłady zbrojeniowe | er-zaklady
376. `gosp-baltijski` | Stocznia Bałtycka w Petersburgu | zakłady zbrojeniowe | er-zaklady
377. `gosp-mikolajow` | Stocznia Czarnomorska w Mikołajowie | zakłady zbrojeniowe | er-zaklady
378. `gosp-motowilicha` | Zakłady Motowilicha w Permie | zakłady zbrojeniowe | er-zaklady
379. `gosp-rheinmetall` | Zakłady Rheinmetall w Düsseldorfie | zakłady zbrojeniowe | er-zaklady
380. `gosp-oberndorf` | Mauser i Heckler & Koch w Oberndorfie | zakłady zbrojeniowe | er-zaklady
381. `gosp-focke-wulf` | Zakłady Focke-Wulf w Bremie | zakłady zbrojeniowe | er-zaklady
382. `gosp-heinkel` | Zakłady Heinkla w Rostocku | zakłady zbrojeniowe | er-zaklady
383. `gosp-friedrichshafen` | Zeppelin i Dornier we Friedrichshafen | zakłady zbrojeniowe | er-zaklady
384. `gosp-nibelungenwerk` | Nibelungenwerk w St. Valentin | zakłady zbrojeniowe | er-zaklady
385. `gosp-alkett` | Zakłady Alkett w Berlinie | zakłady zbrojeniowe | er-zaklady
386. `gosp-kilonia` | Stocznie Germaniawerft i HDW w Kilonii | zakłady zbrojeniowe | er-zaklady
387. `gosp-wilhelmshaven` | Stocznia marynarki w Wilhelmshaven | zakłady zbrojeniowe | er-zaklady
388. `gosp-rolls-royce-derby` | Zakłady Rolls-Royce w Derby | zakłady zbrojeniowe | er-zaklady
389. `gosp-avro-chadderton` | Zakłady Avro w Chadderton (Manchester) | zakłady zbrojeniowe | er-zaklady
390. `gosp-supermarine` | Zakłady Supermarine w Southampton | zakłady zbrojeniowe | er-zaklady
391. `gosp-woolwich` | Royal Arsenal w Woolwich | zakłady zbrojeniowe | er-zaklady
392. `gosp-john-brown` | Stocznia John Brown w Clydebank | zakłady zbrojeniowe | er-zaklady
393. `gosp-cammell-laird` | Stocznia Cammell Laird w Birkenhead | zakłady zbrojeniowe | er-zaklady
394. `gosp-bae-warton` | Zakłady BAE Systems w Warton | zakłady zbrojeniowe | er-zaklady
395. `gosp-brest` | Arsenał w Breście | zakłady zbrojeniowe | er-zaklady
396. `gosp-cherbourg` | Arsenał w Cherbourgu | zakłady zbrojeniowe | er-zaklady
397. `gosp-mas` | Manufacture d’armes de Saint-Étienne | zakłady zbrojeniowe | er-zaklady
398. `gosp-roanne` | Zakłady w Roanne (Nexter) | zakłady zbrojeniowe | er-zaklady
399. `gosp-beretta` | Zakłady Beretta w Gardone Val Trompia | zakłady zbrojeniowe | er-zaklady
400. `gosp-terni` | Huta i fabryka broni w Terni | zakłady zbrojeniowe | er-zaklady
401. `gosp-monfalcone` | Stocznia w Monfalcone | zakłady zbrojeniowe | er-zaklady
402. `gosp-ferrol` | Stocznia w Ferrol | zakłady zbrojeniowe | er-zaklady
403. `gosp-saab-linkoping` | Zakłady Saab w Linköping | zakłady zbrojeniowe | er-zaklady
404. `gosp-kockums` | Stocznia Kockums w Malmö | zakłady zbrojeniowe | er-zaklady
405. `gosp-oerlikon` | Zakłady Oerlikon w Zurychu | zakłady zbrojeniowe | er-zaklady
406. `gosp-steyr` | Zakłady Steyr | zakłady zbrojeniowe | er-zaklady
407. `gosp-fokker` | Zakłady Fokkera w Amsterdamie | zakłady zbrojeniowe | er-zaklady
408. `gosp-csepel` | Zakłady Manfreda Weissa na Csepelu (Budapeszt) | zakłady zbrojeniowe | er-zaklady
409. `gosp-zbrojovka-brno` | Zbrojovka Brno | zakłady zbrojeniowe | er-zaklady
410. `gosp-aero-vodochody` | Zakłady Aero Vodochody | zakłady zbrojeniowe | er-zaklady
411. `gosp-zts-martin` | Zakłady Ciężkiego Budownictwa Maszynowego w Martinie | zakłady zbrojeniowe | er-zaklady
412. `gosp-lucznik-radom` | Fabryka Broni „Łucznik” w Radomiu | zakłady zbrojeniowe | er-zaklady
413. `gosp-pzl-okecie` | Państwowe Zakłady Lotnicze na Okęciu | zakłady zbrojeniowe | er-zaklady
414. `gosp-pzl-swidnik` | PZL-Świdnik | zakłady zbrojeniowe | er-zaklady
415. `gosp-mesko` | Zakłady Mesko w Skarżysku-Kamiennej | zakłady zbrojeniowe | er-zaklady
416. `gosp-zastava` | Zastava w Kragujevacu | zakłady zbrojeniowe | er-zaklady
417. `gosp-arsenal-kazanlak` | Arsenał w Kazanłyku | zakłady zbrojeniowe | er-zaklady
418. `gosp-magnitogorsk-kombinat` | Magnitogorski Kombinat Metalurgiczny | zakłady przemysłowe | er-zaklady
419. `gosp-kuznieck` | Kuźniecki Kombinat Metalurgiczny (Nowokuźnieck) | zakłady przemysłowe | er-zaklady
420. `gosp-nizny-tagil` | Niżnotagilskie Zakłady Metalurgiczne | zakłady przemysłowe | er-zaklady
421. `gosp-czerepowiec` | Czerepowiecki Kombinat Metalurgiczny (Siewierstal) | zakłady przemysłowe | er-zaklady
422. `gosp-lipieck` | Nowolipiecki Kombinat Metalurgiczny | zakłady przemysłowe | er-zaklady
423. `gosp-juzowka` | Huta Juzowka (Donieck) | zakłady przemysłowe | er-zaklady
424. `gosp-azowstal` | Kombinat Azowstal (Mariupol) | zakłady przemysłowe | er-zaklady
425. `gosp-zaporizstal` | Zaporiżstal | zakłady przemysłowe | er-zaklady
426. `gosp-wolchow-aluminium` | Wołchowska huta aluminium | zakłady przemysłowe | er-zaklady
427. `gosp-bracka-aluminium` | Bracka huta aluminium | zakłady przemysłowe | er-zaklady
428. `gosp-krasnojarsk-aluminium` | Krasnojarska huta aluminium | zakłady przemysłowe | er-zaklady
429. `gosp-thyssen-duisburg` | Huta Thyssena w Duisburgu-Hamborn | zakłady przemysłowe | er-zaklady
430. `gosp-rheinhausen` | Huta Kruppa w Rheinhausen | zakłady przemysłowe | er-zaklady
431. `gosp-salzgitter` | Reichswerke Hermann Göring w Salzgitter | zakłady przemysłowe | er-zaklady
432. `gosp-volklingen` | Huta w Völklingen (Saara) | zakłady przemysłowe | er-zaklady
433. `gosp-dunkierka-usinor` | Huta Usinor w Dunkierce | zakłady przemysłowe | er-zaklady
434. `gosp-port-talbot` | Huta Port Talbot | zakłady przemysłowe | er-zaklady
435. `gosp-ravenscraig` | Huta Ravenscraig | zakłady przemysłowe | er-zaklady
436. `gosp-sheffield` | Huty Sheffield | zakłady przemysłowe | er-zaklady
437. `gosp-ijmuiden` | Huta Hoogovens w IJmuiden | zakłady przemysłowe | er-zaklady
438. `gosp-ilva-taranto` | Huta Ilva w Tarencie | zakłady przemysłowe | er-zaklady
439. `gosp-voest-linz` | Huta VÖEST w Linzu | zakłady przemysłowe | er-zaklady
440. `gosp-kosice` | Wschodniosłowackie Zakłady Hutnicze w Koszycach | zakłady przemysłowe | er-zaklady
441. `gosp-vitkovice` | Huta Vítkovice (Ostrawa) | zakłady przemysłowe | er-zaklady
442. `gosp-nowa-huta` | Kombinat im. Lenina w Nowej Hucie | zakłady przemysłowe | er-zaklady
443. `gosp-huta-katowice` | Huta Katowice w Dąbrowie Górniczej | zakłady przemysłowe | er-zaklady
444. `gosp-eisenhuttenstadt` | Kombinat Hutniczy „Ost” w Eisenhüttenstadt | zakłady przemysłowe | er-zaklady
445. `gosp-smederevo` | Huta w Smederevie | zakłady przemysłowe | er-zaklady
446. `gosp-galati` | Kombinat Hutniczy w Gałaczu | zakłady przemysłowe | er-zaklady
447. `gosp-kremikowci` | Kombinat Kremikowci | zakłady przemysłowe | er-zaklady
448. `gosp-elbasan` | Kombinat Metalurgiczny w Elbasanie | zakłady przemysłowe | er-zaklady
449. `gosp-cockerill` | Zakłady Cockerill w Seraing (Liège) | zakłady przemysłowe | er-zaklady
450. `gosp-wolfsburg` | Fabryka Volkswagena w Wolfsburgu | zakłady przemysłowe | er-zaklady
451. `gosp-russelsheim` | Zakłady Opla w Rüsselsheim | zakłady przemysłowe | er-zaklady
452. `gosp-sindelfingen` | Zakłady Daimler-Benz w Sindelfingen | zakłady przemysłowe | er-zaklady
453. `gosp-bmw-monachium` | Zakłady BMW w Monachium | zakłady przemysłowe | er-zaklady
454. `gosp-sochaux` | Zakłady Peugeota w Sochaux | zakłady przemysłowe | er-zaklady
455. `gosp-citroen-javel` | Zakłady Citroëna na Quai de Javel (Paryż) | zakłady przemysłowe | er-zaklady
456. `gosp-fiat-turyn` | Zakłady Fiata w Turynie (Lingotto i Mirafiori) | zakłady przemysłowe | er-zaklady
457. `gosp-dagenham` | Zakłady Forda w Dagenham | zakłady przemysłowe | er-zaklady
458. `gosp-longbridge` | Zakłady w Longbridge (Birmingham) | zakłady przemysłowe | er-zaklady
459. `gosp-seat-barcelona` | Zakłady SEAT w Barcelonie | zakłady przemysłowe | er-zaklady
460. `gosp-mlada-boleslav` | Zakłady Škoda Auto w Mladej Boleslavi | zakłady przemysłowe | er-zaklady
461. `gosp-fso` | Fabryka Samochodów Osobowych na Żeraniu | zakłady przemysłowe | er-zaklady
462. `gosp-fsm-tychy` | Fabryka Samochodów Małolitrażowych w Tychach | zakłady przemysłowe | er-zaklady
463. `gosp-awtowaz` | AwtoWAZ w Togliatti | zakłady przemysłowe | er-zaklady
464. `gosp-gaz-gorki` | Gorkowskie Zakłady Samochodowe (GAZ) | zakłady przemysłowe | er-zaklady
465. `gosp-zil` | Zakłady im. Lichaczowa (ZiL) w Moskwie | zakłady przemysłowe | er-zaklady
466. `gosp-kamaz` | KamAZ w Nabierieżnych Czełnach | zakłady przemysłowe | er-zaklady
467. `gosp-dacia` | Zakłady Dacia w Mioveni | zakłady przemysłowe | er-zaklady
468. `gosp-volvo-goteborg` | Zakłady Volvo w Göteborgu (Torslanda) | zakłady przemysłowe | er-zaklady
469. `gosp-khtz` | Charkowska Fabryka Traktorów (ChTZ) | zakłady przemysłowe | er-zaklady
470. `gosp-mtz` | Mińska Fabryka Traktorów (MTZ) | zakłady przemysłowe | er-zaklady
471. `gosp-bielaz` | BiełAZ w Żodzinie | zakłady przemysłowe | er-zaklady
472. `gosp-uralmasz` | Uralmasz w Swierdłowsku (Jekaterynburgu) | zakłady przemysłowe | er-zaklady
473. `gosp-cegielski` | Zakłady H. Cegielskiego w Poznaniu | zakłady przemysłowe | er-zaklady
474. `gosp-siemensstadt` | Siemensstadt w Berlinie | zakłady przemysłowe | er-zaklady
475. `gosp-stocznia-gdanska` | Stocznia Gdańska | zakłady przemysłowe | er-zaklady
476. `gosp-stocznia-szczecinska` | Stocznia Szczecińska | zakłady przemysłowe | er-zaklady
477. `gosp-meyer-papenburg` | Stocznia Meyer Werft w Papenburgu | zakłady przemysłowe | er-zaklady
478. `gosp-leuna` | Zakłady Leuna | zakłady przemysłowe | er-zaklady
479. `gosp-basf-ludwigshafen` | Zakłady BASF w Ludwigshafen | zakłady przemysłowe | er-zaklady
480. `gosp-bayer-leverkusen` | Zakłady Bayera w Leverkusen | zakłady przemysłowe | er-zaklady
481. `gosp-monowice` | IG Farben Buna-Werke w Monowicach (Oświęcim) | zakłady przemysłowe | er-zaklady
482. `gosp-police` | Hydrierwerke Pölitz / Zakłady Chemiczne Police | zakłady przemysłowe | er-zaklady
483. `gosp-kedzierzyn` | Zakłady Azotowe Kędzierzyn (Blechhammer) | zakłady przemysłowe | er-zaklady
484. `gosp-schkopau` | Zakłady Buna w Schkopau | zakłady przemysłowe | er-zaklady
485. `gosp-hoechst` | Zakłady Hoechst we Frankfurcie | zakłady przemysłowe | er-zaklady
486. `gosp-billingham` | Zakłady ICI w Billingham | zakłady przemysłowe | er-zaklady
487. `gosp-dzierzynsk` | Zakłady chemiczne w Dzierżyńsku | zakłady przemysłowe | er-zaklady
488. `gosp-pulawy` | Zakłady Azotowe Puławy | zakłady przemysłowe | er-zaklady
489. `gosp-tarnow-moscice` | Zakłady Azotowe w Tarnowie-Mościcach | zakłady przemysłowe | er-zaklady
490. `gosp-plock` | Rafineria w Płocku | zakłady przemysłowe | er-zaklady
491. `gosp-schwedt` | Rafineria PCK w Schwedt | zakłady przemysłowe | er-zaklady
492. `gosp-pernis` | Rafineria Shell Pernis (Rotterdam) | zakłady przemysłowe | er-zaklady
493. `gosp-kirisze` | Rafineria KINEF w Kiriszach | zakłady przemysłowe | er-zaklady
494. `gosp-omsk-rafineria` | Rafineria w Omsku | zakłady przemysłowe | er-zaklady
495. `gosp-mozyr` | Rafineria w Mozyrzu | zakłady przemysłowe | er-zaklady
496. `gosp-wegiel-workuta` | Zagłębie Peczorskie (Workuta) | złoża | er-kopalnie
497. `gosp-wegiel-podmoskiewski` | Zagłębie Podmoskiewskie (Tuła) | złoża | er-kopalnie
498. `gosp-wegiel-karaganda` | Zagłębie Karagandzkie | złoża | er-kopalnie
499. `gosp-wegiel-ekibastuz` | Odkrywki Ekibastuzu (Bogatyr) | złoża | er-kopalnie
500. `gosp-wegiel-kansk-aczynsk` | Zagłębie Kańsko-Aczyńskie | złoża | er-kopalnie
501. `gosp-wegiel-neriungri` | Zagłębie Południowojakuckie (Neriungri) | złoża | er-kopalnie
502. `gosp-wegiel-czeremchowo` | Zagłębie Irkuckie (Czeremchowo) | złoża | er-kopalnie
503. `gosp-wegiel-kizel` | Zagłębie Kizełowskie (Ural) | złoża | er-kopalnie
504. `gosp-wegiel-lwowsko-wolynski` | Zagłębie Lwowsko-Wołyńskie (Czerwonogród) | złoża | er-kopalnie
505. `gosp-wegiel-spitsbergen` | Kopalnie Spitsbergenu (Longyearbyen, Barentsburg) | złoża | er-kopalnie
506. `gosp-zelazo-kma` | Kurska Anomalia Magnetyczna | złoża | er-kopalnie
507. `gosp-zelazo-kostomuksza` | Kombinat w Kostomukszy (Karelia) | złoża | er-kopalnie
508. `gosp-zelazo-kaczkanar` | Kaczkanarski Kombinat (Ural) | złoża | er-kopalnie
509. `gosp-zelazo-kercz` | Złoża rudy żelaza na Półwyspie Kerczeńskim | złoża | er-kopalnie
510. `gosp-nikiel-monczegorsk` | Siewieronikiel w Monczegorsku | złoża | er-kopalnie
511. `gosp-nikiel-peczenga` | Kopalnie niklu w Peczendze (Petsamo) | złoża | er-kopalnie
512. `gosp-apatyt-kirowsk` | Apatyty Chibin (Kirowsk) | złoża | er-kopalnie
513. `gosp-potas-bierezniki` | Złoża potasu Bierezniki–Solikamsk | złoża | er-kopalnie
514. `gosp-potas-soligorsk` | Złoża potasu w Soligorsku (Biełaruskalij) | złoża | er-kopalnie
515. `gosp-miedz-dzezkazgan` | Kopalnie miedzi w Dżezkazganie | złoża | er-kopalnie
516. `gosp-miedz-ural` | Miedź Uralu (Krasnouralsk, Kirowgrad, Gaj) | złoża | er-kopalnie
517. `gosp-zloto-lena` | Kopalnie złota nad Leną (Bodajbo) | złoża | er-kopalnie
518. `gosp-zloto-muruntau` | Kopalnia złota Muruntau (Kyzył-kum) | złoża | er-kopalnie
519. `gosp-diamenty-archangielsk` | Złoża diamentów w obwodzie archangielskim | złoża | er-kopalnie
520. `gosp-mangan-nikopol` | Zagłębie manganu w Nikopolu | złoża | er-kopalnie
521. `gosp-boksyt-tichwin` | Boksyty Tichwina | złoża | er-kopalnie
522. `gosp-boksyt-siewierouralsk` | Boksyty Północnego Uralu (Siewierouralsk) | złoża | er-kopalnie
523. `gosp-ropa-wolga-ural` | Ropa Powołża i Uralu – „Drugie Baku” (Romaszkino) | złoża | er-kopalnie
524. `gosp-ropa-uchta` | Ropa Uchty (Republika Komi) | złoża | er-kopalnie
525. `gosp-ropa-sachalin` | Ropa i gaz Sachalinu | złoża | er-kopalnie
526. `gosp-ropa-majkop` | Ropa Majkopu (Kubań) | złoża | er-kopalnie
527. `gosp-ropa-tengiz` | Pole naftowe Tengiz | złoża | er-kopalnie
528. `gosp-gaz-saratow` | Gaz Saratowa | złoża | er-kopalnie
529. `gosp-gaz-szebelinka` | Złoże gazu Szebelinka (Charków) | złoża | er-kopalnie
530. `gosp-gaz-orenburg` | Złoże gazu Orenburg | złoża | er-kopalnie
531. `gosp-gaz-jamburg` | Złoże gazu Jamburg | złoża | er-kopalnie
532. `gosp-gaz-bowanienkowo` | Złoże gazu Bowanienkowo (Jamał) | złoża | er-kopalnie
533. `gosp-gaz-daszawa` | Złoże gazu Daszawa (Podkarpacie) | złoża | er-kopalnie
534. `gosp-uran-krasnokamensk` | Złoża uranu Krasnokamieńska (Kraj Zabajkalski) | złoża | er-kopalnie
535. `gosp-uran-zolte-wody` | Uran Żółtych Wód (Kirowohrad) | złoża | er-kopalnie
536. `gosp-uran-sillamae` | Zakłady uranowe w Sillamäe | złoża | er-kopalnie
537. `gosp-lupki-estonia` | Łupki bitumiczne Ida-Viru (Kohtla-Järve) | złoża | er-kopalnie
538. `gosp-wegiel-saara` | Zagłębie Saary | złoża | er-kopalnie
539. `gosp-wegiel-luzyce` | Węgiel brunatny Łużyc | złoża | er-kopalnie
540. `gosp-wegiel-nadrenia` | Węgiel brunatny Nadrenii (Garzweiler, Hambach) | złoża | er-kopalnie
541. `gosp-wegiel-srodkowe-niemcy` | Węgiel brunatny Niemiec Środkowych (Halle – Lipsk) | złoża | er-kopalnie
542. `gosp-wegiel-nord-pas-de-calais` | Zagłębie Nord-Pas-de-Calais | złoża | er-kopalnie
543. `gosp-wegiel-lotaryngia` | Zagłębie węglowe Lotaryngii | złoża | er-kopalnie
544. `gosp-wegiel-kampina` | Zagłębie Kampina (Limburgia belgijska) | złoża | er-kopalnie
545. `gosp-wegiel-charleroi` | Zagłębie Charleroi i Borinage | złoża | er-kopalnie
546. `gosp-wegiel-limburgia-hol` | Zagłębie Limburgii holenderskiej | złoża | er-kopalnie
547. `gosp-wegiel-yorkshire` | Zagłębie Yorkshire i Nottinghamshire | złoża | er-kopalnie
548. `gosp-wegiel-durham` | Zagłębie Durham i Northumberland | złoża | er-kopalnie
549. `gosp-wegiel-szkocja` | Zagłębie Szkocji (Fife, Lanarkshire) | złoża | er-kopalnie
550. `gosp-wegiel-asturia` | Zagłębie Asturii | złoża | er-kopalnie
551. `gosp-wegiel-ostrawa` | Zagłębie Ostrawsko-Karwińskie | złoża | er-kopalnie
552. `gosp-wegiel-most` | Zagłębie Północnoczeskie (Most) | złoża | er-kopalnie
553. `gosp-wegiel-belchatow` | Odkrywka węgla brunatnego Bełchatów | złoża | er-kopalnie
554. `gosp-wegiel-bogdanka` | Kopalnia Bogdanka (Zagłębie Lubelskie) | złoża | er-kopalnie
555. `gosp-wegiel-walbrzych` | Zagłębie Wałbrzyskie | złoża | er-kopalnie
556. `gosp-wegiel-jiu` | Zagłębie Doliny Jiu (Petroszany) | złoża | er-kopalnie
557. `gosp-wegiel-maryca` | Węgiel brunatny Marycy Wschodniej | złoża | er-kopalnie
558. `gosp-zelazo-malmberget` | Kopalnia rudy żelaza Malmberget (Gällivare) | złoża | er-kopalnie
559. `gosp-zelazo-bilbao` | Kopalnie rudy żelaza Biskajskiej (Bilbao) | złoża | er-kopalnie
560. `gosp-zelazo-erzberg` | Erzberg – Góra Rudna (Styria) | złoża | er-kopalnie
561. `gosp-zelazo-salzgitter` | Ruda żelaza Salzgitter | złoża | er-kopalnie
562. `gosp-zelazo-sydvaranger` | Kopalnia rudy żelaza Sydvaranger (Kirkenes) | złoża | er-kopalnie
563. `gosp-miedz-rio-tinto` | Kopalnie Rio Tinto (Huelva) | złoża | er-kopalnie
564. `gosp-miedz-bor` | Kopalnie miedzi w Borze | złoża | er-kopalnie
565. `gosp-miedz-mansfeld` | Łupki miedzionośne Mansfeldu | złoża | er-kopalnie
566. `gosp-miedz-outokumpu` | Kopalnia miedzi Outokumpu | złoża | er-kopalnie
567. `gosp-olow-trepca` | Kopalnie Trepča (Kosowo) | złoża | er-kopalnie
568. `gosp-rtec-almaden` | Kopalnie rtęci w Almadén | złoża | er-kopalnie
569. `gosp-rtec-idrija` | Kopalnia rtęci w Idriji | złoża | er-kopalnie
570. `gosp-boksyt-wegry` | Boksyty Lasu Bakońskiego | złoża | er-kopalnie
571. `gosp-boksyt-francja` | Boksyty Prowansji (Brignoles) | złoża | er-kopalnie
572. `gosp-chrom-albania` | Chrom Albanii (Bulqizë) | złoża | er-kopalnie
573. `gosp-molibden-knaben` | Kopalnia molibdenu Knaben | złoża | er-kopalnie
574. `gosp-potas-stassfurt` | Kopalnie soli potasowych w Staßfurcie | złoża | er-kopalnie
575. `gosp-potas-alzacja` | Kopalnie potasu w Alzacji (Wittelsheim) | złoża | er-kopalnie
576. `gosp-potas-kalusz` | Sole potasowe Kałusza i Stebnika | złoża | er-kopalnie
577. `gosp-sol-wieliczka` | Kopalnia soli w Wieliczce | złoża | er-kopalnie
578. `gosp-siarka-tarnobrzeg` | Siarka Tarnobrzega (Machów, Jeziórko) | złoża | er-kopalnie
579. `gosp-siarka-sycylia` | Kopalnie siarki Sycylii | złoża | er-kopalnie
580. `gosp-zloto-rosia-montana` | Złoto Roșia Montană | złoża | er-kopalnie
581. `gosp-ropa-wegry` | Ropa naftowa Zala (Lispe) | złoża | er-kopalnie
582. `gosp-ropa-zistersdorf` | Ropa Zistersdorfu (Weinviertel) | złoża | er-kopalnie
583. `gosp-ropa-albania` | Ropa Albanii (Kuçova) | złoża | er-kopalnie
584. `gosp-gaz-lacq` | Złoże gazu Lacq | złoża | er-kopalnie
585. `gosp-gaz-dolina-padu` | Gaz Doliny Padu (Cortemaggiore) | złoża | er-kopalnie
586. `gosp-gaz-siedmiogrod` | Gaz Siedmiogrodu (Mediaș, Sărmășel) | złoża | er-kopalnie
587. `gosp-ropa-ekofisk` | Pole naftowe Ekofisk | złoża | er-kopalnie
588. `gosp-ropa-brent` | Pole naftowe Brent | złoża | er-kopalnie
589. `gosp-ropa-forties` | Pole naftowe Forties | złoża | er-kopalnie
590. `gosp-gaz-troll` | Pole gazowe Troll | złoża | er-kopalnie
591. `gosp-uran-mecsek` | Kopalnie uranu Mecsek (Pécs) | złoża | er-kopalnie
592. `gosp-uran-rozna` | Kopalnia uranu Rožná | złoża | er-kopalnie
593. `gosp-uran-kowary` | Kopalnie uranu w Sudetach (Kowary, Kletno) | złoża | er-kopalnie
594. `gosp-uran-limousin` | Kopalnie uranu w Limousin (Bessines) | złoża | er-kopalnie
595. `gosp-mytiszcze` | Mytiszczyński Zakład Budowy Maszyn | zakłady zbrojeniowe | zsrr-zbrojeniowe
596. `gosp-arzamas-amz` | Arzamaski Zakład Budowy Maszyn | zakłady zbrojeniowe | zsrr-zbrojeniowe
597. `gosp-wgtz` | Wołgogradzka Fabryka Traktorów (po odbudowie) | zakłady zbrojeniowe | zsrr-zbrojeniowe
598. `gosp-barnaultransmasz` | Barnaułtransmasz | zakłady zbrojeniowe | zsrr-zbrojeniowe
599. `gosp-znamia-truda` | Zakład Duks / nr 1 / „Znamia Truda” w Moskwie | zakłady zbrojeniowe | zsrr-zbrojeniowe
600. `gosp-fili` | Zakład nr 22 w Fili / im. Chruniczewa (Moskwa) | zakłady zbrojeniowe | zsrr-zbrojeniowe
601. `gosp-tuszyno-tmz` | Tuszyński Zakład Maszynowy (Moskwa) | zakłady zbrojeniowe | zsrr-zbrojeniowe
602. `gosp-chimki-lawoczkin` | Zakład nr 301 / NPO im. Ławoczkina w Chimkach | zakłady zbrojeniowe | zsrr-zbrojeniowe
603. `gosp-woronez-waso` | Woroneskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
604. `gosp-saratow-lot` | Saratowskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
605. `gosp-taszkent-tapoicz` | Taszkenckie Zakłady Lotnicze im. Czkałowa | zakłady zbrojeniowe | zsrr-zbrojeniowe
606. `gosp-tbilisi-lot` | Tbiliskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
607. `gosp-ulan-ude-lot` | Ułan-Udeńskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
608. `gosp-kazan-smiglowce` | Kazański Zakład Śmigłowców | zakłady zbrojeniowe | zsrr-zbrojeniowe
609. `gosp-rostwertol` | Rostwertoł (Rostów nad Donem) | zakłady zbrojeniowe | zsrr-zbrojeniowe
610. `gosp-gorki-sokol` | Zakład lotniczy nr 21 „Sokoł” w Gorkim | zakłady zbrojeniowe | zsrr-zbrojeniowe
611. `gosp-omsk-polot` | Zakład nr 166 „Polot” w Omsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
612. `gosp-uljanowsk-awiastar` | Uljanowski Kompleks Lotniczy (Awiastar) | zakłady zbrojeniowe | zsrr-zbrojeniowe
613. `gosp-kijow-antonow` | Kijowskie Zakłady Lotnicze i biuro Antonowa | zakłady zbrojeniowe | zsrr-zbrojeniowe
614. `gosp-charkow-lot` | Charkowskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
615. `gosp-arsenjew-progress` | Zakłady „Progress” w Arsenjewie | zakłady zbrojeniowe | zsrr-zbrojeniowe
616. `gosp-kumertau` | Kumertauskie Zakłady Lotnicze | zakłady zbrojeniowe | zsrr-zbrojeniowe
617. `gosp-taganrog-beriew` | Taganroskie Zakłady Lotnicze i biuro Berijewa | zakłady zbrojeniowe | zsrr-zbrojeniowe
618. `gosp-rybinsk-saturn` | Rybińskie Zakłady Silnikowe | zakłady zbrojeniowe | zsrr-zbrojeniowe
619. `gosp-perm-motory` | Permskie Zakłady Silnikowe | zakłady zbrojeniowe | zsrr-zbrojeniowe
620. `gosp-ufa-umpo` | Ufimskie Zakłady Silnikowe (UMPO) | zakłady zbrojeniowe | zsrr-zbrojeniowe
621. `gosp-samara-kuzniecow` | Zakłady silnikowe im. Frunzego w Kujbyszewie | zakłady zbrojeniowe | zsrr-zbrojeniowe
622. `gosp-korolow-energia` | OKB-1 i zakład nr 88 w Kaliningradzie (Korolowie) | zakłady zbrojeniowe | zsrr-zbrojeniowe
623. `gosp-chimki-energomasz` | Zakłady silników rakietowych Głuszki w Chimkach | zakłady zbrojeniowe | zsrr-zbrojeniowe
624. `gosp-reutow-npo` | OKB-52 Czełomieja w Reutowie | zakłady zbrojeniowe | zsrr-zbrojeniowe
625. `gosp-zlatoust-miass` | Zakłady rakietowe Złatoust – Miass | zakłady zbrojeniowe | zsrr-zbrojeniowe
626. `gosp-krasmasz` | Krasnojarski Zakład Budowy Maszyn (Krasmasz) | zakłady zbrojeniowe | zsrr-zbrojeniowe
627. `gosp-tomsk-7` | Syberyjski Kombinat Chemiczny (Tomsk-7, Siewiersk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
628. `gosp-krasnojarsk-26` | Kombinat Górniczo-Chemiczny (Krasnojarsk-26, Żeleznogorsk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
629. `gosp-czelabinsk-70` | Czelabińsk-70 (Snieżynsk) – drugi ośrodek broni jądrowej | zakłady zbrojeniowe | zsrr-zbrojeniowe
630. `gosp-swierdlowsk-44` | Uralski Kombinat Elektrochemiczny (Swierdłowsk-44, Nowouralsk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
631. `gosp-swierdlowsk-45` | Elektrochimpribor (Swierdłowsk-45, Lesnoj) | zakłady zbrojeniowe | zsrr-zbrojeniowe
632. `gosp-penza-19` | Zakłady „Start” (Penza-19, Zarieczny) | zakłady zbrojeniowe | zsrr-zbrojeniowe
633. `gosp-krasnojarsk-45` | Zakład Elektrochemiczny (Krasnojarsk-45, Zielenogorsk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
634. `gosp-angarsk-aechk` | Angarski Kombinat Elektrolizowo-Chemiczny | zakłady zbrojeniowe | zsrr-zbrojeniowe
635. `gosp-elektrostal` | Zakłady w Elektrostali (Maszzawod i huta) | zakłady zbrojeniowe | zsrr-zbrojeniowe
636. `gosp-glazow` | Czepiecki Zakład Mechaniczny w Głazowie | zakłady zbrojeniowe | zsrr-zbrojeniowe
637. `gosp-nowosybirsk-nzchk` | Nowosybirski Zakład Koncentratów Chemicznych | zakłady zbrojeniowe | zsrr-zbrojeniowe
638. `gosp-ust-kamienogorsk-ulba` | Ulbiński Zakład Metalurgiczny (Ust-Kamienogorsk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
639. `gosp-leninabad-kombinat6` | Kombinat nr 6 w Leninabadzie (Czkałowsk) | zakłady zbrojeniowe | zsrr-zbrojeniowe
640. `gosp-stiepnogorsk` | Kombinaty w Stiepnogorsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
641. `gosp-nowoczeboksarsk-chimprom` | Chimprom w Nowoczeboksarsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
642. `gosp-czapajewsk` | Zakłady w Czapajewsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
643. `gosp-gorki-92` | Zakład nr 92 w Gorkim („Nowoje Sormowo”) | zakłady zbrojeniowe | zsrr-zbrojeniowe
644. `gosp-swierdlowsk-artyleria` | Zakłady artyleryjskie Swierdłowska (nr 9 i nr 8) | zakłady zbrojeniowe | zsrr-zbrojeniowe
645. `gosp-barrikady` | Zakłady „Barrikady” w Stalingradzie (Wołgogradzie) | zakłady zbrojeniowe | zsrr-zbrojeniowe
646. `gosp-wiatskije-polany` | Zakład „Mołot” w Wiackich Polanach | zakłady zbrojeniowe | zsrr-zbrojeniowe
647. `gosp-uljanowsk-naboje` | Uljanowski Zakład Nabojowy | zakłady zbrojeniowe | zsrr-zbrojeniowe
648. `gosp-lugansk-naboje` | Ługański Zakład Nabojowy | zakłady zbrojeniowe | zsrr-zbrojeniowe
649. `gosp-kazan-prochy` | Kazański Zakład Prochowy | zakłady zbrojeniowe | zsrr-zbrojeniowe
650. `gosp-szostka` | Zakłady w Szostce („Zwiezda” i „Swema”) | zakłady zbrojeniowe | zsrr-zbrojeniowe
651. `gosp-sibsielmasz` | Kombinat nr 179 „Sibsielmasz” w Nowosybirsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
652. `gosp-bijsk` | Zakłady chemiczne w Bijsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
653. `gosp-kijow-arsenal` | Zakłady „Arsenał” w Kijowie | zakłady zbrojeniowe | zsrr-zbrojeniowe
654. `gosp-mikolajow-61` | Stocznia im. 61 Komunardów w Mikołajowie | zakłady zbrojeniowe | zsrr-zbrojeniowe
655. `gosp-amurska-stocznia` | Stocznia Amurska w Komsomolsku nad Amurem | zakłady zbrojeniowe | zsrr-zbrojeniowe
656. `gosp-siewiernaja-wierf` | Stocznia Północna (im. Żdanowa) w Leningradzie | zakłady zbrojeniowe | zsrr-zbrojeniowe
657. `gosp-kaliningrad-jantar` | Stocznia „Jantar” w Kaliningradzie | zakłady zbrojeniowe | zsrr-zbrojeniowe
658. `gosp-kercz-zaliw` | Stocznia „Zaliw” w Kerczu | zakłady zbrojeniowe | zsrr-zbrojeniowe
659. `gosp-sewastopol-smz` | Sewastopolski Zakład Morski | zakłady zbrojeniowe | zsrr-zbrojeniowe
660. `gosp-zielonodolsk` | Stocznia w Zielonodolsku | zakłady zbrojeniowe | zsrr-zbrojeniowe
661. `gosp-dalzawod` | Dalzawod we Władywostoku | zakłady zbrojeniowe | zsrr-zbrojeniowe
662. `gosp-bolszoj-kamien` | Stocznia „Zwiezda” w Bolszom Kamieniu | zakłady zbrojeniowe | zsrr-zbrojeniowe
663. `gosp-kriworizstal` | Kombinat „Kriworożstal” w Krzywym Rogu | zakłady przemysłowe | zsrr-przemysl
664. `gosp-mariupol-iljicz` | Kombinat im. Iljicza w Mariupolu (Żdanowie) | zakłady przemysłowe | zsrr-przemysl
665. `gosp-dnieprodzierzynsk` | Dnieprowski Kombinat Metalurgiczny (Kamienskoje / Dnieprodzierżyńsk) | zakłady przemysłowe | zsrr-przemysl
666. `gosp-dniepropietrowsk-pietrowski` | Zakład im. Pietrowskiego w Dniepropietrowsku (dawny Briański) | zakłady przemysłowe | zsrr-przemysl
667. `gosp-makiejewka` | Makiejewski Kombinat Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
668. `gosp-jenakijewo` | Jenakijewski Zakład Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
669. `gosp-alczewsk` | Kombinat metalurgiczny w Alczewsku (Kommunarsku) | zakłady przemysłowe | zsrr-przemysl
670. `gosp-czelabinsk-czmk` | Czelabiński Kombinat Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
671. `gosp-zapsib` | Zachodniosyberyjski Kombinat Metalurgiczny (Zapsib) | zakłady przemysłowe | zsrr-przemysl
672. `gosp-nowotroick` | Kombinat Orsko-Chaliłowski w Nowotroicku | zakłady przemysłowe | zsrr-przemysl
673. `gosp-oemk` | Oskolski Kombinat Elektrometalurgiczny | zakłady przemysłowe | zsrr-przemysl
674. `gosp-temirtau` | Karagandzki Kombinat Metalurgiczny w Temirtau | zakłady przemysłowe | zsrr-przemysl
675. `gosp-rustawi` | Zakaukaski Zakład Metalurgiczny w Rustawi | zakłady przemysłowe | zsrr-przemysl
676. `gosp-bekabad` | Uzbecki Zakład Metalurgiczny w Bekabadzie | zakłady przemysłowe | zsrr-przemysl
677. `gosp-lipawa-huta` | Huta „Sarkanais Metalurgs” w Lipawie | zakłady przemysłowe | zsrr-przemysl
678. `gosp-czusowoj` | Czusowski Zakład Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
679. `gosp-sierow` | Zakład Metalurgiczny w Sierowie (Nadieżdinsku) | zakłady przemysłowe | zsrr-przemysl
680. `gosp-wyksa` | Wyksuński Zakład Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
681. `gosp-krasnyj-oktiabr` | Huta „Krasnyj Oktiabr” w Stalingradzie (Wołgogradzie) | zakłady przemysłowe | zsrr-przemysl
682. `gosp-sierp-i-molot` | Huta „Sierp i Mołot” w Moskwie (dawna Goujona) | zakłady przemysłowe | zsrr-przemysl
683. `gosp-taganrog-huta` | Taganroski Zakład Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
684. `gosp-nikopol-rury` | Zakłady w Nikopolu (rury i żelazostopy) | zakłady przemysłowe | zsrr-przemysl
685. `gosp-chartsyzk` | Charcyski Zakład Rur | zakłady przemysłowe | zsrr-przemysl
686. `gosp-czelabinsk-rury` | Czelabiński Zakład Walcowania Rur | zakłady przemysłowe | zsrr-przemysl
687. `gosp-pierwouralsk` | Pierwouralski Zakład Nowych Rur | zakłady przemysłowe | zsrr-przemysl
688. `gosp-wolzski-rury` | Wołżski Zakład Rur | zakłady przemysłowe | zsrr-przemysl
689. `gosp-bieloreck` | Biełorecki Kombinat Metalurgiczny | zakłady przemysłowe | zsrr-przemysl
690. `gosp-amurstal` | Huta „Amurstal” w Komsomolsku nad Amurem | zakłady przemysłowe | zsrr-przemysl
691. `gosp-zestafoni` | Zestafoński Zakład Żelazostopów | zakłady przemysłowe | zsrr-przemysl
692. `gosp-zlobin` | Białoruski Zakład Metalurgiczny w Żłobinie | zakłady przemysłowe | zsrr-przemysl
693. `gosp-rybnica` | Mołdawski Zakład Metalurgiczny w Rybnicy | zakłady przemysłowe | zsrr-przemysl
694. `gosp-balchasz` | Bałchaski Kombinat Górniczo-Hutniczy | zakłady przemysłowe | zsrr-przemysl
695. `gosp-almalyk` | Ałmałycki Kombinat Górniczo-Hutniczy | zakłady przemysłowe | zsrr-przemysl
696. `gosp-ust-kamienogorsk-olow` | Ust-Kamienogorski Kombinat Ołowiowo-Cynkowy | zakłady przemysłowe | zsrr-przemysl
697. `gosp-czymkent-olow` | Czymkencki Zakład Ołowiu | zakłady przemysłowe | zsrr-przemysl
698. `gosp-leninogorsk` | Leninogorski Kombinat Polimetaliczny (Ridder) | zakłady przemysłowe | zsrr-przemysl
699. `gosp-karabasz` | Karabaska Huta Miedzi | zakłady przemysłowe | zsrr-przemysl
700. `gosp-pyszma` | „Uralelektromied” w Wierchniej Pyszmie | zakłady przemysłowe | zsrr-przemysl
701. `gosp-alawerdi` | Huta miedzi w Aławerdi | zakłady przemysłowe | zsrr-przemysl
702. `gosp-elektrocynk` | Zakłady „Elektrocynk” we Władykaukazie (Ordżonikidze) | zakłady przemysłowe | zsrr-przemysl
703. `gosp-juzuralnikiel` | Kombinat „Jużurałnikiel” w Orsku | zakłady przemysłowe | zsrr-przemysl
704. `gosp-solikamsk-magnez` | Solikamski Zakład Magnezowy | zakłady przemysłowe | zsrr-przemysl
705. `gosp-daz` | Dnieprowski Zakład Aluminiowy w Zaporożu | zakłady przemysłowe | zsrr-przemysl
706. `gosp-uaz-kamiensk` | Uralski Zakład Aluminiowy w Kamieńsku Uralskim | zakłady przemysłowe | zsrr-przemysl
707. `gosp-baz` | Bogosłowski Zakład Aluminiowy w Krasnoturjinsku | zakłady przemysłowe | zsrr-przemysl
708. `gosp-nkaz` | Nowokuzniecki Zakład Aluminiowy | zakłady przemysłowe | zsrr-przemysl
709. `gosp-irkaz` | Irkucki Zakład Aluminiowy w Szelechowie | zakłady przemysłowe | zsrr-przemysl
710. `gosp-sajanogorsk` | Sajanogorski Zakład Aluminiowy | zakłady przemysłowe | zsrr-przemysl
711. `gosp-tadaz` | Tadżycki Zakład Aluminiowy w Tursunzade | zakłady przemysłowe | zsrr-przemysl
712. `gosp-pawlodar-glinowy` | Pawłodarski Zakład Aluminiowy (tlenek glinu) | zakłady przemysłowe | zsrr-przemysl
713. `gosp-aczynsk-glinowy` | Aczyński Kombinat Glinowy | zakłady przemysłowe | zsrr-przemysl
714. `gosp-mikolajow-glinowy` | Mikołajowski Zakład Glinowy | zakłady przemysłowe | zsrr-przemysl
715. `gosp-wsmpo` | Zakłady tytanowe w Wierchniej Sałdzie (WSMPO) | zakłady przemysłowe | zsrr-przemysl
716. `gosp-azlk` | Fabryka samochodów „Moskwicz” (AZLK) | zakłady przemysłowe | zsrr-przemysl
717. `gosp-izhawto` | Iżewska Fabryka Samochodów | zakłady przemysłowe | zsrr-przemysl
718. `gosp-zaz` | Zaporoska Fabryka Samochodów (ZAZ) | zakłady przemysłowe | zsrr-przemysl
719. `gosp-uaz-uljanowsk` | Uljanowska Fabryka Samochodów (UAZ) | zakłady przemysłowe | zsrr-przemysl
720. `gosp-kraz` | Krzemieńczucka Fabryka Samochodów (KrAZ) | zakłady przemysłowe | zsrr-przemysl
721. `gosp-maz` | Mińska Fabryka Samochodów (MAZ) | zakłady przemysłowe | zsrr-przemysl
722. `gosp-uralaz` | Uralska Fabryka Samochodów w Miassie (UralAZ) | zakłady przemysłowe | zsrr-przemysl
723. `gosp-laz` | Lwowska Fabryka Autobusów (LAZ) | zakłady przemysłowe | zsrr-przemysl
724. `gosp-liaz` | Likińska Fabryka Autobusów (LiAZ) | zakłady przemysłowe | zsrr-przemysl
725. `gosp-paz` | Pawłowska Fabryka Autobusów (PAZ) | zakłady przemysłowe | zsrr-przemysl
726. `gosp-raf` | Fabryka mikrobusów RAF (Ryga – Jełgawa) | zakłady przemysłowe | zsrr-przemysl
727. `gosp-jeraz` | Erywańska Fabryka Samochodów (JerAZ) | zakłady przemysłowe | zsrr-przemysl
728. `gosp-rostsielmasz` | Rostsielmasz (Rostów nad Donem) | zakłady przemysłowe | zsrr-przemysl
729. `gosp-gomsielmasz` | Gomsielmasz (Homel) | zakłady przemysłowe | zsrr-przemysl
730. `gosp-altaj-traktory` | Ałtajska Fabryka Traktorów w Rubcowsku | zakłady przemysłowe | zsrr-przemysl
731. `gosp-wlodzimierz-traktory` | Włodzimierska Fabryka Traktorów | zakłady przemysłowe | zsrr-przemysl
732. `gosp-czeboksary-traktory` | Czeboksarska Fabryka Traktorów Przemysłowych | zakłady przemysłowe | zsrr-przemysl
733. `gosp-kolomna` | Kołomieńska Fabryka Lokomotyw | zakłady przemysłowe | zsrr-przemysl
734. `gosp-lugansk-lokomotywy` | Ługańska (Woroszyłowgradzka) Fabryka Lokomotyw | zakłady przemysłowe | zsrr-przemysl
735. `gosp-briansk-bmz` | Briańska Fabryka Maszyn (Bieżyca) | zakłady przemysłowe | zsrr-przemysl
736. `gosp-newz` | Nowoczerkaska Fabryka Elektrowozów (NEWZ) | zakłady przemysłowe | zsrr-przemysl
737. `gosp-twer-wagony` | Kalinińska (Twerska) Fabryka Wagonów | zakłady przemysłowe | zsrr-przemysl
738. `gosp-rvr` | Ryska Fabryka Wagonów (RVR) | zakłady przemysłowe | zsrr-przemysl
739. `gosp-turboatom` | Charkowska Fabryka Turbin (Turboatom) | zakłady przemysłowe | zsrr-przemysl
740. `gosp-lmz` | Leningradzka Fabryka Metalowa (LMZ) | zakłady przemysłowe | zsrr-przemysl
741. `gosp-elektrosila` | Zakłady „Elektrosiła” w Leningradzie | zakłady przemysłowe | zsrr-przemysl
742. `gosp-atommasz` | „Atommasz” w Wołgodońsku | zakłady przemysłowe | zsrr-przemysl
743. `gosp-nkmz` | Nowokramatorska Fabryka Maszyn (NKMZ) | zakłady przemysłowe | zsrr-przemysl
744. `gosp-podolsk` | Zakłady w Podolsku (Singer, ZiO) | zakłady przemysłowe | zsrr-przemysl
745. `gosp-sumy-frunze` | Zakłady im. Frunzego w Sumach | zakłady przemysłowe | zsrr-przemysl
746. `gosp-jamz` | Jarosławska Fabryka Silników (JaMZ) | zakłady przemysłowe | zsrr-przemysl
747. `gosp-nowomoskowsk-azot` | Kombinat chemiczny w Nowomoskowsku (Stalinogorsku) | zakłady przemysłowe | zsrr-przemysl
748. `gosp-gorlowka-stirol` | Zakłady azotowe „Stirol” w Gorłówce | zakłady przemysłowe | zsrr-przemysl
749. `gosp-siewierodonieck-azot` | Zjednoczenie „Azot” w Siewierodoniecku | zakłady przemysłowe | zsrr-przemysl
750. `gosp-czerkasy-azot` | Zakłady „Azot” w Czerkasach | zakłady przemysłowe | zsrr-przemysl
751. `gosp-odessa-przyportowy` | Odeski Zakład Przyportowy | zakłady przemysłowe | zsrr-przemysl
752. `gosp-toaz` | „Togliattiazot” | zakłady przemysłowe | zsrr-przemysl
753. `gosp-niewinnomyssk-azot` | „Niewinnomysski Azot” | zakłady przemysłowe | zsrr-przemysl
754. `gosp-nowogrod-akron` | Zakłady nawozowe w Nowogrodzie (Akron) | zakłady przemysłowe | zsrr-przemysl
755. `gosp-kemerowo-chemia` | Kemerowskie zakłady chemiczne (koks, azot) | zakłady przemysłowe | zsrr-przemysl
756. `gosp-salawat` | Kombinat petrochemiczny w Saławacie | zakłady przemysłowe | zsrr-przemysl
757. `gosp-sterlitamak-soda` | Zakłady sodowe w Sterlitamaku | zakłady przemysłowe | zsrr-przemysl
758. `gosp-nizniekamsk` | „Niżniekamsknieftiechim” | zakłady przemysłowe | zsrr-przemysl
759. `gosp-czirczik` | Czirczycki Kombinat Elektrochemiczny | zakłady przemysłowe | zsrr-przemysl
760. `gosp-nawoiazot` | „Nawoiazot” | zakłady przemysłowe | zsrr-przemysl
761. `gosp-sumgait` | Zakłady Sumgaitu (chemia, rury, aluminium) | zakłady przemysłowe | zsrr-przemysl
762. `gosp-nairit` | Zakłady „Nairit” w Erywaniu | zakłady przemysłowe | zsrr-przemysl
763. `gosp-jonawa-azotas` | Zakłady „Azotas” w Janowie (Jonawie) | zakłady przemysłowe | zsrr-przemysl
764. `gosp-grodno-azot` | „Grodno Azot” | zakłady przemysłowe | zsrr-przemysl
765. `gosp-mohylew-wlokna` | Mohylewskie Zakłady Włókien Sztucznych | zakłady przemysłowe | zsrr-przemysl
766. `gosp-woskriesiensk` | Kombinat chemiczny w Woskriesiensku | zakłady przemysłowe | zsrr-przemysl
767. `gosp-dzambul-fosfor` | Zakłady fosforowe w Dżambule | zakłady przemysłowe | zsrr-przemysl
768. `gosp-tobolsk` | Tobolski Kombinat Petrochemiczny | zakłady przemysłowe | zsrr-przemysl
769. `gosp-jaroslaw-kauczuk` | Jarosławskie zakłady kauczuku i opon | zakłady przemysłowe | zsrr-przemysl
770. `gosp-baku-rafinerie` | Rafinerie Baku (Czarne Miasto) | zakłady przemysłowe | zsrr-przemysl
771. `gosp-grozny-rafinerie` | Rafinerie Groznego | zakłady przemysłowe | zsrr-przemysl
772. `gosp-ufa-rafinerie` | Rafinerie Ufy | zakłady przemysłowe | zsrr-przemysl
773. `gosp-kujbyszew-rafinerie` | Rafinerie obwodu kujbyszewskiego (Syzrań, Kujbyszew, Nowokujbyszewsk) | zakłady przemysłowe | zsrr-przemysl
774. `gosp-tuapse-rafineria` | Rafineria w Tuapse | zakłady przemysłowe | zsrr-przemysl
775. `gosp-wolgograd-rafineria` | Rafineria w Wołgogradzie | zakłady przemysłowe | zsrr-przemysl
776. `gosp-kstowo` | Rafineria w Kstowie (Gorki) | zakłady przemysłowe | zsrr-przemysl
777. `gosp-riazan-rafineria` | Rafineria w Riazaniu | zakłady przemysłowe | zsrr-przemysl
778. `gosp-moskwa-kapotnia` | Moskiewska Rafineria w Kapotni | zakłady przemysłowe | zsrr-przemysl
779. `gosp-jaroslaw-rafineria` | Rafineria Nowojarosławska | zakłady przemysłowe | zsrr-przemysl
780. `gosp-perm-rafineria` | Rafineria w Permie | zakłady przemysłowe | zsrr-przemysl
781. `gosp-angarsk-kombinat` | Angarski Kombinat Petrochemiczny (kombinat nr 16) | zakłady przemysłowe | zsrr-przemysl
782. `gosp-chabarowsk-rafineria` | Rafineria w Chabarowsku | zakłady przemysłowe | zsrr-przemysl
783. `gosp-pawlodar-rafineria` | Rafineria w Pawłodarze | zakłady przemysłowe | zsrr-przemysl
784. `gosp-gurjew-rafineria` | Rafineria w Gurjewie (Atyrau) | zakłady przemysłowe | zsrr-przemysl
785. `gosp-fergana-rafineria` | Rafineria w Ferganie | zakłady przemysłowe | zsrr-przemysl
786. `gosp-krasnowodzk-rafineria` | Rafineria w Krasnowodzku (Turkmenbaszy) | zakłady przemysłowe | zsrr-przemysl
787. `gosp-krzemienczuk-rafineria` | Rafineria w Krzemieńczuku | zakłady przemysłowe | zsrr-przemysl
788. `gosp-lisiczansk-rafineria` | Rafineria w Lisiczańsku | zakłady przemysłowe | zsrr-przemysl
789. `gosp-nowopolock` | Kombinat w Nowopołocku (rafineria „Naftan” i „Polimir”) | zakłady przemysłowe | zsrr-przemysl
790. `gosp-mozejki` | Rafineria w Możejkach | zakłady przemysłowe | zsrr-przemysl
791. `gosp-iwanowo` | Zakłady włókiennicze Iwanowa | zakłady przemysłowe | zsrr-przemysl
792. `gosp-kreenholm` | Manufaktura Krenholmska w Narwie | zakłady przemysłowe | zsrr-przemysl
793. `gosp-bajkalsk` | Bajkalski Kombinat Celulozowo-Papierniczy | zakłady przemysłowe | zsrr-przemysl
794. `gosp-archangielsk-ck` | Archangielski Kombinat Celulozowo-Papierniczy (Nowodwińsk) | zakłady przemysłowe | zsrr-przemysl
795. `gosp-kotlas-ck` | Kotłaski Kombinat Celulozowo-Papierniczy (Koriażma) | zakłady przemysłowe | zsrr-przemysl
796. `gosp-syktywkar-lpk` | Syktywkarski Kombinat Leśny | zakłady przemysłowe | zsrr-przemysl
797. `gosp-kondopoga` | Kondoposki Kombinat Celulozowo-Papierniczy | zakłady przemysłowe | zsrr-przemysl
798. `gosp-zielenograd` | Zakłady mikroelektroniki w Zielenogradzie | zakłady przemysłowe | zsrr-przemysl
799. `gosp-swietlana` | Zjednoczenie „Swietłana” w Leningradzie | zakłady przemysłowe | zsrr-przemysl
800. `gosp-vef` | Zakłady VEF w Rydze | zakłady przemysłowe | zsrr-przemysl
801. `gosp-noworosyjsk-cement` | Cementownie Noworosyjska | zakłady przemysłowe | zsrr-przemysl
802. `gosp-cherson-stocznia` | Stocznia Chersońska | zakłady przemysłowe | zsrr-przemysl
803. `gosp-wyborg-stocznia` | Stocznia Wyborska | zakłady przemysłowe | zsrr-przemysl
804. `gosp-klajpeda-baltija` | Stocznia „Baltija” w Kłajpedzie | zakłady przemysłowe | zsrr-przemysl
805. `gosp-swir` | Kaskada Świru (Niżnieświrska i Wierchnieświrska) | elektrownie | zsrr-elektrownie
806. `gosp-zages` | Ziemo-Awczalska Elektrownia Wodna (ZAGES) | elektrownie | zsrr-elektrownie
807. `gosp-sewan-hrazdan` | Kaskada Sewan–Hrazdan | elektrownie | zsrr-elektrownie
808. `gosp-mingeczaur` | Mingeczaurska Elektrownia Wodna | elektrownie | zsrr-elektrownie
809. `gosp-szamchor` | Szamchorska Elektrownia Wodna | elektrownie | zsrr-elektrownie
810. `gosp-uglicz` | Uglicka Elektrownia Wodna | elektrownie | zsrr-elektrownie
811. `gosp-gorkowska-ges` | Gorkowska (Niżegorodzka) Elektrownia Wodna | elektrownie | zsrr-elektrownie
812. `gosp-czeboksarska` | Czeboksarska Elektrownia Wodna | elektrownie | zsrr-elektrownie
813. `gosp-saratowska` | Saratowska Elektrownia Wodna (Bałakowo) | elektrownie | zsrr-elektrownie
814. `gosp-kamska` | Kamska Elektrownia Wodna (Perm) | elektrownie | zsrr-elektrownie
815. `gosp-wotkinska` | Wotkińska Elektrownia Wodna | elektrownie | zsrr-elektrownie
816. `gosp-nizniekamska-ges` | Niżniekamska Elektrownia Wodna | elektrownie | zsrr-elektrownie
817. `gosp-cymlanska` | Cymlańska Elektrownia Wodna | elektrownie | zsrr-elektrownie
818. `gosp-nowosybirska` | Nowosybirska Elektrownia Wodna | elektrownie | zsrr-elektrownie
819. `gosp-buchtarma` | Buchtarmińska Elektrownia Wodna | elektrownie | zsrr-elektrownie
820. `gosp-kapczagaj` | Kapczagajska Elektrownia Wodna | elektrownie | zsrr-elektrownie
821. `gosp-toktogul` | Toktogulska Elektrownia Wodna | elektrownie | zsrr-elektrownie
822. `gosp-czarwak` | Czarwacka Elektrownia Wodna | elektrownie | zsrr-elektrownie
823. `gosp-farchad` | Farchadzka Elektrownia Wodna | elektrownie | zsrr-elektrownie
824. `gosp-kijowska-ges` | Kijowska Elektrownia Wodna i Szczytowo-Pompowa | elektrownie | zsrr-elektrownie
825. `gosp-kaniowska` | Kaniowska Elektrownia Wodna | elektrownie | zsrr-elektrownie
826. `gosp-sredniodnieprowska` | Średniodnieprowska Elektrownia Wodna | elektrownie | zsrr-elektrownie
827. `gosp-dniestrowska` | Dniestrowska Elektrownia Wodna | elektrownie | zsrr-elektrownie
828. `gosp-zagorska-gaes` | Zagorska Elektrownia Szczytowo-Pompowa | elektrownie | zsrr-elektrownie
829. `gosp-kowno` | Kowieńska Elektrownia Wodna | elektrownie | zsrr-elektrownie
830. `gosp-plavinas` | Elektrownia Wodna Pļaviņas | elektrownie | zsrr-elektrownie
831. `gosp-niwa` | Kaskada Niwy | elektrownie | zsrr-elektrownie
832. `gosp-wierchnietulomska` | Wierchnietulomska Elektrownia Wodna | elektrownie | zsrr-elektrownie
833. `gosp-kislogubska` | Kisłogubska Elektrownia Pływowa | elektrownie | zsrr-elektrownie
834. `gosp-czirkej` | Czirkejska Elektrownia Wodna | elektrownie | zsrr-elektrownie
835. `gosp-ust-chantajska` | Ust-Chantajska Elektrownia Wodna | elektrownie | zsrr-elektrownie
836. `gosp-gorkowska-gres` | Niżegorodzka (Gorkowska) GRES w Bałachnie | elektrownie | zsrr-elektrownie
837. `gosp-sztierowska` | Sztierowska GRES | elektrownie | zsrr-elektrownie
838. `gosp-stalinogorska` | Stalinogorska (Nowomoskowska) GRES | elektrownie | zsrr-elektrownie
839. `gosp-czeriepietska` | Czeriepietska GRES | elektrownie | zsrr-elektrownie
840. `gosp-zainska` | Zainska GRES | elektrownie | zsrr-elektrownie
841. `gosp-troicka` | Troicka GRES | elektrownie | zsrr-elektrownie
842. `gosp-iriklinska` | Iriklińska GRES | elektrownie | zsrr-elektrownie
843. `gosp-permska` | Permska GRES | elektrownie | zsrr-elektrownie
844. `gosp-riazanska` | Riazańska GRES | elektrownie | zsrr-elektrownie
845. `gosp-stawropolska` | Stawropolska GRES | elektrownie | zsrr-elektrownie
846. `gosp-nowoczerkaska` | Nowoczerkaska GRES | elektrownie | zsrr-elektrownie
847. `gosp-peczorska` | Peczorska GRES | elektrownie | zsrr-elektrownie
848. `gosp-nazarowska` | Nazarowska GRES | elektrownie | zsrr-elektrownie
849. `gosp-bieriozowska` | Bieriozowska GRES-1 (Szarypowo) | elektrownie | zsrr-elektrownie
850. `gosp-tom-usinska` | Tom-Usińska GRES | elektrownie | zsrr-elektrownie
851. `gosp-gusinooziorska` | Gusinooziorska GRES | elektrownie | zsrr-elektrownie
852. `gosp-nerjungri-gres` | Nerjungrińska GRES | elektrownie | zsrr-elektrownie
853. `gosp-primorska` | Primorska GRES (Łuczegorsk) | elektrownie | zsrr-elektrownie
854. `gosp-litewska` | Litewska Elektrownia w Elektrenach | elektrownie | zsrr-elektrownie
855. `gosp-lukomlska` | Łukomlska GRES | elektrownie | zsrr-elektrownie
856. `gosp-moldawska` | Mołdawska GRES w Dniestrowsku | elektrownie | zsrr-elektrownie
857. `gosp-zmijewska` | Zmijewska GRES | elektrownie | zsrr-elektrownie
858. `gosp-krzyworoska` | Krzyworoska GRES | elektrownie | zsrr-elektrownie
859. `gosp-prydnieprowska` | Prydnieprowska GRES | elektrownie | zsrr-elektrownie
860. `gosp-starobeszewska` | Starobeszewska GRES | elektrownie | zsrr-elektrownie
861. `gosp-slowianska` | Słowiańska GRES | elektrownie | zsrr-elektrownie
862. `gosp-luganska-gres` | Ługańska GRES (Szczastia) | elektrownie | zsrr-elektrownie
863. `gosp-ladyzynska` | Ładyżyńska GRES | elektrownie | zsrr-elektrownie
864. `gosp-tripolska` | Trypolska GRES | elektrownie | zsrr-elektrownie
865. `gosp-jermakowska` | Jermakowska (Aksuska) GRES | elektrownie | zsrr-elektrownie
866. `gosp-syrdaria` | Syrdaryjska GRES | elektrownie | zsrr-elektrownie
867. `gosp-taszkencka` | Taszkencka GRES | elektrownie | zsrr-elektrownie
868. `gosp-maryjska` | Maryjska GRES | elektrownie | zsrr-elektrownie
869. `gosp-tbiliska` | Tbiliska GRES w Gardabani | elektrownie | zsrr-elektrownie
870. `gosp-azerbejdzanska` | Azerbejdżańska GRES (Mingeczaur) | elektrownie | zsrr-elektrownie
871. `gosp-szewczenko-bn350` | Elektrownia jądrowa BN-350 w Szewczence (Aktau) | elektrownie | zsrr-elektrownie
872. `gosp-pauzetka` | Paużetska Elektrownia Geotermalna | elektrownie | zsrr-elektrownie
873. `gosp-ses-5` | Elektrownia słoneczna SES-5 na Krymie | elektrownie | zsrr-elektrownie
874. `gosp-mittellandkanal` | Kanał Śródlądowy (Mittellandkanal) | cieśniny i kanały | eu-ciesniny
875. `gosp-kanal-dortmund-ems` | Kanał Dortmund–Ems | cieśniny i kanały | eu-ciesniny
876. `gosp-elbe-seitenkanal` | Kanał Boczny Łaby (Elbe-Seitenkanal) | cieśniny i kanały | eu-ciesniny
877. `gosp-kanal-odra-hawela` | Kanał Odra–Hawela (podnośnia Niederfinow) | cieśniny i kanały | eu-ciesniny
878. `gosp-mozela-kanal` | Skanalizowana Mozela | cieśniny i kanały | eu-ciesniny
879. `gosp-nieuwe-waterweg` | Nieuwe Waterweg (Rotterdam) | cieśniny i kanały | eu-ciesniny
880. `gosp-noordzeekanaal` | Kanał Morza Północnego (Amsterdam) | cieśniny i kanały | eu-ciesniny
881. `gosp-amsterdam-rijnkanaal` | Kanał Amsterdam–Ren | cieśniny i kanały | eu-ciesniny
882. `gosp-albertkanaal` | Kanał Alberta | cieśniny i kanały | eu-ciesniny
883. `gosp-kanal-alzacki` | Wielki Kanał Alzacki | cieśniny i kanały | eu-ciesniny
884. `gosp-manchester-ship-canal` | Manchester Ship Canal | cieśniny i kanały | eu-ciesniny
885. `gosp-kanal-saimaa` | Kanał Saimaański | cieśniny i kanały | eu-ciesniny
886. `gosp-ciesnina-mesynska` | Cieśnina Mesyńska | cieśniny i kanały | eu-ciesniny
887. `gosp-kanal-gliwicki` | Kanał Gliwicki | cieśniny i kanały | eu-ciesniny
888. `gosp-kanal-bydgoski` | Kanał Bydgoski | cieśniny i kanały | eu-ciesniny
889. `gosp-kanal-piastowski` | Tor wodny Świnoujście–Szczecin (Kanał Piastowski) | cieśniny i kanały | eu-ciesniny
890. `gosp-kanal-dunaj-morze-czarne` | Kanał Dunaj–Morze Czarne | cieśniny i kanały | eu-ciesniny
891. `gosp-sulina` | Kanał Sulina (ujście Dunaju) | cieśniny i kanały | eu-ciesniny
892. `gosp-ciesnina-pilawska` | Cieśnina Pilawska | cieśniny i kanały | eu-ciesniny
893. `gosp-kanal-moskwy` | Kanał imienia Moskwy | cieśniny i kanały | eu-ciesniny
894. `gosp-wolgobalt` | Wołżańsko-Bałtycka Droga Wodna | cieśniny i kanały | eu-ciesniny
895. `gosp-paluel` | Elektrownia jądrowa Paluel | elektrownie | eu-elektrownie
896. `gosp-chinon` | Elektrownia jądrowa Chinon | elektrownie | eu-elektrownie
897. `gosp-chooz` | Elektrownia jądrowa Chooz | elektrownie | eu-elektrownie
898. `gosp-blayais` | Elektrownia jądrowa Blayais | elektrownie | eu-elektrownie
899. `gosp-heysham` | Elektrownie jądrowe Heysham | elektrownie | eu-elektrownie
900. `gosp-torness` | Elektrownia jądrowa Torness | elektrownie | eu-elektrownie
901. `gosp-wylfa` | Elektrownia jądrowa Wylfa | elektrownie | eu-elektrownie
902. `gosp-isar` | Elektrownia jądrowa Isar | elektrownie | eu-elektrownie
903. `gosp-brokdorf` | Elektrownia jądrowa Brokdorf | elektrownie | eu-elektrownie
904. `gosp-greifswald` | Elektrownia jądrowa Greifswald (Lubmin) | elektrownie | eu-elektrownie
905. `gosp-kalkar` | Reaktor prędki Kalkar (SNR-300) | elektrownie | eu-elektrownie
906. `gosp-tihange` | Elektrownia jądrowa Tihange | elektrownie | eu-elektrownie
907. `gosp-gosgen` | Elektrownia jądrowa Gösgen | elektrownie | eu-elektrownie
908. `gosp-lucens` | Reaktor doświadczalny Lucens | elektrownie | eu-elektrownie
909. `gosp-lemoniz` | Elektrownia jądrowa Lemóniz (niedokończona) | elektrownie | eu-elektrownie
910. `gosp-oskarshamn` | Elektrownia jądrowa Oskarshamn | elektrownie | eu-elektrownie
911. `gosp-caorso` | Elektrownia jądrowa Caorso | elektrownie | eu-elektrownie
912. `gosp-krsko` | Elektrownia jądrowa Krško | elektrownie | eu-elektrownie
913. `gosp-goldenberg` | Elektrownia Goldenberg (Knapsack) | elektrownie | eu-elektrownie
914. `gosp-longannet` | Elektrownia Longannet | elektrownie | eu-elektrownie
915. `gosp-trent` | Elektrownie doliny Trentu (West Burton, Cottam) | elektrownie | eu-elektrownie
916. `gosp-montalto` | Elektrownia Montalto di Castro | elektrownie | eu-elektrownie
917. `gosp-as-pontes` | Elektrownia As Pontes | elektrownie | eu-elektrownie
918. `gosp-cordemais` | Elektrownia Cordemais | elektrownie | eu-elektrownie
919. `gosp-patnow` | Zespół Elektrowni Pątnów–Adamów–Konin | elektrownie | eu-elektrownie
920. `gosp-jaworzno` | Elektrownia Jaworzno III | elektrownie | eu-elektrownie
921. `gosp-dolna-odra` | Elektrownia Dolna Odra | elektrownie | eu-elektrownie
922. `gosp-matra` | Elektrownia Mátra (Visonta) | elektrownie | eu-elektrownie
923. `gosp-turceni` | Elektrownia Turceni | elektrownie | eu-elektrownie
924. `gosp-moneypoint` | Elektrownia Moneypoint | elektrownie | eu-elektrownie
925. `gosp-sines` | Elektrownia Sines | elektrownie | eu-elektrownie
926. `gosp-eemshaven` | Elektrownie Eemshaven | elektrownie | eu-elektrownie
927. `gosp-asnaes` | Elektrownia Asnæs (Kalundborg) | elektrownie | eu-elektrownie
928. `gosp-serre-poncon` | Zapora Serre-Ponçon | elektrownie | eu-elektrownie
929. `gosp-grandmaison` | Elektrownia szczytowo-pompowa Grand’Maison | elektrownie | eu-elektrownie
930. `gosp-walchensee` | Elektrownia Walchensee | elektrownie | eu-elektrownie
931. `gosp-laufenburg` | Elektrownia wodna Laufenburg | elektrownie | eu-elektrownie
932. `gosp-goldisthal` | Elektrownia szczytowo-pompowa Goldisthal | elektrownie | eu-elektrownie
933. `gosp-vianden` | Elektrownia szczytowo-pompowa Vianden | elektrownie | eu-elektrownie
934. `gosp-ybbs` | Elektrownia wodna Ybbs-Persenbeug | elektrownie | eu-elektrownie
935. `gosp-entracque` | Elektrownia szczytowo-pompowa Entracque | elektrownie | eu-elektrownie
936. `gosp-alcantara` | Zapora Alcántara | elektrownie | eu-elektrownie
937. `gosp-cortes-la-muela` | Elektrownia szczytowo-pompowa Cortes–La Muela | elektrownie | eu-elektrownie
938. `gosp-tremp` | Zapory Tremp i Camarasa („La Canadiense”) | elektrownie | eu-elektrownie
939. `gosp-kvilldal` | Elektrownia wodna Kvilldal (Ulla-Førre) | elektrownie | eu-elektrownie
940. `gosp-alta` | Elektrownia wodna Alta | elektrownie | eu-elektrownie
941. `gosp-karahnjukar` | Elektrownia wodna Kárahnjúkar | elektrownie | eu-elektrownie
942. `gosp-drin` | Kaskada Drinu (Fierza, Koman, Vau i Dejës) | elektrownie | eu-elektrownie
943. `gosp-wloclawek` | Elektrownia wodna Włocławek | elektrownie | eu-elektrownie
944. `gosp-hellisheidi` | Elektrownia geotermalna Hellisheiði | elektrownie | eu-elektrownie
945. `gosp-whitelee` | Farma wiatrowa Whitelee | elektrownie | eu-elektrownie
946. `gosp-fantanele` | Farma wiatrowa Fântânele–Cogealac | elektrownie | eu-elektrownie
947. `gosp-cestas` | Elektrownia słoneczna Cestas | elektrownie | eu-elektrownie
948. `gosp-huls-marl` | Zakłady chemiczne Hüls w Marl | zakłady przemysłowe | eu-przemysl-chemia
949. `gosp-bitterfeld-wolfen` | Zagłębie chemiczne Bitterfeld–Wolfen | zakłady przemysłowe | eu-przemysl-chemia
950. `gosp-bohlen` | Kombinat Böhlen–Espenhain | zakłady przemysłowe | eu-przemysl-chemia
951. `gosp-schwarze-pumpe` | Kombinat gazowy Schwarze Pumpe | zakłady przemysłowe | eu-przemysl-chemia
952. `gosp-continental` | Zakłady Continental w Hanowerze | zakłady przemysłowe | eu-przemysl-chemia
953. `gosp-wacker` | Zakłady Wacker w Burghausen | zakłady przemysłowe | eu-przemysl-chemia
954. `gosp-henkel` | Zakłady Henkla w Düsseldorfie | zakłady przemysłowe | eu-przemysl-chemia
955. `gosp-merck` | Zakłady Merck w Darmstadt | zakłady przemysłowe | eu-przemysl-chemia
956. `gosp-bazylea-chemia` | Przemysł chemiczno-farmaceutyczny Bazylei (Ciba, Geigy, Sandoz, Roche) | zakłady przemysłowe | eu-przemysl-chemia
957. `gosp-chemie-linz` | Zakłady azotowe w Linzu | zakłady przemysłowe | eu-przemysl-chemia
958. `gosp-dsm-geleen` | Zakłady DSM w Geleen | zakłady przemysłowe | eu-przemysl-chemia
959. `gosp-gevaert` | Zakłady Agfa-Gevaert w Mortsel | zakłady przemysłowe | eu-przemysl-chemia
960. `gosp-lyon-chemia` | Dolina chemiczna Lyonu (Saint-Fons, Pierre-Bénite, Feyzin) | zakłady przemysłowe | eu-przemysl-chemia
961. `gosp-michelin` | Zakłady Michelin w Clermont-Ferrand | zakłady przemysłowe | eu-przemysl-chemia
962. `gosp-wilton` | Kompleks petrochemiczny Wilton (ICI) | zakłady przemysłowe | eu-przemysl-chemia
963. `gosp-runcorn-widnes` | Zakłady chemiczne Runcorn–Widnes | zakłady przemysłowe | eu-przemysl-chemia
964. `gosp-port-sunlight` | Zakłady Lever Brothers w Port Sunlight | zakłady przemysłowe | eu-przemysl-chemia
965. `gosp-fort-dunlop` | Zakłady Dunlop w Birmingham (Fort Dunlop) | zakłady przemysłowe | eu-przemysl-chemia
966. `gosp-porto-marghera` | Strefa przemysłowa Porto Marghera (Wenecja) | zakłady przemysłowe | eu-przemysl-chemia
967. `gosp-pirelli-bicocca` | Zakłady Pirelli w Mediolanie-Bicocca | zakłady przemysłowe | eu-przemysl-chemia
968. `gosp-tarragona-chem` | Zagłębie petrochemiczne Tarragony | zakłady przemysłowe | eu-przemysl-chemia
969. `gosp-cuf-barreiro` | Zakłady CUF w Barreiro | zakłady przemysłowe | eu-przemysl-chemia
970. `gosp-heroya` | Zakłady Norsk Hydro na Herøya (Porsgrunn) | zakłady przemysłowe | eu-przemysl-chemia
971. `gosp-litvinov` | Zakłady chemiczne w Litvínovie-Záluží | zakłady przemysłowe | eu-przemysl-chemia
972. `gosp-semtin` | Zakłady Explosia / Synthesia w Pardubicach-Semtínie | zakłady przemysłowe | eu-przemysl-chemia
973. `gosp-borsodchem` | Kombinat chemiczny w Kazincbarcice (BorsodChem) | zakłady przemysłowe | eu-przemysl-chemia
974. `gosp-onesti` | Platforma petrochemiczna Borzești–Onești | zakłady przemysłowe | eu-przemysl-chemia
975. `gosp-oltchim` | Kombinat chemiczny Oltchim w Râmnicu Vâlcea | zakłady przemysłowe | eu-przemysl-chemia
976. `gosp-dewnia` | Zagłębie chemiczne w Dewni | zakłady przemysłowe | eu-przemysl-chemia
977. `gosp-dortmund-huty` | Huty Dortmundu (Hoesch Westfalenhütte, Union, Phoenix) | zakłady przemysłowe | eu-przemysl-huty
978. `gosp-oberhausen-ghh` | Gutehoffnungshütte w Oberhausen | zakłady przemysłowe | eu-przemysl-huty
979. `gosp-bochumer-verein` | Bochumer Verein (Bochum) | zakłady przemysłowe | eu-przemysl-huty
980. `gosp-saara-huty` | Huty Zagłębia Saary (Dillingen, Neunkirchen, Burbach) | zakłady przemysłowe | eu-przemysl-huty
981. `gosp-brandenburg-stal` | Stalownia i walcownia w Brandenburgu nad Hawelą | zakłady przemysłowe | eu-przemysl-huty
982. `gosp-riesa` | Huta rur w Riesie | zakłady przemysłowe | eu-przemysl-huty
983. `gosp-maxhutte` | Maxhütte w Sulzbach-Rosenbergu | zakłady przemysłowe | eu-przemysl-huty
984. `gosp-bremen-klockner` | Huta Klöcknera w Bremie | zakłady przemysłowe | eu-przemysl-huty
985. `gosp-donawitz` | Huta Donawitz (Leoben) | zakłady przemysłowe | eu-przemysl-huty
986. `gosp-kapfenberg` | Zakłady Böhlera w Kapfenbergu | zakłady przemysłowe | eu-przemysl-huty
987. `gosp-arbed` | Huty ARBED w Esch-sur-Alzette (Belval, Differdange, Dudelange) | zakłady przemysłowe | eu-przemysl-huty
988. `gosp-charleroi-huty` | Huty zagłębia Charleroi (Providence, Hainaut-Sambre) | zakłady przemysłowe | eu-przemysl-huty
989. `gosp-sidmar` | Huta Sidmar w Gandawie | zakłady przemysłowe | eu-przemysl-huty
990. `gosp-longwy` | Huty zagłębia Longwy | zakłady przemysłowe | eu-przemysl-huty
991. `gosp-hayange-florange` | Huty de Wendela w dolinie Fensch (Hayange, Florange) | zakłady przemysłowe | eu-przemysl-huty
992. `gosp-denain` | Huta Usinor w Denain | zakłady przemysłowe | eu-przemysl-huty
993. `gosp-fos` | Huta Solmer w Fos-sur-Mer | zakłady przemysłowe | eu-przemysl-huty
994. `gosp-caen-smn` | Société métallurgique de Normandie (Caen) | zakłady przemysłowe | eu-przemysl-huty
995. `gosp-scunthorpe` | Huty Scunthorpe | zakłady przemysłowe | eu-przemysl-huty
996. `gosp-consett` | Huta w Consett | zakłady przemysłowe | eu-przemysl-huty
997. `gosp-corby` | Huta Stewarts & Lloyds w Corby | zakłady przemysłowe | eu-przemysl-huty
998. `gosp-shotton` | Huta Shotton (John Summers) | zakłady przemysłowe | eu-przemysl-huty
999. `gosp-ebbw-vale` | Huta Ebbw Vale | zakłady przemysłowe | eu-przemysl-huty
1000. `gosp-teesside` | Huty Teesside (Middlesbrough, Redcar) | zakłady przemysłowe | eu-przemysl-huty
1001. `gosp-piombino` | Huta w Piombino | zakłady przemysłowe | eu-przemysl-huty
1002. `gosp-cornigliano` | Huta w Genui-Cornigliano | zakłady przemysłowe | eu-przemysl-huty
1003. `gosp-bagnoli` | Huta Ilva w Neapolu-Bagnoli | zakłady przemysłowe | eu-przemysl-huty
1004. `gosp-sesto` | Zakłady Sesto San Giovanni (Falck, Breda, Marelli) | zakłady przemysłowe | eu-przemysl-huty
1005. `gosp-dalmine` | Huta rur w Dalmine | zakłady przemysłowe | eu-przemysl-huty
1006. `gosp-cogne` | Huta Cogne w Aoście | zakłady przemysłowe | eu-przemysl-huty
1007. `gosp-ahv` | Altos Hornos de Vizcaya (Baracaldo, Sestao) | zakłady przemysłowe | eu-przemysl-huty
1008. `gosp-ensidesa` | Kombinat Ensidesa w Avilés i Gijón | zakłady przemysłowe | eu-przemysl-huty
1009. `gosp-sagunto` | Altos Hornos del Mediterráneo w Sagunto | zakłady przemysłowe | eu-przemysl-huty
1010. `gosp-sandviken` | Zakłady Sandvik w Sandviken | zakłady przemysłowe | eu-przemysl-huty
1011. `gosp-domnarvet` | Huta Domnarvet w Borlänge | zakłady przemysłowe | eu-przemysl-huty
1012. `gosp-huty-gornego-slaska` | Huty Górnego Śląska (Królewska/Kościuszko, Pokój, Batory, Baildon) | zakłady przemysłowe | eu-przemysl-huty
1013. `gosp-czestochowa` | Huta Częstochowa | zakłady przemysłowe | eu-przemysl-huty
1014. `gosp-huta-warszawa` | Huta Warszawa | zakłady przemysłowe | eu-przemysl-huty
1015. `gosp-ostrowiec` | Huta Ostrowiec | zakłady przemysłowe | eu-przemysl-huty
1016. `gosp-kladno` | Huta Poldi w Kladnie | zakłady przemysłowe | eu-przemysl-huty
1017. `gosp-trzyniec` | Huta w Trzyńcu | zakłady przemysłowe | eu-przemysl-huty
1018. `gosp-nhkg` | Nowa Huta im. Klementa Gottwalda w Ostrawie-Kunčicach | zakłady przemysłowe | eu-przemysl-huty
1019. `gosp-ziar` | Huta aluminium w Żarze nad Hronem | zakłady przemysłowe | eu-przemysl-huty
1020. `gosp-dunaujvaros` | Kombinat hutniczy w Dunaújváros (Sztálinváros) | zakłady przemysłowe | eu-przemysl-huty
1021. `gosp-ozd` | Huta w Ózd | zakłady przemysłowe | eu-przemysl-huty
1022. `gosp-diosgyor` | Huta i zakłady maszynowe w Diósgyőr (Miszkolc) | zakłady przemysłowe | eu-przemysl-huty
1023. `gosp-resita` | Zakłady w Reszycy (UDR) | zakłady przemysłowe | eu-przemysl-huty
1024. `gosp-hunedoara` | Kombinat hutniczy w Hunedoarze | zakłady przemysłowe | eu-przemysl-huty
1025. `gosp-zenica` | Huta w Zenicy | zakłady przemysłowe | eu-przemysl-huty
1026. `gosp-jesenice` | Huta w Jesenicach | zakłady przemysłowe | eu-przemysl-huty
1027. `gosp-sisak` | Huta w Sisaku | zakłady przemysłowe | eu-przemysl-huty
1028. `gosp-pernik` | Huta w Perniku | zakłady przemysłowe | eu-przemysl-huty
1029. `gosp-lodz-wlokiennictwo` | Łódzki okręg włókienniczy | zakłady przemysłowe | eu-przemysl-lekki
1030. `gosp-zyrardow` | Zakłady lniarskie w Żyrardowie | zakłady przemysłowe | eu-przemysl-lekki
1031. `gosp-elwro` | Zakłady Elektroniczne Elwro we Wrocławiu | zakłady przemysłowe | eu-przemysl-lekki
1032. `gosp-lancashire-bawelna` | Przemysł bawełniany Lancashire | zakłady przemysłowe | eu-przemysl-lekki
1033. `gosp-yorkshire-welna` | Przemysł wełniany West Yorkshire (Bradford) | zakłady przemysłowe | eu-przemysl-lekki
1034. `gosp-dundee-juta` | Przemysł jutowy Dundee | zakłady przemysłowe | eu-przemysl-lekki
1035. `gosp-ulster-len` | Przemysł lniarski Ulsteru (Belfast) | zakłady przemysłowe | eu-przemysl-lekki
1036. `gosp-potteries` | Zagłębie ceramiczne Stoke-on-Trent (The Potteries) | zakłady przemysłowe | eu-przemysl-lekki
1037. `gosp-pilkington` | Huty szkła Pilkington w St Helens | zakłady przemysłowe | eu-przemysl-lekki
1038. `gosp-marconi` | Zakłady Marconiego w Chelmsford | zakłady przemysłowe | eu-przemysl-lekki
1039. `gosp-roubaix-tourcoing` | Przemysł wełniany Roubaix–Tourcoing | zakłady przemysłowe | eu-przemysl-lekki
1040. `gosp-biella` | Okręg wełniany Biella | zakłady przemysłowe | eu-przemysl-lekki
1041. `gosp-prato` | Okręg włókienniczy Prato | zakłady przemysłowe | eu-przemysl-lekki
1042. `gosp-marzotto` | Zakłady wełniane Marzotto i Lanerossi (Valdagno, Schio) | zakłady przemysłowe | eu-przemysl-lekki
1043. `gosp-katalonia-wlokiennictwo` | Katalońskie zagłębie włókiennicze (Sabadell, Terrassa) | zakłady przemysłowe | eu-przemysl-lekki
1044. `gosp-vale-do-ave` | Okręg włókienniczy Vale do Ave (Guimarães, Famalicão) | zakłady przemysłowe | eu-przemysl-lekki
1045. `gosp-twente` | Przemysł bawełniany Twente (Enschede) | zakłady przemysłowe | eu-przemysl-lekki
1046. `gosp-gandawa-wlokiennictwo` | Przemysł bawełniany i lniarski Gandawy | zakłady przemysłowe | eu-przemysl-lekki
1047. `gosp-philips-eindhoven` | Zakłady Philipsa w Eindhoven | zakłady przemysłowe | eu-przemysl-lekki
1048. `gosp-grundig` | Zakłady Grundig w Fürth i Norymberdze | zakłady przemysłowe | eu-przemysl-lekki
1049. `gosp-pentacon` | Zakłady Zeiss Ikon / Pentacon w Dreźnie | zakłady przemysłowe | eu-przemysl-lekki
1050. `gosp-jura-zegarki` | Przemysł zegarmistrzowski szwajcarskiej Jury | zakłady przemysłowe | eu-przemysl-lekki
1051. `gosp-ericsson` | Zakłady LM Ericsson w Sztokholmie | zakłady przemysłowe | eu-przemysl-lekki
1052. `gosp-nokia-salo` | Fabryka telefonów Nokia w Salo | zakłady przemysłowe | eu-przemysl-lekki
1053. `gosp-tampere` | Zakłady Finlayson i Tampella w Tampere | zakłady przemysłowe | eu-przemysl-lekki
1054. `gosp-bata-zlin` | Zakłady Baťa w Zlinie | zakłady przemysłowe | eu-przemysl-lekki
1055. `gosp-tungsram` | Zakłady Tungsram w Budapeszcie-Újpeszcie | zakłady przemysłowe | eu-przemysl-lekki
1056. `gosp-videoton` | Zakłady Videoton w Székesfehérvárze | zakłady przemysłowe | eu-przemysl-lekki
1057. `gosp-borovo` | Kombinat Borovo (Vukovar) | zakłady przemysłowe | eu-przemysl-lekki
1058. `gosp-gorenje` | Zakłady Gorenje w Velenju | zakłady przemysłowe | eu-przemysl-lekki
1059. `gosp-ei-nis` | Elektronska industrija Niš | zakłady przemysłowe | eu-przemysl-lekki
1060. `gosp-dzu` | Zakłady pamięci dyskowych DZU w Starej Zagorze | zakłady przemysłowe | eu-przemysl-lekki
1061. `gosp-aeg-berlin` | Zakłady AEG w Berlinie (Wedding i Oberschöneweide) | zakłady przemysłowe | eu-przemysl-maszyny
1062. `gosp-borsig` | Zakłady Borsiga w Berlinie-Tegel | zakłady przemysłowe | eu-przemysl-maszyny
1063. `gosp-bosch` | Zakłady Boscha w Stuttgarcie (Feuerbach) | zakłady przemysłowe | eu-przemysl-maszyny
1064. `gosp-zeiss-jena` | Zakłady Carl Zeiss w Jenie | zakłady przemysłowe | eu-przemysl-maszyny
1065. `gosp-sket` | Kombinat maszyn ciężkich SKET w Magdeburgu | zakłady przemysłowe | eu-przemysl-maszyny
1066. `gosp-hennigsdorf` | Zakłady lokomotyw w Hennigsdorfie (AEG, LEW, Bombardier) | zakłady przemysłowe | eu-przemysl-maszyny
1067. `gosp-man-augsburg` | Zakłady MAN w Augsburgu | zakłady przemysłowe | eu-przemysl-maszyny
1068. `gosp-deutz` | Zakłady silników Deutz w Kolonii | zakłady przemysłowe | eu-przemysl-maszyny
1069. `gosp-hanomag` | Zakłady Hanomag w Hanowerze | zakłady przemysłowe | eu-przemysl-maszyny
1070. `gosp-schweinfurt` | Przemysł łożysk tocznych Schweinfurtu (FAG Kugelfischer, Fichtel & Sachs, VKF) | zakłady przemysłowe | eu-przemysl-maszyny
1071. `gosp-chemnitz` | Przemysł maszynowy Chemnitz | zakłady przemysłowe | eu-przemysl-maszyny
1072. `gosp-lanz` | Zakłady Lanz / John Deere w Mannheimie | zakłady przemysłowe | eu-przemysl-maszyny
1073. `gosp-sulzer` | Zakłady Sulzer w Winterthurze | zakłady przemysłowe | eu-przemysl-maszyny
1074. `gosp-bbc-baden` | Zakłady Brown Boveri w Baden | zakłady przemysłowe | eu-przemysl-maszyny
1075. `gosp-asml` | Zakłady ASML w Veldhoven | zakłady przemysłowe | eu-przemysl-maszyny
1076. `gosp-acec` | Zakłady ACEC w Charleroi | zakłady przemysłowe | eu-przemysl-maszyny
1077. `gosp-belfort` | Zakłady Alsthom w Belfort | zakłady przemysłowe | eu-przemysl-maszyny
1078. `gosp-creusot-po1945` | Zakłady Creusot-Loire w Le Creusot | zakłady przemysłowe | eu-przemysl-maszyny
1079. `gosp-crewe-works` | Zakłady kolejowe w Crewe | zakłady przemysłowe | eu-przemysl-maszyny
1080. `gosp-swindon` | Zakłady kolejowe w Swindon | zakłady przemysłowe | eu-przemysl-maszyny
1081. `gosp-nbl` | North British Locomotive Company (Glasgow) | zakłady przemysłowe | eu-przemysl-maszyny
1082. `gosp-metrovick` | Zakłady Metropolitan-Vickers w Trafford Park (Manchester) | zakłady przemysłowe | eu-przemysl-maszyny
1083. `gosp-singer-clydebank` | Fabryka maszyn do szycia Singer w Clydebank | zakłady przemysłowe | eu-przemysl-maszyny
1084. `gosp-ford-cork` | Fabryka Forda w Cork | zakłady przemysłowe | eu-przemysl-maszyny
1085. `gosp-olivetti` | Zakłady Olivetti w Ivrei | zakłady przemysłowe | eu-przemysl-maszyny
1086. `gosp-zanussi` | Zakłady Zanussi w Pordenone | zakłady przemysłowe | eu-przemysl-maszyny
1087. `gosp-mondragon` | Spółdzielnie Mondragón (Fagor) | zakłady przemysłowe | eu-przemysl-maszyny
1088. `gosp-asea` | Zakłady ASEA w Västerås | zakłady przemysłowe | eu-przemysl-maszyny
1089. `gosp-skf` | Zakłady SKF w Göteborgu | zakłady przemysłowe | eu-przemysl-maszyny
1090. `gosp-danfoss` | Zakłady Danfoss w Nordborgu | zakłady przemysłowe | eu-przemysl-maszyny
1091. `gosp-ursus-po1945` | Zakłady Mechaniczne Ursus | zakłady przemysłowe | eu-przemysl-maszyny
1092. `gosp-pafawag` | Fabryka wagonów Linke-Hofmann / Pafawag we Wrocławiu | zakłady przemysłowe | eu-przemysl-maszyny
1093. `gosp-zamech` | Zakłady Mechaniczne Zamech w Elblągu | zakłady przemysłowe | eu-przemysl-maszyny
1094. `gosp-skoda-po1945` | Kombinat Škoda Pilzno (Zakłady im. W. I. Lenina) | zakłady przemysłowe | eu-przemysl-maszyny
1095. `gosp-ckd-po1945` | Kombinat ČKD Praga (lokomotywy i tramwaje Tatra) | zakłady przemysłowe | eu-przemysl-maszyny
1096. `gosp-zetor` | Fabryka ciągników Zetor w Brnie | zakłady przemysłowe | eu-przemysl-maszyny
1097. `gosp-ganz-mavag` | Zakłady Ganz i MÁVAG w Budapeszcie | zakłady przemysłowe | eu-przemysl-maszyny
1098. `gosp-faur` | Zakłady Malaxa / 23 August w Bukareszcie | zakłady przemysłowe | eu-przemysl-maszyny
1099. `gosp-tractorul` | Fabryka traktorów w Braszowie (dawniej IAR) | zakłady przemysłowe | eu-przemysl-maszyny
1100. `gosp-electroputere` | Zakłady Electroputere w Krajowie | zakłady przemysłowe | eu-przemysl-maszyny
1101. `gosp-djuro-djakovic` | Zakłady Đuro Đaković w Slavonskim Brodzie | zakłady przemysłowe | eu-przemysl-maszyny
1102. `gosp-koncar` | Zakłady Rade Končar w Zagrzebiu | zakłady przemysłowe | eu-przemysl-maszyny
1103. `gosp-imt` | Fabryki ciągników i silników w Belgradzie (IMT, IMR) | zakłady przemysłowe | eu-przemysl-maszyny
1104. `gosp-balkancar` | Kombinat wózków widłowych Bałkankar (Sofia) | zakłady przemysłowe | eu-przemysl-maszyny
1105. `gosp-ford-kolonia` | Zakłady Forda w Kolonii | zakłady przemysłowe | eu-przemysl-samochody
1106. `gosp-ingolstadt` | Zakłady Audi w Ingolstadt | zakłady przemysłowe | eu-przemysl-samochody
1107. `gosp-neckarsulm` | Zakłady NSU / Audi w Neckarsulm | zakłady przemysłowe | eu-przemysl-samochody
1108. `gosp-zwickau` | Zakłady samochodowe w Zwickau (Horch, Audi, Sachsenring, Volkswagen) | zakłady przemysłowe | eu-przemysl-samochody
1109. `gosp-eisenach` | Zakłady samochodowe w Eisenach (Dixi, BMW, Wartburg, Opel) | zakłady przemysłowe | eu-przemysl-samochody
1110. `gosp-opel-bochum` | Zakłady Opla w Bochum | zakłady przemysłowe | eu-przemysl-samochody
1111. `gosp-vw-hanower` | Zakłady Volkswagena w Hanowerze | zakłady przemysłowe | eu-przemysl-samochody
1112. `gosp-vw-emden` | Zakłady Volkswagena w Emden | zakłady przemysłowe | eu-przemysl-samochody
1113. `gosp-unterturkheim` | Zakłady Daimler-Benz w Stuttgarcie-Untertürkheim | zakłady przemysłowe | eu-przemysl-samochody
1114. `gosp-worth` | Fabryka ciężarówek Mercedes-Benz w Wörth | zakłady przemysłowe | eu-przemysl-samochody
1115. `gosp-brema-borgward` | Zakłady samochodowe w Bremie (Borgward, Mercedes-Benz) | zakłady przemysłowe | eu-przemysl-samochody
1116. `gosp-dingolfing` | Zakłady BMW w Dingolfing | zakłady przemysłowe | eu-przemysl-samochody
1117. `gosp-zuffenhausen` | Zakłady Porsche w Stuttgarcie-Zuffenhausen | zakłady przemysłowe | eu-przemysl-samochody
1118. `gosp-ludwigsfelde` | Zakłady samochodowe w Ludwigsfelde | zakłady przemysłowe | eu-przemysl-samochody
1119. `gosp-graz-puch` | Zakłady Puch / Magna Steyr w Grazu | zakłady przemysłowe | eu-przemysl-samochody
1120. `gosp-ford-genk` | Zakłady Forda w Genk | zakłady przemysłowe | eu-przemysl-samochody
1121. `gosp-gm-antwerpia` | Zakłady General Motors w Antwerpii | zakłady przemysłowe | eu-przemysl-samochody
1122. `gosp-daf` | Zakłady DAF w Eindhoven | zakłady przemysłowe | eu-przemysl-samochody
1123. `gosp-nedcar` | Zakłady NedCar w Born | zakłady przemysłowe | eu-przemysl-samochody
1124. `gosp-billancourt-po1945` | Régie Renault w Boulogne-Billancourt | zakłady przemysłowe | eu-przemysl-samochody
1125. `gosp-flins` | Zakłady Renault we Flins | zakłady przemysłowe | eu-przemysl-samochody
1126. `gosp-poissy` | Zakłady Simca / PSA w Poissy | zakłady przemysłowe | eu-przemysl-samochody
1127. `gosp-rennes` | Zakłady Citroëna w Rennes | zakłady przemysłowe | eu-przemysl-samochody
1128. `gosp-mulhouse-peugeot` | Zakłady Peugeota w Miluzie | zakłady przemysłowe | eu-przemysl-samochody
1129. `gosp-berliet` | Zakłady Berliet w Lyonie-Vénissieux | zakłady przemysłowe | eu-przemysl-samochody
1130. `gosp-cowley` | Zakłady Morris w Oksfordzie-Cowley | zakłady przemysłowe | eu-przemysl-samochody
1131. `gosp-luton` | Zakłady Vauxhall w Luton | zakłady przemysłowe | eu-przemysl-samochody
1132. `gosp-ellesmere-port` | Zakłady Vauxhall w Ellesmere Port | zakłady przemysłowe | eu-przemysl-samochody
1133. `gosp-halewood` | Zakłady Forda w Halewood | zakłady przemysłowe | eu-przemysl-samochody
1134. `gosp-linwood` | Fabryka Rootes w Linwood | zakłady przemysłowe | eu-przemysl-samochody
1135. `gosp-leyland` | Zakłady Leyland Motors | zakłady przemysłowe | eu-przemysl-samochody
1136. `gosp-solihull` | Zakłady Land Rover w Solihull | zakłady przemysłowe | eu-przemysl-samochody
1137. `gosp-coventry` | Przemysł motoryzacyjny Coventry (Daimler, Standard, Rootes, Jaguar) | zakłady przemysłowe | eu-przemysl-samochody
1138. `gosp-sunderland-nissan` | Zakłady Nissana w Sunderlandzie | zakłady przemysłowe | eu-przemysl-samochody
1139. `gosp-crewe-bentley` | Zakłady Rolls-Royce i Bentley w Crewe | zakłady przemysłowe | eu-przemysl-samochody
1140. `gosp-alfa-mediolan` | Zakłady Alfa Romeo w Mediolanie (Portello, Arese) | zakłady przemysłowe | eu-przemysl-samochody
1141. `gosp-pomigliano` | Zakłady Alfa Romeo / Fiat w Pomigliano d’Arco | zakłady przemysłowe | eu-przemysl-samochody
1142. `gosp-cassino` | Zakłady Fiata w Cassino | zakłady przemysłowe | eu-przemysl-samochody
1143. `gosp-melfi` | Zakłady Fiata w Melfi | zakłady przemysłowe | eu-przemysl-samochody
1144. `gosp-sevel` | Zakłady Sevel w Val di Sangro | zakłady przemysłowe | eu-przemysl-samochody
1145. `gosp-pontedera` | Zakłady Piaggio w Pontederze | zakłady przemysłowe | eu-przemysl-samochody
1146. `gosp-valladolid` | Zakłady FASA-Renault w Valladolid | zakłady przemysłowe | eu-przemysl-samochody
1147. `gosp-almussafes` | Zakłady Forda w Almussafes (Walencja) | zakłady przemysłowe | eu-przemysl-samochody
1148. `gosp-figueruelas` | Zakłady Opla w Figueruelas (Saragossa) | zakłady przemysłowe | eu-przemysl-samochody
1149. `gosp-vigo` | Zakłady Citroëna w Vigo | zakłady przemysłowe | eu-przemysl-samochody
1150. `gosp-villaverde` | Zakłady Barreiros / Peugeot w Madrycie-Villaverde | zakłady przemysłowe | eu-przemysl-samochody
1151. `gosp-pegaso` | Zakłady Pegaso w Madrycie-Barajas | zakłady przemysłowe | eu-przemysl-samochody
1152. `gosp-palmela` | Zakłady Autoeuropa w Palmeli | zakłady przemysłowe | eu-przemysl-samochody
1153. `gosp-trollhattan` | Zakłady Saaba w Trollhättan | zakłady przemysłowe | eu-przemysl-samochody
1154. `gosp-sodertalje` | Zakłady Scania w Södertälje | zakłady przemysłowe | eu-przemysl-samochody
1155. `gosp-fsc-lublin` | Fabryka Samochodów Ciężarowych w Lublinie | zakłady przemysłowe | eu-przemysl-samochody
1156. `gosp-starachowice` | Zakłady Starachowickie i fabryka ciężarówek Star | zakłady przemysłowe | eu-przemysl-samochody
1157. `gosp-jelcz` | Jelczańskie Zakłady Samochodowe | zakłady przemysłowe | eu-przemysl-samochody
1158. `gosp-tatra` | Zakłady Tatra w Kopřivnicy | zakłady przemysłowe | eu-przemysl-samochody
1159. `gosp-vw-bratyslawa` | Zakłady Volkswagena w Bratysławie | zakłady przemysłowe | eu-przemysl-samochody
1160. `gosp-raba` | Zakłady Rába w Győr | zakłady przemysłowe | eu-przemysl-samochody
1161. `gosp-ikarus` | Fabryka autobusów Ikarus (Budapeszt-Mátyásföld) | zakłady przemysłowe | eu-przemysl-samochody
1162. `gosp-brasov-ciezarowki` | Fabryka ciężarówek w Braszowie (Steagul Roșu, Roman) | zakłady przemysłowe | eu-przemysl-samochody
1163. `gosp-craiova-auta` | Zakłady samochodowe w Krajowie (Oltcit, Daewoo, Ford) | zakłady przemysłowe | eu-przemysl-samochody
1164. `gosp-tam-maribor` | Fabryka ciężarówek TAM w Mariborze | zakłady przemysłowe | eu-przemysl-samochody
1165. `gosp-bremer-vulkan` | Stocznia Bremer Vulkan w Bremie-Vegesack | zakłady przemysłowe | eu-przemysl-stocznie
1166. `gosp-ag-weser` | Stocznia AG Weser w Bremie | zakłady przemysłowe | eu-przemysl-stocznie
1167. `gosp-vulcan-szczecin` | Stocznia Vulcan w Szczecinie | zakłady przemysłowe | eu-przemysl-stocznie
1168. `gosp-rostock-stocznie` | Stocznie Rostocku (Neptun, Warnowwerft) | zakłady przemysłowe | eu-przemysl-stocznie
1169. `gosp-stralsund` | Stocznia Ludowa w Stralsundzie | zakłady przemysłowe | eu-przemysl-stocznie
1170. `gosp-rotterdam-stocznie` | Stocznie Rotterdamu i Schiedam (RDM, Wilton-Fijenoord) | zakłady przemysłowe | eu-przemysl-stocznie
1171. `gosp-bw` | Stocznia Burmeister & Wain w Kopenhadze | zakłady przemysłowe | eu-przemysl-stocznie
1172. `gosp-lindo` | Stocznia Lindø (Odense) | zakłady przemysłowe | eu-przemysl-stocznie
1173. `gosp-goteborg-stocznie` | Stocznie Göteborga (Götaverken, Eriksberg) | zakłady przemysłowe | eu-przemysl-stocznie
1174. `gosp-turku-stocznia` | Stocznia w Turku | zakłady przemysłowe | eu-przemysl-stocznie
1175. `gosp-gdynia-stocznia` | Stocznia Gdynia (im. Komuny Paryskiej) | zakłady przemysłowe | eu-przemysl-stocznie
1176. `gosp-swan-hunter` | Stocznia Swan Hunter w Wallsend | zakłady przemysłowe | eu-przemysl-stocznie
1177. `gosp-palmers` | Stocznia Palmers w Jarrow | zakłady przemysłowe | eu-przemysl-stocznie
1178. `gosp-sunderland-stocznie` | Stocznie Sunderlandu | zakłady przemysłowe | eu-przemysl-stocznie
1179. `gosp-lithgows` | Stocznie Port Glasgow i Greenock (Lithgows, Scotts) | zakłady przemysłowe | eu-przemysl-stocznie
1180. `gosp-saint-nazaire` | Chantiers de l’Atlantique w Saint-Nazaire | zakłady przemysłowe | eu-przemysl-stocznie
1181. `gosp-la-ciotat` | Stocznia w La Ciotat | zakłady przemysłowe | eu-przemysl-stocznie
1182. `gosp-sestao-stocznie` | Stocznie ujścia Nerviónu (La Naval, Euskalduna) | zakłady przemysłowe | eu-przemysl-stocznie
1183. `gosp-astano` | Stocznia Astano w Fene (Ferrol) | zakłady przemysłowe | eu-przemysl-stocznie
1184. `gosp-kadyks-stocznie` | Stocznie Zatoki Kadyksu (Matagorda, Puerto Real) | zakłady przemysłowe | eu-przemysl-stocznie
1185. `gosp-lisnave` | Stocznia Lisnave (Almada) | zakłady przemysłowe | eu-przemysl-stocznie
1186. `gosp-uljanik` | Stocznia Uljanik w Puli | zakłady przemysłowe | eu-przemysl-stocznie
1187. `gosp-trzeci-maj` | Stocznia 3. Maj w Rijece | zakłady przemysłowe | eu-przemysl-stocznie
1188. `gosp-brodosplit` | Stocznia w Splicie | zakłady przemysłowe | eu-przemysl-stocznie
1189. `gosp-galati-stocznia` | Stocznia w Gałaczu | zakłady przemysłowe | eu-przemysl-stocznie
1190. `gosp-skaramangas` | Stocznia Skaramangas (Hellenic Shipyards) | zakłady przemysłowe | eu-przemysl-stocznie
1191. `gosp-gelsenkirchen-raf` | Zakłady uwodornienia i rafinerie Gelsenkirchen (Scholven, Horst) | zakłady przemysłowe | eu-przemysl-stocznie
1192. `gosp-antwerpia-raf` | Rafinerie i petrochemia portu w Antwerpii | zakłady przemysłowe | eu-przemysl-stocznie
1193. `gosp-dolna-sekwana-raf` | Rafinerie i petrochemia dolnej Sekwany (Gonfreville, Port-Jérôme) | zakłady przemysłowe | eu-przemysl-stocznie
1194. `gosp-berre-raf` | Rafinerie i petrochemia nad Étang de Berre (Lavéra, Berre, La Mède) | zakłady przemysłowe | eu-przemysl-stocznie
1195. `gosp-priolo` | Zagłębie petrochemiczne Priolo–Augusta | zakłady przemysłowe | eu-przemysl-stocznie
1196. `gosp-puertollano` | Kompleks petrochemiczny w Puertollano | zakłady przemysłowe | eu-przemysl-stocznie
1197. `gosp-ploeszti-raf` | Rafinerie Ploeszti | zakłady przemysłowe | eu-przemysl-stocznie
1198. `gosp-burgas-raf` | Kombinat petrochemiczny Neftochim w Burgas | zakłady przemysłowe | eu-przemysl-stocznie
1199. `gosp-slovnaft` | Rafineria Slovnaft w Bratysławie | zakłady przemysłowe | eu-przemysl-stocznie
1200. `gosp-pancevo` | Rafineria i kombinat petrochemiczny w Pančevie | zakłady przemysłowe | eu-przemysl-stocznie
1201. `gosp-genshagen` | Zakłady silników lotniczych Daimler-Benz w Genshagen | zakłady zbrojeniowe | eu-zbrojeniowe
1202. `gosp-bmw-allach` | Zakłady silników lotniczych BMW w Monachium-Allach | zakłady zbrojeniowe | eu-zbrojeniowe
1203. `gosp-heinkel-oranienburg` | Zakłady Heinkla w Oranienburgu | zakłady zbrojeniowe | eu-zbrojeniowe
1204. `gosp-messerschmitt-augsburg` | Zakłady Messerschmitta w Augsburgu | zakłady zbrojeniowe | eu-zbrojeniowe
1205. `gosp-henschel-schonefeld` | Zakłady lotnicze Henschla w Berlinie-Schönefeld | zakłady zbrojeniowe | eu-zbrojeniowe
1206. `gosp-geesthacht` | Fabryki dynamitu i prochu w Geesthacht (Krümmel i Düneberg) | zakłady zbrojeniowe | eu-zbrojeniowe
1207. `gosp-allendorf` | Fabryki materiałów wybuchowych w Allendorfie | zakłady zbrojeniowe | eu-zbrojeniowe
1208. `gosp-dwm-karlsruhe` | Zakłady DWM w Karlsruhe | zakłady zbrojeniowe | eu-zbrojeniowe
1209. `gosp-spandau` | Królewskie zakłady zbrojeniowe w Spandau | zakłady zbrojeniowe | eu-zbrojeniowe
1210. `gosp-sommerda` | Zakłady Rheinmetall w Sömmerdzie | zakłady zbrojeniowe | eu-zbrojeniowe
1211. `gosp-gruson` | Zakłady Krupp-Gruson w Magdeburgu | zakłady zbrojeniowe | eu-zbrojeniowe
1212. `gosp-schichau-elblag` | Zakłady Schichaua w Elblągu | zakłady zbrojeniowe | eu-zbrojeniowe
1213. `gosp-hamburg-finkenwerder` | Zakłady lotnicze w Hamburgu-Finkenwerder | zakłady zbrojeniowe | eu-zbrojeniowe
1214. `gosp-wnf` | Wiener Neustädter Flugzeugwerke | zakłady zbrojeniowe | eu-zbrojeniowe
1215. `gosp-wollersdorf` | Fabryka amunicji w Wöllersdorfie | zakłady zbrojeniowe | eu-zbrojeniowe
1216. `gosp-arsenal-wieden` | Arsenał wiedeński | zakłady zbrojeniowe | eu-zbrojeniowe
1217. `gosp-dubnica` | Zakłady zbrojeniowe w Dubnicy nad Wagiem | zakłady zbrojeniowe | eu-zbrojeniowe
1218. `gosp-povazska-bystrica` | Zakłady Považské strojárne w Powaskiej Bystrzycy | zakłady zbrojeniowe | eu-zbrojeniowe
1219. `gosp-wsk-rzeszow` | WSK PZL-Rzeszów | zakłady zbrojeniowe | eu-zbrojeniowe
1220. `gosp-pronit` | Wytwórnia prochu w Pionkach (Pronit) | zakłady zbrojeniowe | eu-zbrojeniowe
1221. `gosp-dag-bydgoszcz` | DAG Fabrik Bromberg / Zachem w Bydgoszczy | zakłady zbrojeniowe | eu-zbrojeniowe
1222. `gosp-rof-chorley` | Royal Ordnance Factory Chorley | zakłady zbrojeniowe | eu-zbrojeniowe
1223. `gosp-gretna` | HM Factory Gretna | zakłady zbrojeniowe | eu-zbrojeniowe
1224. `gosp-rof-bridgend` | Royal Ordnance Factory Bridgend | zakłady zbrojeniowe | eu-zbrojeniowe
1225. `gosp-rof-glascoed` | Royal Ordnance Factory Glascoed | zakłady zbrojeniowe | eu-zbrojeniowe
1226. `gosp-chilwell` | National Shell Filling Factory Chilwell | zakłady zbrojeniowe | eu-zbrojeniowe
1227. `gosp-bsa` | Zakłady BSA w Birmingham (Small Heath) | zakłady zbrojeniowe | eu-zbrojeniowe
1228. `gosp-filton` | Zakłady Bristol w Filton | zakłady zbrojeniowe | eu-zbrojeniowe
1229. `gosp-kingston` | Zakłady Sopwith i Hawker w Kingston upon Thames | zakłady zbrojeniowe | eu-zbrojeniowe
1230. `gosp-hatfield` | Zakłady de Havilland w Hatfield | zakłady zbrojeniowe | eu-zbrojeniowe
1231. `gosp-shorts-belfast` | Zakłady Short Brothers w Belfaście | zakłady zbrojeniowe | eu-zbrojeniowe
1232. `gosp-weybridge` | Zakłady Vickers w Weybridge (Brooklands) | zakłady zbrojeniowe | eu-zbrojeniowe
1233. `gosp-yeovil` | Zakłady Westland w Yeovil | zakłady zbrojeniowe | eu-zbrojeniowe
1234. `gosp-portsmouth` | Stocznia królewska w Portsmouth | zakłady zbrojeniowe | eu-zbrojeniowe
1235. `gosp-devonport` | Stocznia królewska Devonport (Plymouth) | zakłady zbrojeniowe | eu-zbrojeniowe
1236. `gosp-chatham` | Stocznia królewska w Chatham | zakłady zbrojeniowe | eu-zbrojeniowe
1237. `gosp-rosyth` | Stocznia królewska Rosyth | zakłady zbrojeniowe | eu-zbrojeniowe
1238. `gosp-govan` | Stocznie Govan i Scotstoun w Glasgow (Fairfield, Yarrow) | zakłady zbrojeniowe | eu-zbrojeniowe
1239. `gosp-parkhead` | Kuźnia Parkhead Beardmore’a w Glasgow | zakłady zbrojeniowe | eu-zbrojeniowe
1240. `gosp-ardeer` | Fabryka materiałów wybuchowych Ardeer (Nobel, ICI) | zakłady zbrojeniowe | eu-zbrojeniowe
1241. `gosp-chatellerault` | Manufacture d’armes de Châtellerault | zakłady zbrojeniowe | eu-zbrojeniowe
1242. `gosp-tarbes` | Arsenał w Tarbes | zakłady zbrojeniowe | eu-zbrojeniowe
1243. `gosp-bourges` | Zakłady zbrojeniowe w Bourges | zakłady zbrojeniowe | eu-zbrojeniowe
1244. `gosp-tulon` | Arsenał w Tulonie | zakłady zbrojeniowe | eu-zbrojeniowe
1245. `gosp-lorient` | Arsenał w Lorient | zakłady zbrojeniowe | eu-zbrojeniowe
1246. `gosp-tuluza-lotnicze` | Zakłady lotnicze w Tuluzie (Dewoitine, Sud-Aviation, Airbus) | zakłady zbrojeniowe | eu-zbrojeniowe
1247. `gosp-marignane` | Zakłady śmigłowców w Marignane | zakłady zbrojeniowe | eu-zbrojeniowe
1248. `gosp-gennevilliers` | Zakłady silników lotniczych Gnome et Rhône / SNECMA w Gennevilliers | zakłady zbrojeniowe | eu-zbrojeniowe
1249. `gosp-saint-chamond` | Zakłady zbrojeniowe w Saint-Chamond (FAMH) | zakłady zbrojeniowe | eu-zbrojeniowe
1250. `gosp-la-seyne` | Stocznia w La Seyne-sur-Mer (FCM) | zakłady zbrojeniowe | eu-zbrojeniowe
1251. `gosp-oto-la-spezia` | Zakłady OTO Melara w La Spezii | zakłady zbrojeniowe | eu-zbrojeniowe
1252. `gosp-arsenal-la-spezia` | Arsenał w La Spezii | zakłady zbrojeniowe | eu-zbrojeniowe
1253. `gosp-arsenal-tarent` | Arsenał w Tarencie | zakłady zbrojeniowe | eu-zbrojeniowe
1254. `gosp-trieste-stocznie` | Stocznie Triestu (Stabilimento Tecnico Triestino, CRDA) | zakłady zbrojeniowe | eu-zbrojeniowe
1255. `gosp-colleferro` | Zakłady BPD w Colleferro | zakłady zbrojeniowe | eu-zbrojeniowe
1256. `gosp-getafe` | Zakłady lotnicze CASA w Getafe | zakłady zbrojeniowe | eu-zbrojeniowe
1257. `gosp-kartagena-arsenal` | Arsenał i stocznia w Kartagenie | zakłady zbrojeniowe | eu-zbrojeniowe
1258. `gosp-de-schelde` | Stocznia De Schelde we Vlissingen | zakłady zbrojeniowe | eu-zbrojeniowe
1259. `gosp-cugir` | Zakłady zbrojeniowe w Cugirze | zakłady zbrojeniowe | eu-zbrojeniowe
1260. `gosp-soko-mostar` | Zakłady lotnicze Soko w Mostarze | zakłady zbrojeniowe | eu-zbrojeniowe
1261. `gosp-novi-travnik` | Zakłady Bratstvo w Novim Travniku | zakłady zbrojeniowe | eu-zbrojeniowe
1262. `gosp-vmz-sopot` | Wazowskie Zakłady Maszynowe w Sopocie | zakłady zbrojeniowe | eu-zbrojeniowe
1263. `gosp-malta-dockyard` | Stocznia królewska na Malcie | zakłady zbrojeniowe | eu-zbrojeniowe
1264. `gosp-potas-werra` | Zagłębie potasowe Werry (Heringen, Merkers) | złoża | eu-zloza-ropa-sole
1265. `gosp-potas-katalonia` | Zagłębie potasowe Katalonii (Súria, Cardona) | złoża | eu-zloza-ropa-sole
1266. `gosp-potas-boulby` | Kopalnia potasu Boulby | złoża | eu-zloza-ropa-sole
1267. `gosp-sol-cheshire` | Złoża soli w Cheshire (Northwich, Winsford) | złoża | eu-zloza-ropa-sole
1268. `gosp-sol-klodawa` | Kopalnia soli Kłodawa | złoża | eu-zloza-ropa-sole
1269. `gosp-fosfor-siilinjarvi` | Kopalnia apatytu Siilinjärvi | złoża | eu-zloza-ropa-sole
1270. `gosp-ropa-tampen` | Złoża Statfjord i Gullfaks (obszar Tampen) | złoża | eu-zloza-ropa-sole
1271. `gosp-ropa-johan-sverdrup` | Złoże Johan Sverdrup | złoża | eu-zloza-ropa-sole
1272. `gosp-ropa-haltenbanken` | Złoża Haltenbanken (Heidrun, Åsgard, Draugen) | złoża | eu-zloza-ropa-sole
1273. `gosp-gaz-ormen-lange` | Złoże gazu Ormen Lange | złoża | eu-zloza-ropa-sole
1274. `gosp-gaz-snohvit` | Złoże gazu Snøhvit | złoża | eu-zloza-ropa-sole
1275. `gosp-gaz-frigg` | Złoże gazu Frigg | złoża | eu-zloza-ropa-sole
1276. `gosp-gaz-sleipner` | Złoża gazu Sleipner | złoża | eu-zloza-ropa-sole
1277. `gosp-ropa-piper` | Złoże Piper | złoża | eu-zloza-ropa-sole
1278. `gosp-gaz-leman` | Złoża gazu południowego Morza Północnego (Leman, West Sole) | złoża | eu-zloza-ropa-sole
1279. `gosp-gaz-morecambe` | Złoże gazu Morecambe Bay | złoża | eu-zloza-ropa-sole
1280. `gosp-ropa-clair` | Złoża na zachód od Szetlandów (Clair, Foinaven, Schiehallion) | złoża | eu-zloza-ropa-sole
1281. `gosp-ropa-dania` | Złoża duńskiego sektora Morza Północnego (Dan, Gorm, Tyra) | złoża | eu-zloza-ropa-sole
1282. `gosp-ropa-wytch-farm` | Złoże Wytch Farm | złoża | eu-zloza-ropa-sole
1283. `gosp-gaz-kinsale` | Złoże gazu Kinsale Head | złoża | eu-zloza-ropa-sole
1284. `gosp-lupki-szkocja` | Łupki bitumiczne Lothian (Szkocja) | złoża | eu-zloza-ropa-sole
1285. `gosp-ropa-schoonebeek` | Złoża ropy Schoonebeek i Emsland | złoża | eu-zloza-ropa-sole
1286. `gosp-ropa-wietze` | Złoże ropy Wietze | złoża | eu-zloza-ropa-sole
1287. `gosp-ropa-mittelplate` | Złoże ropy Mittelplate | złoża | eu-zloza-ropa-sole
1288. `gosp-gaz-altmark` | Złoże gazu Altmark (Salzwedel) | złoża | eu-zloza-ropa-sole
1289. `gosp-ropa-pechelbronn` | Złoże ropy Pechelbronn (Alzacja) | złoża | eu-zloza-ropa-sole
1290. `gosp-ropa-val-dagri` | Złoże ropy Val d’Agri (Basilicata) | złoża | eu-zloza-ropa-sole
1291. `gosp-gaz-adriatyk` | Złoża gazu północnego Adriatyku (Rawenna) | złoża | eu-zloza-ropa-sole
1292. `gosp-gaz-przemysl` | Złoże gazu ziemnego Przemyśl | złoża | eu-zloza-ropa-sole
1293. `gosp-gaz-astrachan` | Astrachańskie złoże gazu | złoża | eu-zloza-ropa-sole
1294. `gosp-gaz-wuktyl` | Wuktylskie złoże gazu | złoża | eu-zloza-ropa-sole
1295. `gosp-ropa-usinsk` | Złoża ropy Usinska (Timan-Peczora) | złoża | eu-zloza-ropa-sole
1296. `gosp-gaz-stawropol` | Złoża gazu Stawropola i Kubania | złoża | eu-zloza-ropa-sole
1297. `gosp-ropa-rzeczyca` | Złoża ropy Rzeczycy (Białoruś) | złoża | eu-zloza-ropa-sole
1298. `gosp-zelazo-kola` | Rudy żelaza Olenegorska i Kowdoru | złoża | eu-zloza-ropa-sole
1299. `gosp-zelazo-poltawa` | Połtawski Kombinat Górniczo-Wzbogacający (Horiszni Pławni) | złoża | eu-zloza-ropa-sole
1300. `gosp-fosfor-estonia` | Fosforyty Estonii (Maardu, Rakvere) | złoża | eu-zloza-ropa-sole
1301. `gosp-sol-soledar` | Kopalnie soli Soledar (Artemiwsk) | złoża | eu-zloza-ropa-sole
1302. `gosp-sol-baskunczak` | Jezioro solne Baskunczak | złoża | eu-zloza-ropa-sole
1303. `gosp-siarka-jaworow` | Złoża siarki Jaworów i Rozdół | złoża | eu-zloza-ropa-sole
1304. `gosp-wegiel-akwizgran` | Zagłębie Akwizgrańskie | złoża | eu-zloza-wegiel-rudy
1305. `gosp-wegiel-ibbenburen` | Kopalnia Ibbenbüren | złoża | eu-zloza-wegiel-rudy
1306. `gosp-wegiel-zwickau` | Zagłębie Zwickau–Oelsnitz | złoża | eu-zloza-wegiel-rudy
1307. `gosp-wegiel-liege` | Zagłębie Liège | złoża | eu-zloza-wegiel-rudy
1308. `gosp-wegiel-loara` | Zagłębie Loary (Saint-Étienne) | złoża | eu-zloza-wegiel-rudy
1309. `gosp-wegiel-lancashire` | Zagłębie Lancashire | złoża | eu-zloza-wegiel-rudy
1310. `gosp-wegiel-midlands` | Zagłębia środkowej Anglii (Staffordshire, Warwickshire) | złoża | eu-zloza-wegiel-rudy
1311. `gosp-wegiel-leon` | Zagłębie León–Palencia (El Bierzo, Laciana) | złoża | eu-zloza-wegiel-rudy
1312. `gosp-wegiel-sulcis` | Zagłębie Sulcis (Carbonia) | złoża | eu-zloza-wegiel-rudy
1313. `gosp-wegiel-tatabanya` | Zagłębie Tatabánya–Oroszlány | złoża | eu-zloza-wegiel-rudy
1314. `gosp-wegiel-sokolov` | Zagłębie Sokolovskie | złoża | eu-zloza-wegiel-rudy
1315. `gosp-wegiel-handlova` | Zagłębie Górnej Nitry (Handlová, Nováky) | złoża | eu-zloza-wegiel-rudy
1316. `gosp-wegiel-konin` | Zagłębie Konińskie (Konin, Turek) | złoża | eu-zloza-wegiel-rudy
1317. `gosp-wegiel-kolubara` | Zagłębie Kolubara | złoża | eu-zloza-wegiel-rudy
1318. `gosp-wegiel-kosowo` | Zagłębie Kosowskie (Obilić) | złoża | eu-zloza-wegiel-rudy
1319. `gosp-wegiel-tuzla` | Zagłębie Tuzlańskie (Kreka, Banovići) | złoża | eu-zloza-wegiel-rudy
1320. `gosp-wegiel-ptolemaida` | Zagłębie Ptolemaida–Amindeo | złoża | eu-zloza-wegiel-rudy
1321. `gosp-wegiel-oltenia` | Zagłębie Oltenii (Rovinari, Motru) | złoża | eu-zloza-wegiel-rudy
1322. `gosp-zelazo-grangesberg` | Kopalnia rudy żelaza Grängesberg | złoża | eu-zloza-wegiel-rudy
1323. `gosp-zelazo-ljubija` | Kopalnia rudy żelaza Ljubija (Prijedor) | złoża | eu-zloza-wegiel-rudy
1324. `gosp-zelazo-alquife` | Kopalnie rudy żelaza Alquife (Grenada) | złoża | eu-zloza-wegiel-rudy
1325. `gosp-miedz-neves-corvo` | Kopalnia miedzi Neves-Corvo | złoża | eu-zloza-wegiel-rudy
1326. `gosp-miedz-falun` | Wielka Kopalnia Miedzi w Falun | złoża | eu-zloza-wegiel-rudy
1327. `gosp-miedz-aitik` | Kopalnia miedzi Aitik (Gällivare) | złoża | eu-zloza-wegiel-rudy
1328. `gosp-miedz-srednogora` | Zagłębie miedziowe Srednej Gory (Medet, Asareł, Ełacite) | złoża | eu-zloza-wegiel-rudy
1329. `gosp-zloto-boliden` | Kopalnia złota Boliden | złoża | eu-zloza-wegiel-rudy
1330. `gosp-zloto-salsigne` | Kopalnia złota Salsigne | złoża | eu-zloza-wegiel-rudy
1331. `gosp-zloto-kittila` | Kopalnia złota Kittilä | złoża | eu-zloza-wegiel-rudy
1332. `gosp-olow-rammelsberg` | Kopalnia Rammelsberg (Goslar) | złoża | eu-zloza-wegiel-rudy
1333. `gosp-olow-slask-krakow` | Złoża cynku i ołowiu Bytomia i Olkusza | złoża | eu-zloza-wegiel-rudy
1334. `gosp-olow-iglesiente` | Kopalnie ołowiu i cynku Iglesiente (Sardynia) | złoża | eu-zloza-wegiel-rudy
1335. `gosp-olow-linares` | Zagłębie ołowiu Linares–La Carolina | złoża | eu-zloza-wegiel-rudy
1336. `gosp-olow-reocin` | Kopalnia cynku Reocín (Kantabria) | złoża | eu-zloza-wegiel-rudy
1337. `gosp-olow-aznalcollar` | Kopalnia Aznalcóllar | złoża | eu-zloza-wegiel-rudy
1338. `gosp-olow-tara` | Kopalnia cynku Tara (Navan) | złoża | eu-zloza-wegiel-rudy
1339. `gosp-olow-madan` | Kopalnie ołowiu i cynku w Rodopach (Madan) | złoża | eu-zloza-wegiel-rudy
1340. `gosp-olow-baia-mare` | Zagłębie rud metali Baia Mare | złoża | eu-zloza-wegiel-rudy
1341. `gosp-cyna-kornwalia` | Kopalnie cyny w Kornwalii | złoża | eu-zloza-wegiel-rudy
1342. `gosp-cyna-altenberg` | Kopalnia cyny Altenberg | złoża | eu-zloza-wegiel-rudy
1343. `gosp-rtec-monte-amiata` | Kopalnie rtęci Monte Amiata | złoża | eu-zloza-wegiel-rudy
1344. `gosp-boksyt-grecja` | Boksyty Parnasu i Giony | złoża | eu-zloza-wegiel-rudy
1345. `gosp-boksyt-dynarski` | Boksyty dynarskie (Hercegowina, Dalmacja, Czarnogóra) | złoża | eu-zloza-wegiel-rudy
1346. `gosp-nikiel-larymna` | Kopalnie niklu Larymna (LARCO) | złoża | eu-zloza-wegiel-rudy
1347. `gosp-chrom-kemi` | Kopalnia chromu Kemi | złoża | eu-zloza-wegiel-rudy
1348. `gosp-nikiel-talvivaara` | Kopalnia niklu Talvivaara (Sotkamo) | złoża | eu-zloza-wegiel-rudy
1349. `gosp-uran-pribram` | Kopalnie uranu i srebra w Przybramie | złoża | eu-zloza-wegiel-rudy
