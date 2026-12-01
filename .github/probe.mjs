const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"};
const t=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
let S=[...new Set([...t.matchAll(/(\/_next\/static\/[^"'\\]+?\.js)/g)].map(m=>m[1]))];const seen=new Set(),C={};let i=0;
while(i<S.length&&i<400){const s=S[i++];if(seen.has(s))continue;seen.add(s);try{const x=await (await fetch("https://www.orca.so"+s,{headers:H})).text();C[s]=x;
 for(const m of x.matchAll(/static\/chunks\/[^"'\\]+?\.js/g)){const u="/_next/"+m[0];if(!seen.has(u))S.push(u)}}catch(e){}}

const hosts=new Set();for(const [k,x] of Object.entries(C))for(const mm of x.matchAll(/https:\/\/[a-z0-9.\-]*orca[a-z0-9.\-]*(?:\/[a-z0-9\-\/]*)?/gi))hosts.add(mm[0]);console.log("HOSTS",[...hosts].join(" "));
const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",HH={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const h of hosts){const u=h.replace(/\/$/,"")+"/api/pnl/history?wallet="+W+"&action_type=close_position&limit=5";try{const r=await fetch(u,{headers:HH});const t=await r.text();console.log("PNL",u.replace(W,"W"),r.status,t.slice(0,1500))}catch(e){console.log("PNL",u,"ERR",e.message)}}
