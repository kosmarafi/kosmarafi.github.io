const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const p of ["/v2/solana/positions/closed/"+W,"/v2/solana/positions/"+W+"/closed","/v2/solana/wallet/"+W+"/positions/closed","/v2/solana/positions/closed?wallet=true&owner="+W,"/v2/solana/positions/closed?wallet="+W+"&x=1"]){
 const r=await fetch("https://api.orca.so"+p,{headers:H});console.log("TRY",p.replace(W,"W"),r.status,(await r.text()).slice(0,600))}
const r=await fetch("https://www.orca.so/portfolio",{headers:H});const t=await r.text();console.log("HTML",r.status,t.length,t.slice(0,300).replace(/\s+/g," "));
const S=[...t.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)].map(m=>m[1]);console.log("SCRIPTS",S.length,S.slice(0,10).join(" "));
const hits=new Set();
for(const s of S){const u=s.startsWith("http")?s:new URL(s,"https://www.orca.so/").href;try{const x=await (await fetch(u,{headers:H})).text();for(const m of x.matchAll(/positions\/closed[^"'`]{0,120}/g))hits.add(m[0]);for(const m of x.matchAll(/[^"'`]{0,120}positions\/closed/g))hits.add(m[0])}catch(e){}}
[...hits].slice(0,20).forEach(h=>console.log("HIT",h));
