import * as W from "@solana/web3.js";
const K="https://api.kamino.finance",RPC="https://solana-rpc.publicnode.com",MAIN="7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF";
const rpc=async(m,p)=>(await (await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})})).json()).result;
const j=async(u,o)=>{const r=await fetch(u,o);const t=await r.text();let b;try{b=JSON.parse(t)}catch{b=t.slice(0,300)}return{s:r.status,b}};
const R=(await j(K+"/kamino-market/"+MAIN+"/reserves/metrics")).b;
console.log("RESERVES",R.length,R.slice(0,40).map(r=>r.liquidityToken+":"+r.reserve.slice(0,6)+":"+Math.round(+r.totalSupplyUsd)).join(" "));
const sigs=await rpc("getSignaturesForAddress",["37Jk2zkz23vkAYBT66HM2gaqJuNg2nYLsCreQAVt5MWK",{limit:200}]);let shown=0;
const seen=new Set();let found=null;
for(const s of sigs.slice(0,120)){if(found)break;await new Promise(r=>setTimeout(r,300));try{const t=await rpc("getTransaction",[s.signature,{encoding:"json",maxSupportedTransactionVersion:0}]);if(!t){console.log("NOTX");await new Promise(r=>setTimeout(r,400));continue}const w=t.transaction.message.accountKeys[0];if(seen.has(w)||seen.size>40)continue;seen.add(w);
 const o=(await j(K+"/kamino-market/"+MAIN+"/users/"+w+"/obligations")).b;if(seen.size<4)console.log("O",w,JSON.stringify(o).slice(0,200));if(shown<2&&Array.isArray(o)&&o.length){shown++;console.log("OBLRAW",w,JSON.stringify(o[0]).slice(0,1500))}if(Array.isArray(o)&&o.length){const ob=o.find(x=>x.refreshedStats&&+x.refreshedStats.userTotalBorrow>1&&+x.refreshedStats.userTotalDeposit>1);if(ob){found={w,ob};}}}catch(e){if(seen.size<3)console.log("ERR",e.message)}}
console.log("SIGS",sigs&&sigs.length,"seen",seen.size);
if(!found){console.log("no borrower found");process.exit(0)}
const {w,ob}=found;console.log("WALLET",w);console.log("OBL",JSON.stringify(ob).slice(0,3500));
const s=ob.state||{};const dep=(s.deposits||[]).find(d=>d.depositReserve&&d.depositReserve!=="11111111111111111111111111111111"),bor=(s.borrows||[]).find(b=>b.borrowReserve&&b.borrowReserve!=="11111111111111111111111111111111");
const dec=(b64)=>{try{const tx=W.VersionedTransaction.deserialize(Buffer.from(b64,"base64"));const m=tx.message,keys=m.staticAccountKeys.map(k=>k.toBase58());return "ixs "+m.compiledInstructions.length+" size "+Buffer.from(b64,"base64").length+" progs "+m.compiledInstructions.map(i=>keys[i.programIdIndex]?.slice(0,6)+":"+Buffer.from(i.data).subarray(0,8).toString("hex")).join(" ")}catch(e){return "decerr "+e.message}};
const tests=[["repay",{wallet:w,market:MAIN,reserve:bor&&bor.borrowReserve,amount:"0.01"}],["repay",{wallet:w,market:MAIN,reserve:bor&&bor.borrowReserve,amount:"max"}],["repay",{wallet:w,market:MAIN,reserve:bor&&bor.borrowReserve,amount:"1000000000"}],
 ["withdraw",{wallet:w,market:MAIN,reserve:dep&&dep.depositReserve,amount:"0.0001"}],["withdraw",{wallet:w,market:MAIN,reserve:dep&&dep.depositReserve,amount:"max"}],["borrow",{wallet:w,market:MAIN,reserve:bor&&bor.borrowReserve,amount:"0.01"}],["deposit",{wallet:w,market:MAIN,reserve:dep&&dep.depositReserve,amount:"0.0001"}]];
for(const [ep,b] of tests){const r=await j(K+"/ktx/klend/"+ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});const t=r.b&&r.b.transaction;console.log("KTX",ep,b.amount,r.s,t?dec(t):JSON.stringify(r.b).slice(0,300))}
