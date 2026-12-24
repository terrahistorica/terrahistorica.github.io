// Poprawki błędów spoza „Nauki i techniki” (lista z podsumowanie.md). Bez --zapisz tylko pokazuje. Można uruchamiać wielokrotnie.
const {fs,path,DANE}=require('./wspolne.js');
const P=[
[1984,'katastrofa-przemyslowa-w-san-juan-ixhuatepec-1984',19.5211,-99.1061,['"Meksyk",\n    "Portoryko"','"Meksyk"']],
[2007,'walki-o-oboz-uchodzcow-nahr-al-bared-2007',34.5131,35.9611,['"Liban",\n    "Grecja"','"Liban"']],
[2010,'przemoc-miedzyetniczna-w-poludniowym-kirgistanie-2010',40.5283,72.7985,['"Uzbekistan",\n    "Afganistan"','"Kirgistan",\n    "Uzbekistan"']],
[1983,'zwyciestwo-konserwatystow-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1983',51.4994,-0.1245],
[1997,'zwyciestwo-partii-pracy-w-wyborach-parlamentarnych-w-wielkiej-brytanii-1997',51.4994,-0.1245],
[2007,'rekord-predkosci-francuskiego-pociagu-tgv-v150-2007',49.01,4.97],
[1944,'junyo-maru-1944',-2.867,101.2],
[1917,'bitwa-pod-mahiwa-1917',-10.35,39.267],
[1947,'epidemia-cholery-w-egipcie-1947',30.616,31.735],
[1945,'bitwa-pod-kangaw-1945',20.1202,93.4429]];
const USUN=[[1976,'deklaracja-niepodleglosci-bantustanu-transkei-1976','transkei-1976']];
const R=Math.PI/180,km=(a,b,c,d)=>12742*Math.asin(Math.sqrt(Math.sin((c-a)*R/2)**2+Math.cos(a*R)*Math.cos(c*R)*Math.sin((d-b)*R/2)**2));
const t={},plik=r=>path.join(DANE,'obiekty',r+'.json'),czytaj=r=>t[r]??=fs.readFileSync(plik(r),'utf8');
const blok=(r,id)=>{const s=czytaj(r),q=`"id": "${id}"`,i=s.indexOf(q);if(i<0||s.indexOf(q,i+1)>=0)return null;return [s.lastIndexOf('\n  {',i),s.indexOf('\n  }',i)+4];};
for(const [r,id,la,ln,pan] of P){const [a,k]=blok(r,id);let b=t[r].slice(a,k);const m=b.match(/"lat": (-?[\d.]+),(\s+)"lng": (-?[\d.]+)/);
 b=b.replace(m[0],`"lat": ${la},${m[2]}"lng": ${ln}`);if(pan&&b.includes(pan[0]))b=b.replace(pan[0],pan[1]);else if(pan&&!b.includes(pan[1]))throw Error('panstwa '+id);
 console.log(r,id,m[1],m[3],'→',la,ln,km(+m[1],+m[3],la,ln).toFixed(1)+' km');t[r]=t[r].slice(0,a)+b+t[r].slice(k);}
for(const [r,id,zostaje] of USUN){if(!blok(r,zostaje))throw Error('brak '+zostaje);const x=blok(r,id);if(!x){console.log('już usunięty',id);continue;}
 const s=t[r];t[r]=s[x[1]]===','?s.slice(0,x[0])+s.slice(x[1]+1):s.slice(0,x[0]).replace(/,$/,'')+s.slice(x[1]);console.log('usunięty',id);}
for(const r in t)JSON.parse(t[r]);
if(process.argv.includes('--zapisz')){const kop=path.join(DANE,'_kopie','2026-12-24-przed-reszta-poprawek');fs.mkdirSync(kop,{recursive:true});
 for(const r in t){const c=path.join(kop,r+'.json');if(!fs.existsSync(c))fs.copyFileSync(plik(r),c);fs.writeFileSync(plik(r),t[r]);}console.log('zapisano, kopia:',kop);}
