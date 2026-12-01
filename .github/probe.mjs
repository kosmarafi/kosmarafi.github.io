const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
const html=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
const js=[...new Set([...html.matchAll(/src="([^"]+\.js)"/g)].map(m=>m[1]))];console.log("JS",js.length);
const hits=new Set();
for(const s of js){const u=s.startsWith("http")?s:"https://www.orca.so"+s;try{const t=await (await fetch(u,{headers:H})).text();
 for(const m of t.matchAll(/["'`]([^"'`]{0,80}(?:closed|history|position)[^"'`]{0,80})["'`]/gi)){const x=m[1];if(/\/v\d|api|wallet|portfolio/i.test(x)&&x.length<160)hits.add(x)}
 const im=[...t.matchAll(/["'](\/_next\/static\/chunks\/[^"']+\.js)["']/g)].map(m=>m[1]);im.forEach(x=>js.includes(x)||js.push(x))}catch(e){}}
console.log("JS total",js.length);[...hits].slice(0,80).forEach(h=>console.log("HIT",h));
for(const p of ["/v2/solana/wallet/"+W+"/positions?status=closed","/v2/solana/wallets/"+W+"/positions/closed","/v2/solana/positions/closed?wallet="+W,"/v2/solana/portfolio/"+W+"/closed-positions","/v2/solana/wallet/"+W+"/closed-positions"]){
 const r=await fetch("https://api.orca.so"+p,{headers:H});console.log("TRY",p.replace(W,"W"),r.status,(await r.text()).slice(0,200))}
