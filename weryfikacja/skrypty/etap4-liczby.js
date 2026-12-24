// Etap 4: przedziały 95% (Cloppera-Pearsona), szacunek dla całego zbioru, liczba wpisów z zakresem dat
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..','robocze');
const j=JSON.parse(fs.readFileSync(path.join(R,'proba-200.json'),'utf8'));const a=Array.isArray(j)?j:(j.wpisy||j.proba);
const w={};for(const f of fs.readdirSync(path.join(R,'partie')))for(const x of JSON.parse(fs.readFileSync(path.join(R,'partie',f),'utf8')))w[x.nr]=x;
const POP={'Polityka i dyplomacja':3452,'Działania zbrojne':1381,'Represje i zbrodnie':839,'Ruch oporu, podziemie, PSZ':579,'Nauka i technika':527,'Katastrofy i klęski':416,'Gospodarka i surowce':372,'Wydarzenia na morzu':276,'Kultura i sport':213};
const cdf=(k,n,p)=>{let s=0,t=Math.pow(1-p,n);for(let i=0;i<=k;i++){s+=t;t*=(n-i)/(i+1)*p/(1-p);}return s;};
const bis=f=>{let l=0,h=1;for(let i=0;i<60;i++){const m=(l+h)/2;f(m)?l=m:h=m;}return l;};
const ci=(k,n)=>[k?bis(p=>1-cdf(k-1,n,p)<0.025):0,k<n?bis(p=>cdf(k,n,p)>0.025):1].map(x=>(100*x).toFixed(1)).join('–')+'%';
console.log('poważne 1/200',ci(1,200),'| BŁĄD 7/200',ci(7,200),'| wszystko 20/200',ci(20,200),'| surowiej 27/200',ci(27,200));
for(const k of [0,1,2,4])console.log(k+'/22',ci(k,22));console.log('1/24',ci(1,24));
const waz=f=>{let s=0,v=0;for(const c in POP){const q=a.filter(p=>p.kategoria===c),r=q.filter(p=>f(w[p.nr],p)).length/q.length,W=POP[c]/8055;s+=W*r;v+=W*W*r*(1-r)/(q.length-1);}return `${(100*s).toFixed(1)}% ±${(196*Math.sqrt(v)).toFixed(1)}`;};
console.log('ważone: poważne',waz(x=>x.waga==='POWAŻNY'),'BŁĄD',waz(x=>x.werdykt==='BŁĄD'),'BŁĄD+SPORNE',waz(x=>x.werdykt!=='OK'),'surowiej',waz((x,p)=>x.werdykt!=='OK'||[16,23,87,109,114,149,192].includes(p.nr)));
const re=/niepotwierdz|nie (udało|potwierdz|sprawdz|znala|podaj|stwierdz|wymien|opisuj|pada|ma na otw)|nie ma[: ]|wynik(ach|i) wyszukiwania|podaje tylko blog/i;
const nk=a.filter(p=>w[p.nr].werdykt==='OK'&&re.test(w[p.nr].uwagi));console.log('OK z niepotwierdzonym szczegółem:',nk.length,nk.map(p=>p.nr).join(','));
const zak=/\d\s*(?:[^\d–-]{0,25})\s*[–-]\s*\d|[–-]/;
const m={};for(const p of a){const z=/–/.test(p.data);const o=m[z?'zakres dat':'jeden dzień']??={n:0,'data sporna/zła':0};o.n++;if([8,9,13,18,20,26,28,38,81,174].includes(p.nr))o['data sporna/zła']++;}console.table(m);
console.log('nr z datą:',a.filter(p=>[8,9,13,18,20,26,28,38,81,174].includes(p.nr)).map(p=>p.nr+': '+p.data).join(' | '));
const dir=path.join(__dirname,'..','..','mapa-historyczna','dane','obiekty');console.log(fs.readFileSync(path.join(__dirname,'wspolne.js'),'utf8').slice(0,2500));
// Ile wydarzeń w całym zbiorze ma zakres dat (tam w próbie było najwięcej sporów)
const {wczytaj}=require('./wspolne.js');const zn=wczytaj().filter(z=>z._plikRok<=2019);
const wyd=new Map;for(const z of zn)wyd.has(z.opis)||wyd.set(z.opis,z);const t={};
for(const z of wyd.values()){const o=t[z._kategoria]??={wydarzeń:0,'zakres dat':0};o.wydarzeń++;if(/–/.test(z.data))o['zakres dat']++;}
console.table(t);console.log('znaczników',zn.length,'wydarzeń',wyd.size,'z zakresem',[...wyd.values()].filter(z=>/–/.test(z.data)).length);
