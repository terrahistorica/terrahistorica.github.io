// Etap 4: wypisuje uwagi przy wpisach OK (do przejrzenia); argumenty: od, do
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'..','robocze');const [od,doo]=process.argv.slice(2).map(Number);
const j=JSON.parse(fs.readFileSync(path.join(R,'proba-200.json'),'utf8'));const a=Array.isArray(j)?j:(j.wpisy||j.proba);const n={};for(const p of a)n[p.nr]=p;
for(const f of fs.readdirSync(path.join(R,'partie')).sort())for(const x of JSON.parse(fs.readFileSync(path.join(R,'partie',f),'utf8')))
 if(x.nr>=od&&x.nr<=doo&&x.werdykt==='OK'&&x.uwagi)console.log(`${x.nr} [${n[x.nr].kategoria.slice(0,9)}] ${n[x.nr].nazwa.slice(0,50)}: ${x.uwagi}`);
