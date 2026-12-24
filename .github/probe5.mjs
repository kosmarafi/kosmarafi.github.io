import * as W from "@solana/web3.js";
const K="https://api.kamino.finance",RPC="https://solana-rpc.publicnode.com";
const j=async(u,o)=>{const r=await fetch(u,o);const t=await r.text();let b;try{b=JSON.parse(t)}catch{b=t.slice(0,200)}return{s:r.status,b}};
const rpc=async(m,p)=>(await (await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})})).json()).result;
const M=(await j(K+"/kvaults/vaults/metrics")).b;const r0=M.result||M;console.log("BULK",Array.isArray(r0)?r0.length:typeof r0,Object.keys(r0[0]).join(","));
const V=(await j(K+"/kvaults/vaults")).b;const v=V.find(x=>x.state.name&&/USDC/i.test(x.state.name)&&+x.state.sharesIssued>1e12)||V[1];console.log("VAULT",v.address,v.state.name,v.state.sharesMint);
const la=await rpc("getTokenLargestAccounts",[v.state.sharesMint]);let owner=null;
for(const a of (la&&la.value||[]).slice(0,8)){const ai=await rpc("getAccountInfo",[a.address,{encoding:"jsonParsed"}]);const o=ai.value.data.parsed.info.owner;const oi=await rpc("getAccountInfo",[o,{encoding:"base64"}]);if(oi&&oi.value&&oi.value.owner==="11111111111111111111111111111111"){owner=o;console.log("HOLDER",o,a.uiAmountString);break}}
const pos=(await j(K+"/kvaults/users/"+owner+"/positions")).b;console.log("POS",JSON.stringify(pos).slice(0,500));
const sim=async(ep,amt)=>{const r=await j(K+"/ktx/kvault/"+ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet:owner,kvault:v.address,amount:amt})});if(!r.b.transaction){console.log("KTX",ep,amt,r.s,JSON.stringify(r.b).slice(0,200));return}
 const tx=W.VersionedTransaction.deserialize(Buffer.from(r.b.transaction,"base64"));const s=await rpc("simulateTransaction",[Buffer.from(tx.serialize()).toString("base64"),{encoding:"base64",sigVerify:false,replaceRecentBlockhash:true}]);console.log("SIM",ep,amt,JSON.stringify(s&&s.value&&s.value.err),(s&&s.value&&s.value.logs||[]).filter(l=>/rror|withdraw|shares|Withdraw/i.test(l)).slice(-4).join(" / ").slice(0,400))};
await sim("withdraw","1");await sim("withdraw","999999999");
