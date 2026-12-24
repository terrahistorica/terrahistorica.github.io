// Znacznik → współrzędne i najbliższa miejscowość z GeoNames; node nauka-tabela.js <cities5000.txt> od do
const {fs,path,WYNIKI}=require('./wspolne.js');const [plik,od,doo]=process.argv.slice(2);
const c=fs.readFileSync(plik,'utf8').split('\n').filter(Boolean).map(l=>{const p=l.split('\t');return [p[1],+p[4],+p[5],p[8],+p[14]];});
const r=Math.PI/180,km=(a,b,d,e)=>{const x=Math.sin((d-a)*r/2)**2+Math.cos(a*r)*Math.cos(d*r)*Math.sin((e-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x));};
for(const z of JSON.parse(fs.readFileSync(path.join(WYNIKI,'robocze','nauka-lista.json'),'utf8'))){if(z.n<+od||z.n>+doo)continue;
 let b=[1e9],B=[1e9];for(const m of c){if(Math.abs(m[1]-z.lat)>3)continue;const d=km(z.lat,z.lng,m[1],m[2]);if(d<b[0])b=[d,m];if(m[4]>150000&&d<B[0])B=[d,m];}
 console.log([z.n,z.rok,z.nazwa.slice(0,95),z.mr.slice(0,60),z.lat+','+z.lng,b[1]?`${b[1][0]} ${b[1][3]} ${b[0].toFixed(0)}`:'-',B[1]&&B[1]!==b[1]&&B[0]<40?`${B[1][0]} ${B[0].toFixed(0)}`:''].join('|'));}
