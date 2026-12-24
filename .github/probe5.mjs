const j=async(u)=>{const r=await fetch(u);return r.json()};
for(const c of [1,8453,42161]){const v=await j("https://api.fluid.instadapp.io/v2/"+c+"/vaults");
 const L=v.filter(x=>String(x.type)==="2"||String(x.type)==="4").map(x=>{const s=x.supplyToken,sr=x.supplyRate||{},l=sr.liquidity||{},d=sr.dex||{};const tv=(+x.totalSupply||0);return [x.type,x.id,(s.token0||{}).symbol+"/"+(s.token1||{}).symbol,"liq0="+l.token0,"liq1="+l.token1,"trade="+d.trading,"pos="+x.totalPositions,"borrow="+(x.borrowToken.token0||{}).symbol+((x.borrowToken.token1||{}).symbol?"/"+x.borrowToken.token1.symbol:"")]});
 console.log("CHAIN",c,L.length);L.forEach(r=>console.log("V",c,r.join(" ")))}
const d=await j("https://api.fluid.instadapp.io/v2/1/dexes");console.log("DEXKEYS",Object.keys(d[0]).join(","));console.log("DEX0",JSON.stringify(d[0]).slice(900,2500));
