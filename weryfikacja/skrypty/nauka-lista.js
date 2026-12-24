// Lista znaczników „Nauka i technika” (tylko odczyt)
const {fs,path,WYNIKI,wczytaj}=require('./wspolne.js');
const z=wczytaj().filter(z=>z._kategoria==='Nauka i technika');
fs.writeFileSync(path.join(WYNIKI,'robocze','nauka-lista.json'),JSON.stringify(z.map((o,i)=>({n:i+1,id:o.id,rok:o._plikRok,plik:o._plik,nazwa:o.nazwa,data:o.data,mr:o.miejsceRegion||'',lat:o.lat,lng:o.lng,panstwa:o.panstwa,opis:o.opis})),null,1));
console.log(z.length,'wydarzeń',new Set(z.map(o=>o.opis)).size,'miejsc',new Set(z.map(o=>o.lat+','+o.lng)).size,'>2019:',z.filter(o=>o._plikRok>2019).length);
const {_plikRok,_plik,_kategoria,...x}=z[5];console.log(JSON.stringify(x,null,1));
