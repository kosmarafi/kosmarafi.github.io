const g=async u=>{try{const r=await fetch(u);const t=await r.text();console.log("K",r.status,u.replace("https://api.kamino.finance",""),t.slice(0,700).replace(/\n/g," "));try{return JSON.parse(t)}catch(e){return null}}catch(e){console.log("KERR",u,String(e))}};
const V=await g("https://api.kamino.finance/kvaults/vaults?limit=3");
const v=(V||[])[0]&&V[0].address||"5YxwKgsvyTdT8q2CBgwA4L9BKbnKNrB66K9wUzij5wH";
await g("https://api.kamino.finance/kvaults/"+v+"/metrics");
const H=await g("https://api.kamino.finance/kvaults/"+v+"/holders");
const h=Array.isArray(H)&&H[0]&&(H[0].holderPubkey||H[0].holder||H[0].owner||H[0].address);
if(h){await g("https://api.kamino.finance/kvaults/users/"+h+"/positions");}
const M=await g("https://api.kamino.finance/v2/kamino-market");
console.log("MARKETS",(M||[]).length,(M||[]).filter(m=>m.isPrimary||m.isCurated).map(m=>m.name+"="+m.lendingMarket).join(" | ").slice(0,900));
await g("https://api.kamino.finance/kamino-market/7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF/obligations?limit=1");
for (const q of ["chainIds:[1,8453,42161,10,56,137,43114,100,146,59144,534352,324,1868,9745,57073,5000,1101]"]) {
 const r=await fetch("https://api.v3.aave.com/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"{markets(request:{"+q+"}){name address chain{chainId}}}"})});const j=await r.json();console.log("AAVE",r.status,JSON.stringify(j).slice(0,1500));}
{const r=await fetch("https://api.v3.aave.com/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:"{chains{chainId name}}"})});console.log("CHAINS",(await r.text()).slice(0,1200));}
