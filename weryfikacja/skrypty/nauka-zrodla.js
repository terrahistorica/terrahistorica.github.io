// Wpisuje poprawione współrzędne do zrodla/<rok>/znaczniki.txt (3. pole), żeby ponowny import nie cofnął poprawek. --zapisz = zmienia.
const {fs,path,DANE,WYNIKI}=require('./wspolne.js');const H=path.join(DANE,'..');
const dict=JSON.parse(fs.readFileSync(path.join(H,'zrodla','miejsca.json'),'utf8'));const L=/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/;
let ok=0;const brak=[];for(const x of JSON.parse(fs.readFileSync(path.join(WYNIKI,'robocze','nauka-poprawki.json'),'utf8'))){
 const f=path.join(H,'zrodla',String(x.rok),'znaczniki.txt'),w=path.join(H,'narzedzia','robocze',`wpisy-${x.rok}.json`);
 if(!fs.existsSync(f)||!fs.existsSync(w)){brak.push(x.n);continue;}
 const W=JSON.parse(fs.readFileSync(w,'utf8')),wp=Array.isArray(W)?W:W.wpisy;const nazwa=x.staraNazwa||x.nazwa;let t=fs.readFileSync(f,'utf8');const linie=t.split('\n');
 const c=linie.map((l,i)=>{if(/^\s*#/.test(l))return null;const p=l.split('|');if(p.length<4)return null;const m=/^\s*(\d+)(?:\.(.+?))?\s*$/.exec(p[0]);if(!m)return null;const e=wp.find(e=>e.nr===+m[1]);if(!e||(m[2]?`${e.nazwa} – ${m[2].trim()}`:e.nazwa)!==nazwa)return null;
  const s=p[2].trim(),g=L.exec(s),v=g?[+g[1],+g[2]]:dict[s];return v&&((v[0]===x.bylo[0]&&v[1]===x.bylo[1])||(v[0]===x.jest[0]&&v[1]===x.jest[1]))?i:null;}).filter(i=>i!==null);
 if(c.length!==1){brak.push(x.n);continue;}const p=linie[c[0]].split('|');p[2]=` ${x.jest.join(',')} `;linie[c[0]]=p.join('|');ok++;if(process.argv.includes('--zapisz'))fs.writeFileSync(f,linie.join('\n'));}
console.log('w źródłach:',ok,'bez pliku lub dopasowania:',brak.length,brak.join(','));
