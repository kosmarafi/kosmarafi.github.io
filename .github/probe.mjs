const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"};
const t=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
let S=[...new Set([...t.matchAll(/(\/_next\/static\/[^"'\\]+?\.js)/g)].map(m=>m[1]))];const seen=new Set(),C={};let i=0;
while(i<S.length&&i<400){const s=S[i++];if(seen.has(s))continue;seen.add(s);try{const x=await (await fetch("https://www.orca.so"+s,{headers:H})).text();C[s]=x;
 for(const m of x.matchAll(/static\/chunks\/[^"'\\]+?\.js/g)){const u="/_next/"+m[0];if(!seen.has(u))S.push(u)}}catch(e){}}
const pg=Object.keys(C).find(k=>k.includes("portfolio/page"));const P=C[pg];
const m=/[,;\s]eg=s\((\d+)\)/.exec(P);console.log("EG",m&&m[1]);
const id=m&&m[1];
for(const [k,x] of Object.entries(C)){const re=new RegExp("[{,]"+id+":(?:function|\\()");const r=re.exec(x);if(r){console.log("MOD in",k);console.log("CODE",x.slice(r.index,r.index+2500).replace(/\s+/g," "))}}
// también rutas con "closed" en todos los chunks
for(const [k,x] of Object.entries(C))for(const mm of x.matchAll(/.{0,160}closed.{0,160}/gi)){const v=mm[0];if(/\$\{|\/v2|\/positions|api\./.test(v))console.log("URL",k.slice(-25),v.replace(/\s+/g," "))}
