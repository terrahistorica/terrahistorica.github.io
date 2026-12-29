// Czarny gabinet – część „Naprawdę”: krótka historia i źródła (co najmniej trzy, bez Wikipedii). Pole mapa: rok i widok mapy historycznej.
(function (g) {
  const H = {
  "cezar": {
    "tekst": "O takim szyfrze pisze Swetoniusz w żywocie Juliusza Cezara. W poufnych sprawach Cezar zapisywał D zamiast A, E zamiast B i tak dalej, czyli przesuwał alfabet o trzy litery. Kto znał ten pomysł, czytał list w kilka chwil. Przesunięć jest tylko 25, więc dziś wystarczy sprawdzić je po kolei.",
    "zrodla": [
      {
        "t": "C. Suetonius Tranquillus, Divus Julius, chapter 56",
        "w": "Perseus Digital Library, Tufts University",
        "u": "https://www.perseus.tufts.edu/hopper/text?doc=Perseus%3Atext%3A1999.02.0132%3Alife%3Djul.%3Achapter%3D56"
      },
      {
        "t": "Ancient Cybersecurity II: Cracking the Caesar Cipher",
        "w": "Antigone Journal, Martine Diepenbroek",
        "u": "https://antigonejournal.com/2021/09/cracking-caesar-cipher/"
      },
      {
        "t": "Part 1 – Foundations and Classical Ciphers (CS 419)",
        "w": "Rutgers University, Paul Krzyzanowski",
        "u": "https://people.cs.rutgers.edu/~pxk/classes/419/notes/crypto-1.html"
      }
    ]
  },
  "alberti": {
    "tekst": "Około 1467 roku architekt i uczony Leon Battista Alberti opisał tarczę z dwóch krążków, z których jeden się obraca. Radził zmieniać ustawienie w trakcie pisania. Ta sama litera raz wygląda tak, a raz inaczej, więc samo liczenie liter przestaje wystarczać. To najstarszy znany w Europie opis szyfru z wieloma alfabetami.",
    "zrodla": [
      {
        "t": "Part 1 – Foundations and Classical Ciphers (CS 419)",
        "w": "Rutgers University, Paul Krzyzanowski",
        "u": "https://people.cs.rutgers.edu/~pxk/classes/419/notes/crypto-1.html"
      },
      {
        "t": "Alberti Cipher Disk",
        "w": "The Cipher Museum (za: D. Kahn, The Codebreakers)",
        "u": "https://ciphermuseum.com/ciphers/alberti-disk.html"
      },
      {
        "t": "Leon Battista Alberti's cipher disk",
        "w": "Telsy",
        "u": "https://www.telsy.com/en/leon-battista-albertis-cipher-disk/"
      },
      {
        "t": "Renaissance science – XLVI",
        "w": "The Renaissance Mathematicus, Thony Christie (historyk nauki, blog)",
        "u": "https://thonyc.wordpress.com/2022/11/02/renaissance-science-xlvi/"
      }
    ]
  },
  "atbasz": {
    "tekst": "Atbasz to dawny hebrajski sposób zapisu: pierwsza litera alfabetu zamienia się z ostatnią, druga z przedostatnią. W Księdze Jeremiasza pojawia się słowo „Szeszak”, które tak odczytane daje „Babel”, czyli Babilon. Nie wiadomo, czy chodziło o ukrycie nazwy. W jednym z tych miejsc Babilon jest wymieniony wprost tuż obok.",
    "zrodla": [
      {
        "t": "Jeremiah 25:26 Commentaries – Cambridge Bible for Schools and Colleges",
        "w": "Bible Hub (przedruk komentarza)",
        "u": "https://biblehub.com/commentaries/jeremiah/25-26.htm"
      },
      {
        "t": "Rashi on Jeremiah 25:26 (komentarz średniowieczny)",
        "w": "Sefaria",
        "u": "https://www.sefaria.org/Rashi_on_Jeremiah.25.26"
      },
      {
        "t": "Jeremiah 51:41",
        "w": "Sefaria",
        "u": "https://www.sefaria.org/Jeremiah.51.41"
      }
    ]
  },
  "skytale": {
    "tekst": "Plutarch opisuje, jak Sparta wysyłała rozkazy wodzom: pasek pergaminu nawijano na laskę i pisano wzdłuż niej. Odbiorca potrzebował laski tej samej grubości. Plutarch żył jednak kilkaset lat po opisywanych wydarzeniach. Historycy do dziś spierają się, czy Spartanie naprawdę używali laski do szyfrowania, czy była to zwykła metoda przesyłania listów.",
    "zrodla": [
      {
        "t": "Lysander, przekład Drydena",
        "w": "The Internet Classics Archive, MIT",
        "u": "https://classics.mit.edu/Plutarch/lysander.html"
      },
      {
        "t": "Myths and Histories of the Spartan scytale (rozprawa doktorska)",
        "w": "University of Bristol, Martine Diepenbroek",
        "u": "https://research-information.bris.ac.uk/ws/portalfiles/portal/263833703/Myths_and_Histories_of_the_Spartan_scytale_29_11_2020.pdf"
      },
      {
        "t": "The Spartan scytale and developments in ancient and modern cryptography (recenzja)",
        "w": "Bryn Mawr Classical Review",
        "u": "https://bmcr.brynmawr.edu/2024/2024.08.03/"
      },
      {
        "t": "Scytale",
        "w": "The Cipher Museum",
        "u": "https://ciphermuseum.com/ciphers/scytale.html"
      }
    ]
  },
  "alkindi": {
    "tekst": "Al-Kindi, uczony z Bagdadu, w IX wieku zostawił najstarszy znany opis tej metody. Trzeba policzyć znaki w szyfrze i litery w zwykłym tekście, a potem zestawić najczęstsze z najczęstszymi. Jego rękopis odnaleziono w Stambule w XX wieku, a w 1987 roku wydano go drukiem. Częstości, które widać w tej grze, policzono z polskich tekstów w Archiwum Terra Historica.",
    "zrodla": [
      {
        "t": "The Black Chamber – Cracking the Substitution Cipher",
        "w": "Simon Singh",
        "u": "https://www.simonsingh.net/The_Black_Chamber/crackingsubstitution.html"
      },
      {
        "t": "Arab Origins of Cryptology",
        "w": "Muslim Heritage (FSTC)",
        "u": "https://muslimheritage.com/arab-origins-of-cryptology/"
      },
      {
        "t": "Part 1 – Foundations and Classical Ciphers (CS 419)",
        "w": "Rutgers University, Paul Krzyzanowski",
        "u": "https://people.cs.rutgers.edu/~pxk/classes/419/notes/crypto-1.html"
      },
      {
        "t": "Code Breaking a Thousand Years Ago",
        "w": "1001 Inventions",
        "u": "https://www.1001inventions.com/code-breaking/"
      }
    ]
  },
  "stuart": {
    "tekst": "W 1586 roku uwięziona Maria Stuart wymieniała tajne listy ze spiskowcami Anthony’ego Babingtona. Listy przemycano w beczkach piwa, ale tę drogę od początku kontrolował Francis Walsingham, a szyfr czytał jego człowiek Thomas Phelippes. W prawdziwym szyfrze osobne znaki miały też całe słowa. Marię ścięto 8 lutego 1587 roku. Obok odczytanych listów przeciw niej użyto zeznań spiskowców.",
    "zrodla": [
      {
        "t": "The Gallows Letter",
        "w": "British Library",
        "u": "https://www.bl.uk/stories/blogs/posts/the-gallows-letter"
      },
      {
        "t": "Elizabeth I and Mary, Queen of Scots",
        "w": "Royal Museums Greenwich",
        "u": "https://www.rmg.co.uk/stories/royal-history/elizabeth-i-mary-queen-scots"
      },
      {
        "t": "The Babington Plot",
        "w": "Tudor Times",
        "u": "https://www.tudortimes.co.uk/people/mary-queen-of-scots-life-story/the-babington-plot"
      },
      {
        "t": "The Babington Plot Cipher",
        "w": "The Cipher Museum",
        "u": "https://ciphermuseum.com/ciphers/babington.html"
      }
    ]
  },
  "vigenere": {
    "tekst": "Szyfr z powtarzanym hasłem nosi nazwisko Blaise’a de Vigenère’a, ale bardzo podobny pomysł ogłosił już w 1553 roku Włoch Giovan Battista Bellaso. Vigenère opisał później inną odmianę, a nazwa przylgnęła do niego przez pomyłkę. Szyfr długo nazywano „le chiffre indéchiffrable”, czyli nie do złamania.",
    "zrodla": [
      {
        "t": "Part 1 – Foundations and Classical Ciphers (CS 419)",
        "w": "Rutgers University, Paul Krzyzanowski",
        "u": "https://people.cs.rutgers.edu/~pxk/classes/419/notes/crypto-1.html"
      },
      {
        "t": "Chapter 5: The Vigenère Cipher and Kasiski Examination",
        "w": "Uniwersytet im. Adama Mickiewicza w Poznaniu, B. Naskręcki",
        "u": "https://bnaskrecki.faculty.wmi.amu.edu.pl/crypto/book/part2_classical_polyalphabetic/ch05_vigenere_kasiski_sage.html"
      },
      {
        "t": "Vigenère Cipher",
        "w": "The Cipher Museum (za: D. Kahn, The Codebreakers)",
        "u": "https://ciphermuseum.com/ciphers/vigenere.html"
      }
    ]
  },
  "kasiski": {
    "tekst": "W 1863 roku pruski oficer Friedrich Kasiski opisał, jak złamać szyfr z hasłem. Jeśli ten sam fragment trafi na te same litery hasła, wygląda tak samo, a odległość między powtórzeniami dzieli się przez długość hasła. Czasem powtórzenie jest przypadkowe, więc to wskazówka, a nie pewność. Anglik Charles Babbage doszedł do tego wcześniej, ale swojego odkrycia nie ogłosił.",
    "zrodla": [
      {
        "t": "Kasiski's Method",
        "w": "Michigan Technological University, C.-K. Shene",
        "u": "https://pages.mtu.edu/~shene/NSF-4/Tutorial/VIG/Vig-Kasiski.html"
      },
      {
        "t": "Chapter 5: The Vigenère Cipher and Kasiski Examination",
        "w": "Uniwersytet im. Adama Mickiewicza w Poznaniu, B. Naskręcki",
        "u": "https://bnaskrecki.faculty.wmi.amu.edu.pl/crypto/book/part2_classical_polyalphabetic/ch05_vigenere_kasiski_sage.html"
      },
      {
        "t": "Some Facets of Complexity Theory and Cryptography: A Five-Lectures Tutorial",
        "w": "arXiv, Jörg Rothe",
        "u": "https://arxiv.org/pdf/cs/0111056"
      },
      {
        "t": "Part 1 – Foundations and Classical Ciphers (CS 419)",
        "w": "Rutgers University, Paul Krzyzanowski",
        "u": "https://people.cs.rutgers.edu/~pxk/classes/419/notes/crypto-1.html"
      }
    ]
  },
  "tannenberg": {
    "tekst": "W sierpniu 1914 roku sztaby dwóch rosyjskich armii nadawały część rozkazów przez radio otwartym tekstem, a część łatwym szyfrem. Niemcy słuchali i dzięki temu wiedzieli, dokąd idą obie armie. Pod Tannenbergiem otoczyli i rozbili 2. Armię. Podsłuch bardzo im pomógł, ale nie był jedyny: korzystali też z rozpoznania lotniczego.",
    "zrodla": [
      {
        "t": "Battle Tannenberg, 1914",
        "w": "Military History Online",
        "u": "https://militaryhistoryonline.com/wwi/articles/tannenberg.aspx"
      },
      {
        "t": "The Battle of Tannenburg: Massacre in the Marshes",
        "w": "Warfare History Network",
        "u": "https://warfarehistorynetwork.com/article/the-battle-of-tannenburg-massacre-in-the-marshes/"
      },
      {
        "t": "The Guns of August, rozdział „Tannenberg” (Barbara W. Tuchman)",
        "w": "książka; tekst w serwisie erenow.org",
        "u": "https://erenow.org/ww/augustguns/20.php"
      }
    ],
    "mapa": {
      "rok": 1914,
      "widok": "53.6,20.3,7"
    }
  },
  "jutlandia": {
    "tekst": "30 maja 1916 roku brytyjski Pokój 40 odczytał niemieckie depesze o zbiórce floty. Admiralicja wysłała swoje okręty w morze kilka godzin przed tym, jak wypłynęli Niemcy, i tak doszło do bitwy jutlandzkiej. Admirał Henry Jackson wspominał w 1920 roku, że pomógł też namiar radiowy, który nagle przesunął się o półtora stopnia. Dokładna historia Pokoju 40 tego nie potwierdza i tłumaczy rozkaz samymi depeszami.",
    "zrodla": [
      {
        "t": "Room 40: British Naval Intelligence 1914–18 (Patrick Beesly), s. 152–155",
        "w": "książka; skan w Internet Archive",
        "u": "https://dn790006.ca.archive.org/0/items/room40/Room%2040%20;.pdf"
      },
      {
        "t": "The Battle of Jutland",
        "w": "The Western Front Association",
        "u": "https://www.westernfrontassociation.com/world-war-i-articles/the-battle-of-jutland-may-1916/"
      },
      {
        "t": "Battle of Jutland",
        "w": "National Museum of the Royal New Zealand Navy",
        "u": "https://navymuseum.co.nz/explore/by-themes/world-war-one/battle-of-jutland/"
      },
      {
        "t": "WW1: Sea",
        "w": "Marconi Heritage Group",
        "u": "https://marconiheritage.org/ww1-sea.html"
      },
      {
        "t": "Christmas Party 1929 for the Round family (excerpt)",
        "w": "London’s Screen Archives",
        "u": "https://www.londonsscreenarchives.org.uk/title/21910/"
      }
    ],
    "mapa": {
      "rok": 1916,
      "widok": "56.5,6,6"
    }
  },
  "zimmermann": {
    "tekst": "16 stycznia 1917 roku niemiecki minister Arthur Zimmermann zaproponował Meksykowi sojusz na wypadek wojny ze Stanami Zjednoczonymi. Obiecywał zgodę na odzyskanie Teksasu, Nowego Meksyku i Arizony. Telegram przechwycił i odczytał brytyjski Pokój 40. Amerykańska prasa wydrukowała go 1 marca, a 6 kwietnia Kongres wypowiedział Niemcom wojnę. Drugą ważną przyczyną były ataki okrętów podwodnych.",
    "zrodla": [
      {
        "t": "Zimmermann Telegram (1917)",
        "w": "U.S. National Archives",
        "u": "https://www.archives.gov/milestone-documents/zimmermann-telegram"
      },
      {
        "t": "The Zimmermann Telegram and Room 40",
        "w": "History of Government, rząd brytyjski",
        "u": "https://history.blog.gov.uk/2017/01/16/the-zimmermann-telegram-and-room-40/"
      },
      {
        "t": "The Zimmermann Telegram (Prologue Magazine)",
        "w": "U.S. National Archives",
        "u": "https://www.archives.gov/publications/prologue/2016/winter/zimmermann-telegram"
      },
      {
        "t": "The Zimmermann Telegram (Cryptologic Quarterly)",
        "w": "NSA; kopia w Internet Archive",
        "u": "https://dn790007.ca.archive.org/0/items/the_zimmermann_telegram-nsa/the_zimmermann_telegram.pdf"
      },
      {
        "t": "Arkusz odszyfrowania telegramu Zimmermanna (2 III 1917)",
        "w": "U.S. National Archives, DocsTeach",
        "u": "https://www.docsteach.org/documents/document/zimmermann-telegram-decode-worksheet"
      },
      {
        "t": "Telegram zaszyfrowany, blankiet Western Union z 19 I 1917",
        "w": "U.S. National Archives",
        "u": "https://www.archives.gov/files/education/images/zimmermannasreceived.jpg"
      }
    ],
    "mapa": {
      "rok": 1917,
      "widok": "25,-100,4"
    },
    "uwaga": "Numery grup są prawdziwe: pochodzą z arkusza odszyfrowania w Archiwach Narodowych USA. Fragment od słowa TEKSAS do końca nazwy ARIZONA ma ten sam układ co na telegramie, bez grupy oznaczającej przecinek. Kolejność pozostałych słów uprościliśmy."
  },
  "adfgvx": {
    "tekst": "Szyfr wprowadziła armia niemiecka w marcu 1918 roku, najpierw z pięcioma literami, a od czerwca z szóstą, V. Litery wybrano prawdopodobnie dlatego, że ich znaki Morse’a trudno pomylić. Francuski kapitan Georges Painvin złamał klucze z części dni. Odczytany na początku czerwca „radiogram zwycięstwa” pomógł ustalić miejsce uderzenia. Niemcy ruszyli 9 czerwca w stronę Compiègne i zostali zatrzymani.",
    "zrodla": [
      {
        "t": "Deciphering ADFGVX messages from the Eastern Front of World War I (Lasry, Niebel, Kopal, Wacker), Cryptologia 2016",
        "w": "artykuł naukowy, m.in. Uniwersytet w Kassel",
        "u": "https://www.apprendre-en-ligne.net/crypto/bibliotheque/PDF/adfgvx.pdf"
      },
      {
        "t": "ADFGVX Cipher (Chris Christensen)",
        "w": "Northern Kentucky University",
        "u": "https://websites.nku.edu/~christensen/1901cscmat483%20section%2012%20ADFGVX.pdf"
      },
      {
        "t": "Le radiogramme de la victoire",
        "w": "Annales des Mines",
        "u": "https://www.annales.org/archives/x/radiogramme.html"
      },
      {
        "t": "Painvin, Jean (X1905)",
        "w": "École polytechnique, biblioteka",
        "u": "https://www.polytechnique.edu/bibliotheque/actualites/painvin-jean-x1905"
      },
      {
        "t": "Le radiogramme de la victoire",
        "w": "Bibm@th.net",
        "u": "https://www.bibmath.net/crypto/index.php?action=affiche&quoi=debvingt/radiogramme"
      }
    ],
    "mapa": {
      "rok": 1918,
      "widok": "49.5,2.8,7"
    },
    "uwaga": "Prawdziwy szyfr miał jeszcze drugi krok: po zamianie na pary litery przestawiano kolumnami. Tutaj go pominęliśmy. Z przestawianiem kolumn zmierzysz się w „Egzaminie w Poznaniu”."
  },
  "kratownica": {
    "tekst": "Kartę z okienkami opisał w 1881 roku austriacki oficer Eduard Fleissner von Wostrowitz. Armia niemiecka używała takich kart krótko, na przełomie 1916 i 1917 roku. Rozmiary miały imiona: ANNA, BERTA, CLARA, DORA, EMIL i FRANZ. Karta 6 na 6, taka jak tutaj, to BERTA. Francuzi rozpoznali ten szyfr już w styczniu 1917 roku.",
    "zrodla": [
      {
        "t": "Other Transposition Ciphers (Chris Christensen; cytuje D. Kahna, The Codebreakers)",
        "w": "Northern Kentucky University",
        "u": "https://websites.nku.edu/~christensen/1402%20other%20transposition%20ciphers.pdf"
      },
      {
        "t": "New Findings in a WWI Notebook of Luigi Sacco (Paolo Bonavoglia), HistoCrypt 2018",
        "w": "Linköping University Electronic Press",
        "u": "https://ep.liu.se/ecp/149/015/ecp18149015.pdf"
      },
      {
        "t": "Fleissner Turning Grille",
        "w": "The Cipher Museum",
        "u": "https://ciphermuseum.com/ciphers/turning-grille.html"
      },
      {
        "t": "Fleißnersche Schablone",
        "w": "kryptografie.de",
        "u": "https://kryptografie.de/kryptografie/chiffre/fleissner.htm"
      }
    ]
  },
  "kowalewski": {
    "tekst": "Latem 1919 roku porucznik Jan Kowalewski złamał pierwsze szyfry Armii Czerwonej. Szukał słowa „dywizja”: po rosyjsku „дивизия” ma siedem liter, a co druga to „и”. Potem do pracy włączyli się matematycy, między innymi Stefan Mazurkiewicz, Wacław Sierpiński i Stanisław Leśniewski. Do końca wojny Polacy złamali ponad sto kluczy i odczytali kilka tysięcy depesz.",
    "zrodla": [
      {
        "t": "Jan Kowalewski. Oto jest ktoś, kto odczytuje bolszewickie szyfry (Bartłomiej Kluska)",
        "w": "IPN, Oddział w Łodzi",
        "u": "https://lodz.ipn.gov.pl/download/84/461321/BroszuraKowalewskinternet06072020.pdf"
      },
      {
        "t": "Prof. G. Nowik: Jan Kowalewski o Rosji wiedział właściwie wszystko",
        "w": "dzieje.pl (PAP, Muzeum Historii Polski)",
        "u": "https://dzieje.pl/wiadomosci/prof-g-nowik-jan-kowalewski-o-rosji-wiedzial-wlasciwie-wszystko"
      },
      {
        "t": "Prof. G. Nowik: Polacy w 1919 r. zapoczątkowali coś, czego nie zrobiło ani brytyjskie, ani francuskie biuro szyfrów",
        "w": "dzieje.pl (PAP, Muzeum Historii Polski)",
        "u": "https://dzieje.pl/wiadomosci/prof-g-nowik-polacy-w-1919-r-zapoczatkowali-cos-czego-nie-zrobilo-ani-brytyjskie-ani"
      },
      {
        "t": "Zwycięskie szyfry (Wojtek Duch)",
        "w": "historia.org.pl",
        "u": "https://historia.org.pl/2020/08/13/zwycieskie-szyfry-zlamanie-kodow-sowieckiej-armii-pozwolilo-wygrac-bitwe-warszawska/"
      }
    ],
    "mapa": {
      "rok": 1919,
      "widok": "52.5,25,6"
    },
    "uwaga": "Prawdziwe depesze były po rosyjsku. Tutaj tekst jest polski, a zamiast „дивизия” szukamy słowa KAWALERIA, które też ma trzy razy tę samą literę."
  },
  "biblia": {
    "tekst": "W połowie sierpnia 1920 roku, w czasie Bitwy Warszawskiej, radiostacja na warszawskiej Cytadeli zagłuszała sowiecką łączność. Przez ponad dobę nadawano alfabetem Morse’a tekst Pisma Świętego. Źródła różnią się co do dokładnych godzin i fragmentu. Sowiecka 4. Armia straciła łączność głównie dlatego, że utraciła radiostację w Ciechanowie, a zagłuszanie utrudniło odbiór na drugim aparacie.",
    "zrodla": [
      {
        "t": "Prof. Grzegorz Nowik: nie było „cudu nad Wisłą” (wywiad)",
        "w": "iSokółka.eu",
        "u": "https://isokolka.eu/kraj-swiat/71384-prof-grzegorz-nowik-nie-bylo-cudu-nad-wisla-cudem-byla-wiedza-o-planach-bolszewikow-wywiad"
      },
      {
        "t": "Cytadela Warszawska",
        "w": "Urząd Dzielnicy Żoliborz m.st. Warszawy",
        "u": "https://zoliborz.um.warszawa.pl/-/cytadela-warszawska"
      },
      {
        "t": "The Citadel radio station, 1918–1920: messages and intelligence",
        "w": "cytadelawarszawska.pl, za P. Bezakiem (Muzeum Niepodległości, 2020)",
        "u": "https://www.cytadelawarszawska.pl/en/blog/citadel-radio-station-1918-1920/"
      },
      {
        "t": "Artykuł Łukasza Zalesińskiego o Bitwie Warszawskiej",
        "w": "Polska Zbrojna",
        "u": "https://www.polska-zbrojna.pl/home/articleshow/31864"
      },
      {
        "t": "Bitwa Warszawska 1920 (Łukasz Przybyło)",
        "w": "IPN, Oddział w Szczecinie",
        "u": "https://edukacja.ipn.gov.pl/download/87/446763/BitwaWarszawska1920WEB.pdf"
      }
    ],
    "mapa": {
      "rok": 1920,
      "widok": "52.6,20.8,7"
    },
    "uwaga": "Zagłuszanie nie mieszało liter tak równo jak w tej zagadce. Obcy tekst po prostu zagłuszał rozkazy. Fragment Biblii to początek Księgi Rodzaju."
  },
  "poznan": {
    "tekst": "15 stycznia 1929 roku w Poznaniu ruszył tajny kurs kryptologii dla studentów matematyki. Chodzili na niego Marian Rejewski, Jerzy Różycki i Henryk Zygalski. Najlepsi słuchacze pracowali potem w poznańskiej placówce Biura Szyfrów i łamali niemiecki szyfr podwójnego przestawienia. To właśnie taki szyfr jak tutaj, tylko że kolumny mieszano dwa razy.",
    "zrodla": [
      {
        "t": "Tajemnice kursu kryptologicznego",
        "w": "Centrum Szyfrów Enigma, Poznań",
        "u": "https://csenigma.pl/enigma/tajemnice-kursu-kryptologicznego/"
      },
      {
        "t": "Tajemniczy jak Enigma (Krzysztof Osiński)",
        "w": "IPN, Przystanek Historia",
        "u": "https://przystanekhistoria.pl/pa2/teksty/113254,Tajemniczy-jak-Enigma-czyli-slow-kilka-o-pewnym-kryptologu-z-Bydgoszczy.html"
      },
      {
        "t": "To oni złamali Enigmę",
        "w": "Agencja Wywiadu",
        "u": "https://aw.gov.pl/pl/historia/348,To-oni-zlamali-Enigme.html"
      },
      {
        "t": "Marian Rejewski w służbie polskiej kryptologii",
        "w": "Agencja Bezpieczeństwa Wewnętrznego",
        "u": "https://abw.gov.pl/ftp/foto/Konferencje/Ludzie_sluzb/Rejewski/M__Rejewski_-_w_sluzbie____-_14_11_2022_-_NOWY_.pdf"
      },
      {
        "t": "Wojny kryptologów",
        "w": "Kultura Poznań (Miasto Poznań)",
        "u": "https://kultura.poznan.pl/mim/kultura/news/wojny-kryptologow,101334.html"
      }
    ],
    "mapa": {
      "rok": 1929,
      "widok": "52.4,16.9,6"
    }
  },
  "rejewski": {
    "tekst": "Na przełomie 1932 i 1933 roku Marian Rejewski odtworzył obliczeniami połączenia w wirnikach wojskowej Enigmy, choć jej nie miał. Pomogły dokumenty od francuskiego wywiadu, zdobyte przez agenta Hansa-Thilo Schmidta, w tym tabele kluczy na wrzesień i październik 1932 roku. Potem do pracy nad Enigmą dołączyli Jerzy Różycki i Henryk Zygalski.",
    "zrodla": [
      {
        "t": "Polish Mathematicians Finding Patterns in Enigma Messages (Chris Christensen, 2007)",
        "w": "Mathematics Magazine, Mathematical Association of America",
        "u": "https://www.matematiksider.dk/enigma/MAA%20article%20about%20Enigma%20.pdf"
      },
      {
        "t": "An Application of the Theory of Permutations in Breaking the Enigma Cipher (Marian Rejewski, 1980)",
        "w": "CryptoCellar Research (przedruk artykułu Rejewskiego)",
        "u": "https://cryptocellar.org/enigma/files/rew80.pdf"
      },
      {
        "t": "Marian Rejewski w służbie polskiej kryptologii (2022)",
        "w": "Agencja Bezpieczeństwa Wewnętrznego",
        "u": "https://abw.gov.pl/ftp/foto/Konferencje/Ludzie_sluzb/Rejewski/M__Rejewski_-_w_sluzbie____-_14_11_2022_-_NOWY_.pdf"
      },
      {
        "t": "90 lat temu Polacy złamali szyfr Enigmy",
        "w": "Instytut Pamięci Narodowej",
        "u": "https://ipn.gov.pl/pl/dla-mediow/komunikaty/175923,90-lat-temu-Polacy-zlamali-szyfr-Enigmy.html"
      },
      {
        "t": "Bombe",
        "w": "Crypto Museum",
        "u": "https://www.cryptomuseum.com/crypto/bombe/index.htm"
      },
      {
        "t": "Marian Rejewski (1905–1980)",
        "w": "dzieje.pl (PAP i Muzeum Historii Polski)",
        "u": "https://dzieje.pl/postacie/marian-rejewski-1905-1980"
      }
    ],
    "mapa": {
      "rok": 1932,
      "widok": "52.24,21,6"
    },
    "uwaga": "Maszyna w tej grze liczy tak jak Enigma I z trzema wirnikami. Tabela kluczy i zasada układania wirników są wymyślone na potrzeby zagadki. Pominęliśmy łącznicę, która pojawi się w ostatniej zagadce."
  },
  "pyry": {
    "tekst": "25 i 26 lipca 1939 roku w Pyrach pod Warszawą polskie Biuro Szyfrów pokazało Francuzom i Brytyjczykom wszystko, co wiedziało o Enigmie, i obiecało im kopie maszyny. Miesiąc później wybuchła wojna. Enigma miała słabość: przez walec odwracający żadna litera nie mogła przejść na samą siebie. Dlatego dało się sprawdzać, gdzie w depeszy może stać odgadnięte słowo, na przykład z prognozy pogody.",
    "zrodla": [
      {
        "t": "The Pyry Forest Meeting",
        "w": "GCHQ",
        "u": "https://www.gchq.gov.uk/information/the-pyry-forest-meeting"
      },
      {
        "t": "Enigma (Jack Copeland, w: The Essential Turing)",
        "w": "Oxford University Press, kopia: CryptoCellar",
        "u": "https://cryptocellar.org/turing/0-19-825080-0.pdf"
      },
      {
        "t": "Sylwetki wywiadu: Jerzy Różycki",
        "w": "Agencja Wywiadu",
        "u": "https://aw.gov.pl/pl/historia/sylwetki-wywiadu/129,Sylwetki-wywiadu.html"
      },
      {
        "t": "History of the Enigma",
        "w": "Crypto Museum",
        "u": "https://www.cryptomuseum.com/crypto/enigma/hist.htm"
      },
      {
        "t": "Polish Mathematicians Finding Patterns in Enigma Messages (Chris Christensen, 2007)",
        "w": "Mathematics Magazine, Mathematical Association of America",
        "u": "https://www.matematiksider.dk/enigma/MAA%20article%20about%20Enigma%20.pdf"
      },
      {
        "t": "The Enigma – 2 (Tony Sale)",
        "w": "Codes and Ciphers",
        "u": "https://www.codesandciphers.org.uk/enigma/enigma2.htm"
      }
    ],
    "mapa": {
      "rok": 1939,
      "widok": "52.13,21.05,7"
    }
  },
  "bomba": {
    "tekst": "Polska bomba z 1938 roku sprawdzała wszystkie 17 576 położeń trzech wirników. Zbudowano sześć takich maszyn, po jednej na każdą kolejność wirników. Brytyjska „Bombe” Alana Turinga działała inaczej: szukała ustawień pasujących do odgadniętego fragmentu tekstu, tak jak w tej zagadce. Pierwszy egzemplarz, „Victory”, trafił do Bletchley Park w marcu 1940 roku.",
    "zrodla": [
      {
        "t": "Resurrecting Bomba Kryptologiczna (David Link, 2009)",
        "w": "Cryptologia",
        "u": "https://alpha60.de/research/bomba_krypt/DavidLink_BombaCryptologiczna_Cryptologia2009.pdf"
      },
      {
        "t": "Marian Rejewski w służbie polskiej kryptologii (2022)",
        "w": "Agencja Bezpieczeństwa Wewnętrznego",
        "u": "https://abw.gov.pl/ftp/foto/Konferencje/Ludzie_sluzb/Rejewski/M__Rejewski_-_w_sluzbie____-_14_11_2022_-_NOWY_.pdf"
      },
      {
        "t": "Bombe",
        "w": "Crypto Museum",
        "u": "https://www.cryptomuseum.com/crypto/bombe/index.htm"
      },
      {
        "t": "Enter Turing and Welchman",
        "w": "The National Museum of Computing",
        "u": "https://www.tnmoc.org/bh-6-enter-turing-and-welchman"
      },
      {
        "t": "Enigma (Jack Copeland, w: The Essential Turing)",
        "w": "Oxford University Press, kopia: CryptoCellar",
        "u": "https://cryptocellar.org/turing/0-19-825080-0.pdf"
      },
      {
        "t": "The Turing-Welchman Bombe",
        "w": "The National Museum of Computing",
        "u": "https://www.tnmoc.org/bombe"
      }
    ],
    "mapa": {
      "rok": 1940,
      "widok": "52,-0.74,6"
    },
    "uwaga": "W grze jest sześć kolejności i 17 576 położeń, razem 105 456 ustawień. Komputer sprawdza je w chwilę. Prawdziwe maszyny potrzebowały godzin. Pętle liter były im potrzebne z powodu łącznicy, której tu nie ma."
  },
  "tajemnica": {
    "tekst": "Świat dowiedział się o złamaniu Enigmy dopiero z książek Gustave’a Bertranda z 1973 roku i Fredericka Winterbothama z 1974 roku. W Polsce Władysław Kozaczuk napisał o udziale Polaków już w 1967 roku. Jerzy Różycki tego nie doczekał: zginął 9 stycznia 1942 roku w katastrofie statku „Lamoricière”. Marian Rejewski wrócił do kraju i pracował w Bydgoszczy jako urzędnik i księgowy. Henryk Zygalski został w Wielkiej Brytanii i uczył matematyki.",
    "zrodla": [
      {
        "t": "Dr hab. T. P. Rutkowski: rola polskich kryptologów była minimalizowana i nienagłaśniana",
        "w": "dzieje.pl (PAP i Muzeum Historii Polski)",
        "u": "https://dzieje.pl/wiadomosci/dr-hab-t-p-rutkowski-rola-polskich-kryptologow-byla-minimalizowana-i-nienaglasniana"
      },
      {
        "t": "The Origins of the Enigma (Władysław Kozaczuk, 1996)",
        "w": "CryptoCellar Research",
        "u": "https://www.cryptocellar.org/enigma/files/origins-of-the-enigma.pdf"
      },
      {
        "t": "Gordon Welchman",
        "w": "Crypto Museum",
        "u": "https://www.cryptomuseum.com/people/gordon_welchman.htm"
      },
      {
        "t": "Sylwetki wywiadu: Jerzy Różycki",
        "w": "Agencja Wywiadu",
        "u": "https://aw.gov.pl/pl/historia/sylwetki-wywiadu/129,Sylwetki-wywiadu.html"
      },
      {
        "t": "Jerzy Witold Rozycki",
        "w": "MacTutor, University of St Andrews",
        "u": "https://mathshistory.st-andrews.ac.uk/Biographies/Rozycki/"
      },
      {
        "t": "Marian Rejewski w służbie polskiej kryptologii (2022)",
        "w": "Agencja Bezpieczeństwa Wewnętrznego",
        "u": "https://abw.gov.pl/ftp/foto/Konferencje/Ludzie_sluzb/Rejewski/M__Rejewski_-_w_sluzbie____-_14_11_2022_-_NOWY_.pdf"
      }
    ],
    "mapa": {
      "rok": 1974,
      "widok": "52.5,10,5"
    },
    "uwaga": "Łącznica zamieniała litery parami przed wirnikami i za nimi. W czasie wojny używano zwykle dziesięciu kabli."
  }
};
  g.HISTORIA = H; if (typeof module !== "undefined") module.exports = H;
})(typeof window !== "undefined" ? window : globalThis);
