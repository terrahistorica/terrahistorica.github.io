// node pokaz.js id-lub-fragment... – pokazuje całe wpisy bez zmian
const {fs,path,DANE}=require('./wspolne.js');const D=path.join(DANE,'obiekty');
for(const f of fs.readdirSync(D).filter(f=>/^\d{4}\.json$/.test(f))){const j=JSON.parse(fs.readFileSync(path.join(D,f),'utf8'));for(const o of (Array.isArray(j)?j:j.obiekty))if(process.argv.slice(2).some(a=>o.id.includes(a)))console.log(f,JSON.stringify(o));}
