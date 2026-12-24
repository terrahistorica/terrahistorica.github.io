// Współrzędne z Wikidaty: node wikidata-punkt.js "nazwa" ... (szuka obiektu i wypisuje P625; tylko podpowiedź, nie dowód)
const f=async u=>{for(let i=0;i<3;i++){const r=await fetch(u,{headers:{'User-Agent':'Mozilla/5.0'},signal:AbortSignal.timeout(9000)});if(r.status===429){await new Promise(r=>setTimeout(r,1500*(i+1)));continue;}return r.json();}return {};};
(async()=>{for(const q of process.argv.slice(2)){try{const s=await f('https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=4&search='+encodeURIComponent(q));
 const ids=(s.search||[]).map(x=>x.id);if(!ids.length){console.log(q,'| BRAK');continue;}
 const e=await f('https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels|descriptions&languages=en&ids='+ids.join('|'));
 console.log(q,'|',ids.map(i=>{const o=e.entities[i],c=o.claims.P625?.[0]?.mainsnak?.datavalue?.value;return c?`${i} ${o.labels.en?.value} (${(o.descriptions.en?.value||'').slice(0,45)}) ${c.latitude.toFixed(4)},${c.longitude.toFixed(4)}`:null;}).filter(Boolean).join(' || ')||'bez współrzędnych');}catch(e){console.log(q,'|',e.message);}}})();
