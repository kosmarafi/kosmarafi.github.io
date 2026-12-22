#!/bin/bash
cat > /tmp/q.mjs <<'J'
const G=async q=>{const r=await fetch("https://blue-api.morpho.org/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:q})});return r.json()};
const V=new Set();for(const k of ["vaults","vaultV2s"]){const j=await G(`{${k}(first:1000,where:{chainId_in:[1,8453,42161,10,137]}){items{address symbol chain{id}}}}`);if(j.errors){console.log(k,JSON.stringify(j.errors).slice(0,200));continue}j.data[k].items.forEach(v=>V.add(v.chain.id+":"+v.address.toLowerCase()));console.log(k,j.data[k].items.length)}
const j=await G(`{markets(first:1000,where:{chainId_in:[1,8453,42161,10,137],listed:true}){items{marketId lltv loanAsset{symbol} collateralAsset{address symbol} state{borrowApy liquidityAssetsUsd supplyAssetsUsd} morphoBlue{chain{id}}}}}`);
if(j.errors){console.log(JSON.stringify(j.errors).slice(0,300));process.exit()}
let n=0;for(const m of j.data.markets.items){const c=m.collateralAsset;if(!c)continue;if(!V.has(m.morphoBlue.chain.id+":"+c.address.toLowerCase()))continue;n++;console.log("VAULTCOL",m.morphoBlue.chain.id,c.symbol,"/",m.loanAsset.symbol,"lltv",Number(m.lltv)/1e18,"bor%",(m.state.borrowApy*100).toFixed(2),"liq$",Math.round(m.state.liquidityAssetsUsd),"sup$",Math.round(m.state.supplyAssetsUsd),m.marketId.slice(0,10))}
console.log("total",n);
J
node /tmp/q.mjs
