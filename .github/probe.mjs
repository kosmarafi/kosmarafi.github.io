const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const q of ["wallet=true","wallet=true&closed=true","wallet=true&isClosed=true","wallet=true&includeClosed=true","wallet=true&status=closed","wallet=true&state=closed"]){
 const p="/v2/solana/positions/"+W+"?"+q;const r=await fetch("https://api.orca.so"+p,{headers:H});const t=await r.text();let n="";try{const j=JSON.parse(t);n=" n="+((j.data&&j.data.positions)||[]).length+" keys="+Object.keys((j.data&&j.data.positions&&j.data.positions[0])||{}).join(",")}catch(e){}
 console.log("TRY",q,r.status,t.length,n,t.slice(0,200))}
const r=await fetch("https://api.orca.so/v2/solana/positions/"+W+"?wallet=true&closed=true",{headers:H});const j=await r.json();console.log("SAMPLE",JSON.stringify((j.data&&j.data.positions||[])[0]||j).slice(0,3000));console.log("META",JSON.stringify(j.meta||{}));
