// Wpisy sporne z próby 200 (decyzja użytkownika 25.12.2026: wersja większości źródeł albo dopisek o różnicach).
// Bez --zapisz tylko pokazuje. Można uruchamiać wielokrotnie. [rok, id-y, [było, jest]...]
const {fs,path,DANE}=require('./wspolne.js');
const H='wielki-strajk-pracownikow-plantacji-bananow-w-hondurasie-';
const P=[
[1914,['wyslanie-pierwszego-kontyngentu-kanadyjskich-sil-ekspedycyjnych-1914'],['"data": "3–15 października 1914 r."','"data": "3–14 października 1914 r."'],['Konwój dotarł do Plymouth w połowie października; rządowa chronologia nowozelandzka wskazuje 15 października.','Pierwsze statki dotarły do Plymouth 14 października; rządowa chronologia nowozelandzka wskazuje 15 października.']],
[1914,['ruch-przerzut-pierwszego-kanadyjskiego-kontyngentu-do-wielkiej-brytanii-1914'],['"data": "3–15 października 1914 r."','"data": "3–14 października 1914 r."']],
[1914,['wplyniecie-niemieckich-okretow-goeben-i-breslau-do-dardaneli-1914'],['3 sierpnia niemieckie dowództwo skierowało','W nocy z 3 na 4 sierpnia niemieckie dowództwo skierowało']],
[1914,['ruch-rejs-niemieckiej-dywizji-srodziemnomorskiej-z-mesyny-do-dardaneli-1914'],['3 sierpnia 1914 r. niemiecki sztab','W nocy z 3 na 4 sierpnia 1914 r. niemiecki sztab']],
[1955,['zabojstwo-prezydenta-panamy-jose-antonio-remona-1955'],['zawiesiło go 15 stycznia i nakazało','zawiesiło go 14 lub 15 stycznia (źródła podają różne daty) i nakazało']],
[1949,['przejecie-pekinu-przez-komunistow-1949'],['"data": "21–22 stycznia 1949 r. – 31 stycznia 1949 r."','"data": "19 stycznia 1949 r. – 31 stycznia 1949 r."'],['Źródła wskazują 21 lub 22 stycznia jako datę podpisania porozumienia; 22 stycznia','Źródła chińskie podają 19 stycznia jako datę podpisania porozumienia, a inne 21 lub 22 stycznia; 22 stycznia']],
[1954,['el-progreso','tela','puerto-cortes','tegucigalpa'].map(m=>H+m+'-1954'),['zawodowe, paraliżując istotną część gospodarki północnego wybrzeża Hondurasu.','zawodowe, paraliżując istotną część gospodarki północnego wybrzeża Hondurasu. Początek strajku źródła podają różnie, od 30 kwietnia do 5 maja, a jego koniec na 8 lub 9 lipca.']],
[1974,['strajk-kolejarzy-1974','strajk-kolejarzy-2-1974'],['"data": "8–27 maja 1974 r."','"data": "8–28 maja 1974 r."'],['bez uzyskania postulowanych ustępstw.','bez uzyskania postulowanych ustępstw. Większość źródeł podaje 28 maja jako dzień jego zakończenia.']],
[1978,['wietnam-kampucza-1978','wietnam-kampucza-2-1978'],['"data": "23–25 grudnia 1978 r.','"data": "22–25 grudnia 1978 r.'],['datowany jest na 25 grudnia; w ustaleniach kambodżańskiego trybunału dotyczących zbrodni Czerwonych Khmerów wskazano również 23 grudnia jako datę rozpoczęcia inwazji.','datowany jest na 25 grudnia, ale spotyka się też 22 i 23 grudnia.']],
[1945,['rajd-3-floty-usa-na-morze-poludniowochinskie-operacja-gratitude-1945'],['Zespół opuścił Morze Południowochińskie 21 stycznia.','Zespół opuścił Morze Południowochińskie w nocy z 20 na 21 stycznia.']],
[1935,['zwyciestwo-liberalow-w-wyborach-federalnych-w-kanadzie-1935'],['zdobyła 173 z 245 mandatów.','zdobyła 171–173 z 245 mandatów, zależnie od sposobu liczenia.'],['Cztery miejsca przypadły liberalnym progresistom. Pozostałe pięć mandatów uzyskali','Liberalnym progresistom źródła przypisują dwa lub cztery miejsca. Pozostałe mandaty uzyskali']],
[1943,['konwoje-hx-229-i-sc-122-1943'],['HX 229 stracił 12 statków, a SC 122 dziewięć według historii US Navy.','HX 229 stracił 13 statków (część źródeł podaje 12), a SC 122 dziewięć.']],
[1905,['powstanie-lodzkie-1905'],['"data": "21 czerwca 1905 r. – 25 czerwca 1905 r."','"data": "22 czerwca 1905 r. – 24 czerwca 1905 r."'],['a władze odzyskały kontrolę nad miastem.','a władze odzyskały kontrolę nad miastem. 21 czerwca wojsko rozbiło manifestację, a 25 czerwca ogłoszono stan wojenny, dlatego część źródeł podaje szersze ramy: 21–25 czerwca.']]];
const t={},plik=r=>path.join(DANE,'obiekty',r+'.json');let zm=0,jest=0;
for(const [r,ids,...z] of P)for(const id of ids){const s=t[r]??=fs.readFileSync(plik(r),'utf8'),q=`"id": "${id}"`,i=s.indexOf(q);if(i<0||s.indexOf(q,i+1)>=0)throw Error('id '+id);
 const k=s.indexOf('\n  }',i);let b=s.slice(i,k);for(const [x,y] of z){if(b.includes(y)){jest++;continue;}if(b.split(x).length!==2)throw Error(id+' | '+x);b=b.replace(x,()=>y);zm++;}
 t[r]=s.slice(0,i)+b+s.slice(k);}
for(const r in t)JSON.parse(t[r]);console.log('zmian',zm,'już było',jest,'lata',Object.keys(t).join(' '));
if(process.argv.includes('--zapisz')&&zm){const kop=path.join(DANE,'_kopie','2026-12-25-przed-sporne');fs.mkdirSync(kop,{recursive:true});
 for(const r in t){const c=path.join(kop,r+'.json');if(!fs.existsSync(c))fs.copyFileSync(plik(r),c);fs.writeFileSync(plik(r),t[r]);}console.log('zapisano, kopia:',kop);}
