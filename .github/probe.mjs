const A="https://api.v3.aave.com/graphql";
async function q(s,v){const r=await fetch(A,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:s,variables:v})});return r.json()}
let j=await q(`{chains{chainId name}}`);console.log("CHAINS",JSON.stringify(j).slice(0,1500));
const ids=(j.data&&j.data.chains||[]).map(c=>c.chainId);
j=await q(`query($c:[ChainId!]!){markets(request:{chainIds:$c}){name address chain{chainId name} reserves(request:{reserveType:BORROW}){underlyingToken{symbol address decimals} usdExchangeRate isFrozen isPaused borrowInfo{apy{value} availableLiquidity{usd} borrowingState borrowCapReached} supplyInfo{apy{value} maxLTV{value} liquidationThreshold{value} canBeCollateral}}}}`,{c:ids});
console.log("ERR",JSON.stringify(j.errors||"").slice(0,800));
const M=(j.data&&j.data.markets)||[];console.log("NMARKETS",M.length,M.map(m=>m.chain.chainId+":"+m.name+":"+m.reserves.length).join(" | "));
console.log("SAMPLE",JSON.stringify(M[0]&&M[0].reserves.slice(0,2)));
j=await q(`{__type(name:"MarketReserveBorrowInfo"){fields{name}}}`);console.log("BI",JSON.stringify(j).slice(0,600));
j=await q(`{__type(name:"ReserveBorrowInfo"){fields{name}}}`);console.log("BI2",JSON.stringify(j).slice(0,600));
j=await q(`{__type(name:"ReserveSupplyInfo"){fields{name}}}`);console.log("SI",JSON.stringify(j).slice(0,600));
j=await q(`{__type(name:"Reserve"){fields{name}}}`);console.log("RES",JSON.stringify(j).slice(0,1500));
j=await q(`{__type(name:"Market"){fields{name}}}`);console.log("MKT",JSON.stringify(j).slice(0,1200));
j=await q(`{__type(name:"Query"){fields{name}}}`);console.log("Q",JSON.stringify(j).slice(0,1500));
for(const u of ["https://polygon-bor-rpc.publicnode.com","https://avalanche-c-chain-rpc.publicnode.com","https://linea-rpc.publicnode.com","https://sonic-rpc.publicnode.com","https://gnosis-rpc.publicnode.com","https://scroll-rpc.publicnode.com","https://celo-rpc.publicnode.com","https://mantle-rpc.publicnode.com","https://plasma-rpc.publicnode.com","https://ink-rpc.publicnode.com","https://soneium-rpc.publicnode.com","https://metis-rpc.publicnode.com","https://xlayer-rpc.publicnode.com","https://monad-rpc.publicnode.com","https://rpc.monad.xyz","https://rpc.plasma.to","https://rpc-gel.inkonchain.com","https://rpc.soneium.org","https://andromeda.metis.io/?owner=1088","https://rpc.xlayer.tech"]){try{const r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_chainId",params:[]})});console.log("RPC",u,r.status,(await r.text()).slice(0,80))}catch(e){console.log("RPC",u,"ERR",e.message)}}
