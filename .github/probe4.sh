#!/bin/bash
cat > /tmp/q.mjs <<'J'
const q=`{markets(first:300,where:{chainId_in:[1,8453],listed:true},orderBy:BorrowAssetsUsd,orderDirection:Desc){items{marketId lltv oracle{address} irmAddress loanAsset{address symbol decimals yield{apr}} collateralAsset{address symbol decimals yield{apr}} state{borrowApy liquidityAssetsUsd borrowAssetsUsd} morphoBlue{chain{id}}}}}`;
const r=await fetch("https://blue-api.morpho.org/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:q})});const j=await r.json();
if(j.errors){console.log(JSON.stringify(j.errors).slice(0,600));process.exit()}
const fam=s=>/ETH/i.test(s)?"ETH":/USD|DAI/i.test(s)?"USD":/BTC/i.test(s)?"BTC":s;
for(const m of j.data.markets.items){const c=m.collateralAsset;if(!c)continue;if(fam(c.symbol)!==fam(m.loanAsset.symbol))continue;if(+m.state.liquidityAssetsUsd<50000)continue;
console.log(m.morphoBlue.chain.id,c.symbol,"/",m.loanAsset.symbol,"lltv",Number(m.lltv)/1e18,"colY",c.yield&&c.yield.apr,"bor",(+m.state.borrowApy).toFixed(4),"liq",Math.round(m.state.liquidityAssetsUsd),m.marketId.slice(0,10))}
J
node /tmp/q.mjs
