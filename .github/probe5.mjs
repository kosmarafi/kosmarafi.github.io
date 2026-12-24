const j=async(u)=>{const r=await fetch(u);return r.json()};
const v=await j("https://api.fluid.instadapp.io/v2/42161/vaults");const x=v.find(a=>a.id==="54");
console.log("SDD",JSON.stringify(x.supplyDexData).slice(0,1200));console.log("META",JSON.stringify(x.metadata).slice(0,300));console.log("TS",x.totalSupply,x.totalSupplyLiquidity);
const d=await j("https://api.fluid.instadapp.io/v2/42161/dexes");const y=d.find(a=>a.token0.symbol==="USDe"&&a.token1.symbol==="USDT")||d[0];console.log("DEX",y.address,y.token0.symbol,y.token1.symbol,JSON.stringify(y.collateral),JSON.stringify(y.apy).slice(0,600),JSON.stringify(y.metadata).slice(0,200));
for(const c of [56,137,9745]){try{const L=await j("https://api.fluid.instadapp.io/v2/"+c+"/vaults");console.log("CH",c,L.filter(a=>a.type==="2"||a.type==="4").map(a=>a.supplyToken.token0.symbol+"/"+a.supplyToken.token1.symbol).join(","))}catch(e){console.log("CH",c,"err")}}
