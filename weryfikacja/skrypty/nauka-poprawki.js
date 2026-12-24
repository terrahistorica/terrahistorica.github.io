// Poprawki położenia znaczników „Nauka i technika” (na prośbę użytkownika, 24.12.2026).
// node nauka-poprawki.js          – tylko pokazuje; node nauka-poprawki.js --zapisz – zmienia pliki lat (najpierw kopia w dane/_kopie).
const {fs,path,DANE,WYNIKI}=require('./wspolne.js');
const GCAT='https://planet4589.org/space/gcat/tsv/tables/lp.tsv',OSM='https://www.openstreetmap.org/search?query=';
const P=(o,...n)=>n.map(x=>[x,...o]);
const st=(lat,lng,opis)=>[lat,lng,opis,GCAT];
const poprawki=[
 // starty rakiet: właściwa wyrzutnia według katalogu GCAT
 ...P(st(45.9203,63.3423,'wyrzutnia 1 na Bajkonurze zamiast miasta Tiuratam'),91,92,101,103,104,109,113,127,133,135),
 ...P(st(45.996,63.5641,'wyrzutnia 31 na Bajkonurze'),140,141,169),
 ...P(st(46.059,62.983,'wyrzutnia 81 (rakiety Proton) na Bajkonurze'),170,171,173,174,294),
 ...P(st(46.035,63.037,'wyrzutnia 200/39 (rakiety Proton) na Bajkonurze'),254,312),
 ...P(st(28.444,-80.5704,'wyrzutnia LC-26A'),94), ...P(st(28.4501,-80.5625,'wyrzutnia LC-18A'),97), ...P(st(28.4751,-80.5397,'wyrzutnia LC-11'),100),
 ...P(st(28.4472,-80.5649,'wyrzutnia LC-17A'),107,128,136), ...P(st(28.4394,-80.5733,'wyrzutnia LC-5'),111), ...P(st(28.49,-80.547,'wyrzutnia LC-14'),116),
 ...P(st(28.4458,-80.5656,'wyrzutnia LC-17B'),120,320), ...P(st(28.4802,-80.5421,'wyrzutnia LC-12'),123,132,147), ...P(st(28.5067,-80.5546,'wyrzutnia LC-19'),137,142,145),
 ...P(st(28.471,-80.5377,'wyrzutnia LC-36A'),143), ...P(st(28.4681,-80.5411,'wyrzutnia LC-36B'),175,182,184), ...P(st(28.5218,-80.561,'wyrzutnia LC-34'),154),
 ...P(st(28.5833,-80.5831,'wyrzutnia LC-41'),202,310,328), ...P(st(28.562,-80.5772,'wyrzutnia LC-40'),290,329), ...P(st(28.6272,-80.6208,'wyrzutnia LC-39B zamiast 39A'),274,276,296),
 ...P(st(34.7516,-120.6194,'wyrzutnia 75-1-1 w Vandenberg'),125), ...P(st(34.7555,-120.6223,'wyrzutnia SLC-2W w Vandenberg'),178), ...P(st(34.6402,-120.5897,'wyrzutnia SLC-3E w Vandenberg'),207), ...P(st(34.6437,-120.5929,'wyrzutnia SLC-3W w Vandenberg'),209),
 ...P(st(30.7782,-3.0539,'wyrzutnia Brigitte w Hammaguir'),139), ...P(st(41.3062,100.3133,'dawna wyrzutnia 2 w Jiuquan'),168), ...P(st(48.54,46.2978,'wyrzutnia 107 poligonu Kapustin Jar zamiast wsi'),191),
 [292,40.85,129.6666,'kosmodrom Tonghae (Musudan-ri), skąd startowała rakieta, zamiast Pjongjangu','https://planet4589.org/space/gcat/tsv/tables/sites.tsv'],
 // próby jądrowe i rakietowe
 [11,54.1683,13.8008,'stanowisko nr VII w Peenemünde','https://www.wikidata.org/wiki/Q2115519'],
 [56,11.667,162.1941,'krater na miejscu wyspy Elugelab zamiast środka laguny','https://mh.geoview.info/ivy_mike_hbomb_test_crater,7303732'],
 [64,11.6972,165.2719,'krater Bravo zamiast środka laguny','https://commons.wikimedia.org/wiki/Category:Castle_Bravo'],
 [106,26.311,-0.057,'miejsce wybuchu na poligonie Hamoudia','https://hibakusha-worldwide.org/en/locations/reggane'],
 [134,40.8152,89.7925,'miejsce wybuchu z 1964 r. zamiast punktu ok. 160 km dalej','https://www.tandfonline.com/doi/abs/10.1080/01431169608948752'],
 [187,27.095,71.752,'krater próby z 1974 r.','https://virtualglobetrotting.com/map/crater-from-indias-first-atomic-bomb/view/google/'],
 [311,33.7251,51.7242,'ośrodek w Natanz zamiast Teheranu',OSM+'Natanz%20Nuclear%20Facility'],
 [314,41.294,129.094,'miejsce próby w Korei Północnej zamiast Nowego Jorku','https://www.armscontrol.org/act/2006-11/features/technical-analysis-deconstructing-north-koreas-october-9-nuclear-test'],
 // szpitale, laboratoria, siedziby
 [62,40.7622,-73.973,'siedziba IBM przy Madison Avenue 590; punkt stał w wodzie',OSM+'590%20Madison%20Avenue%2C%20New%20York'],
 [84,40.7622,-73.973,'siedziba IBM przy Madison Avenue 590; punkt stał w wodzie',OSM+'590%20Madison%20Avenue%2C%20New%20York'],
 [121,44.6343,-70.6993,'stacja naziemna Andover zamiast środka miejscowości','https://long-lines.com/viewsite/9973'],
 [151,-33.9412,18.4626,'szpital Groote Schuur zamiast centrum Kapsztadu',OSM+'Groote%20Schuur%20Hospital'],
 [228,40.7715,-111.8365,'szpital Uniwersytetu Utah',OSM+'University%20of%20Utah%20Hospital'],
 [280,46.308,6.1358,'obserwatorium w Sauverny; punkt stał we Francji','https://www.wikidata.org/wiki/Q679176'],
 [325,32.8913,-117.2314,'siedziba JCVI przy Science Center Drive zamiast lotniska',OSM+'10355%20Science%20Center%20Drive%2C%20San%20Diego'],
 [458,43.6614,-79.3935,'wydział medyczny Uniwersytetu w Toronto',OSM+'Medical%20Sciences%20Building%2C%20University%20of%20Toronto'],
 [459,43.6586,-79.3882,'Toronto General Hospital',OSM+'Toronto%20General%20Hospital'],
 [486,37.8003,-122.4031,'laboratorium przy Green Street 202','https://noehill.com/sf/landmarks/cal0941.asp'],
 // lotnictwo, wyprawy, radio
 [359,-64.3639,-56.9919,'chata wyprawy na wyspie Snow Hill','https://guidelines.ats.aq/GuideLinePDF/974720a7-faaf-417c-a40a-40584bf98c51/14_Snow_2019_e.pdf'],
 [390,46.1529,-59.9555,'stacja Marconi Towers na południe od Glace Bay','https://www.pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=1755'],
 [399,50.9573,1.818,'Les Baraques (dziś Blériot-Plage), miejsce startu','https://commons.wikimedia.org/wiki/File:2011-07-28_Monument_Louis_Bl%C3%A9riot_%C3%A0_Bl%C3%A9riot-Plage.jpg'],
 [466,40.738,-73.613,'start z Roosevelt Field, nie z Mitchel Field','https://www.thisdayinaviation.com/2-3-1923/','Roosevelt Field (Long Island)'],
 [467,32.6991,-117.2053,'Rockwell Field na North Island zamiast dzisiejszego lotniska San Diego','https://www.thisdayinaviation.com/2-3-1923/'],
 [469,47.6795,-122.2544,'lotnisko Sand Point zamiast centrum Seattle','https://pauldorpat.com/2024/09/19/seattle-now-then-sand-point-airfield-fall-1924/'],
 [475,42.2191,-71.8111,'pole golfowe Pakachoag, dawna farma Effie Ward','https://www.auburnma.gov/566/History'],
 [494,21.483,-158.045,'lądowanie na Wheeler Field zamiast w Honolulu','https://aviation.hawaii.gov/aviation-pioneers/sir-charles-kingsford-smith/','Wheeler Field (Oʻahu)'],
 [496,-27.425,153.084,'lotnisko Eagle Farm zamiast centrum Brisbane','https://www.wikidata.org/wiki/Q5325081'],
 [504,36.0344,140.1931,'lądowanie w bazie Kasumigaura ok. 60 km od centrum Tokio','https://www.oldtokyo.com/graf-zeppelin-visits-tokyo-1929/','Kasumigaura (koło Tokio)'],
 [505,33.942,-118.409,'Mines Field (dziś lotnisko LAX) zamiast centrum miasta','https://www.airships.net/blog/lz-127-graf-zeppelin-los-angeles/'],
 [522,52.196,-1.0501,'pole przy drodze do Litchborough, gdzie stał odbiornik','https://wikishire.co.uk/wiki/Weedon_Bec'],
];
const lista=JSON.parse(fs.readFileSync(path.join(WYNIKI,'robocze','nauka-lista.json'),'utf8')),r=Math.PI/180;
const km=(a,b,d,e)=>12742*Math.asin(Math.sqrt(Math.sin((d-a)*r/2)**2+Math.cos(a*r)*Math.cos(d*r)*Math.sin((e-b)*r/2)**2));
if(new Set(poprawki.map(p=>p[0])).size!==poprawki.length)throw Error('powtórzony numer');
const plikDane=z=>path.join(DANE,'..','..',z.plik),tresc={},raport=[];
for(const [n,lat,lng,opis,link,miejsce] of poprawki){const z=lista[n-1],f=plikDane(z);tresc[f]??=fs.readFileSync(f,'utf8');
 const i=tresc[f].indexOf(`"id": "${z.id}"`);if(i<0||tresc[f].indexOf(`"id": "${z.id}"`,i+1)>=0)throw Error('id '+z.id);
 const k=tresc[f].indexOf('\n  }',i);let b=tresc[f].slice(i,k);
 const m=b.match(/"lat": (-?[\d.]+),(\s+)"lng": (-?[\d.]+)/);if(!m)throw Error('brak współrzędnych '+z.id);
 b=b.replace(m[0],`"lat": ${lat},${m[2]}"lng": ${lng}`);let nowa=z.nazwa;
 if(miejsce){nowa=z.nazwa.replace(/ – [^–]+$/,' – '+miejsce);const j=JSON.stringify(z.nazwa);if(!b.includes(j)&&!b.includes(JSON.stringify(nowa)))throw Error('nazwa '+n);b=b.replace(j,()=>JSON.stringify(nowa));}
 tresc[f]=tresc[f].slice(0,i)+b+tresc[f].slice(k);
 raport.push({n,rok:z.rok,id:z.id,nazwa:nowa,staraNazwa:miejsce?z.nazwa:undefined,bylo:[z.lat,z.lng],jest:[lat,lng],km:+km(z.lat,z.lng,lat,lng).toFixed(1),opis,link,panstwa:z.panstwa});}
// 314: brakujące państwo; 464: data z próby 200 (wpis 38)
const podmien=(n,a,b)=>{const z=lista[n-1],f=plikDane(z);tresc[f]??=fs.readFileSync(f,'utf8');const i=tresc[f].indexOf(`"id": "${z.id}"`),k=tresc[f].indexOf('\n  }',i);let t=tresc[f].slice(i,k);if(t.includes(b))return;if(t.split(a).length!==2)throw Error('podmiana '+n);tresc[f]=tresc[f].slice(0,i)+t.replace(a,()=>b)+tresc[f].slice(k);};
podmien(314,'"Korea",\n','"Korea",\n    "Korea Północna",\n');
podmien(464,'25 grudnia rozpoczęła nadawanie stacja w Newcastle','24 grudnia rozpoczęła nadawanie stacja w Newcastle');
raport.sort((a,b)=>b.km-a.km);for(const x of raport)console.log(`${x.n} ${x.rok} ${x.nazwa.slice(0,60)} | ${x.bylo} → ${x.jest} | ${x.km} km | ${x.panstwa}`);
console.log('poprawek',raport.length,'plików',Object.keys(tresc).length);
for(const f in tresc)JSON.parse(tresc[f]);
if(process.argv.includes('--zapisz')){const kop=path.join(DANE,'_kopie','2026-12-24-przed-polozenie-nauka');fs.mkdirSync(kop,{recursive:true});
 for(const f in tresc){const c=path.join(kop,path.basename(f));if(!fs.existsSync(c))fs.copyFileSync(f,c);fs.writeFileSync(f,tresc[f]);}
 fs.writeFileSync(path.join(WYNIKI,'robocze','nauka-poprawki.json'),JSON.stringify(raport,null,1));console.log('zapisano, kopia:',kop);}
