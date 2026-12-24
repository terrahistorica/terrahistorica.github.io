// Etap 4: liczy wyniki próby według kategorii (tylko wypisuje, niczego nie zmienia)
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..','robocze');
const j=JSON.parse(fs.readFileSync(path.join(R,'proba-200.json'),'utf8'));const a=Array.isArray(j)?j:(j.wpisy||j.proba);
const w={};for(const f of fs.readdirSync(path.join(R,'partie')))for(const x of JSON.parse(fs.readFileSync(path.join(R,'partie',f),'utf8')))w[x.nr]=x;
console.log('pola:',Object.keys(a[0]).join(','));if(!Array.isArray(j))console.log('klucze:',Object.keys(j).join(','));
const grupuj=(nazwa,f)=>{const m={};for(const p of a){const k=f(p);const o=m[k]??={n:0,OK:0,pow:0,dr:0,sp:0};o.n++;const x=w[p.nr];
 if(x.werdykt==='OK')o.OK++;else if(x.werdykt==='SPORNE')o.sp++;else if(x.waga==='POWAŻNY')o.pow++;else o.dr++;}
 console.log('\n'+nazwa);console.table(m);};
grupuj('kategoria',p=>p.kategoria);
grupuj('okres',p=>p.rok<1919?'1900-1918':p.rok<1939?'1919-1938':p.rok<1946?'1939-1945':p.rok<1990?'1946-1989':'1990-2019');
for(const p of a){const x=w[p.nr];if(x.werdykt!=='OK')console.log(`\n${p.nr} [${p.kategoria}] ${p.rok} ${p.nazwa} | ${x.werdykt} ${x.waga} | ${x.zle} | ${x.poprawna}`);}
console.log('\nOK z uwagami:',a.filter(p=>w[p.nr].werdykt==='OK'&&w[p.nr].uwagi).length);
