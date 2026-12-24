import * as W from "@solana/web3.js";
const K="https://api.kamino.finance",RPC="https://api.mainnet-beta.solana.com";
const j=async(u,o)=>{const r=await fetch(u,o);const t=await r.text();let b;try{b=JSON.parse(t)}catch{b=t.slice(0,400)}return{s:r.status,h:Object.fromEntries([...r.headers].filter(([k])=>/access-control|content-type/.test(k))),b}};
// 1. spec
try{const d=await (await fetch("https://api-docs.kamino.com/")).text();const m=[...new Set(d.match(/https?:\/\/[^"' ]*\.(?:ya?ml|json)/g)||[])];console.log("SPECLINKS",m.slice(0,10));
 const m2=[...new Set(d.match(/\/ktx\/klend\/[a-z-]+/g)||[])];console.log("KTX",m2);
 for(const p of ["/ktx/klend/deposit","/ktx/klend/borrow","/ktx/klend/withdraw","/ktx/klend/repay"]){const i=d.indexOf(p);if(i>0)console.log("CTX",p,d.slice(i,i+1500).replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,900))}
}catch(e){console.log("spec err",e.message)}
// 2. markets
const mk=await j(K+"/v2/kamino-market");const L=(mk.b||[]).filter(m=>m.isVisibleInUi!==false);console.log("MARKETS",L.length,JSON.stringify(L[0]).slice(0,500));
// 3. referral_fee_bps
for(const m of L.slice(0,12)){try{const r=await (await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"getAccountInfo",params:[m.lendingMarket,{encoding:"base64"}]})})).json();const b=Buffer.from(r.result.value.data[0],"base64");console.log("REF",m.name,m.lendingMarket,"bps@120=",b.readUInt16LE(120),"owner",new W.PublicKey(b.subarray(24,56)).toBase58())}catch(e){console.log("REFERR",m.name,e.message)}}
// 4. reserves of main
const MAIN="7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF";const R=await j(K+"/kamino-market/"+MAIN+"/reserves/metrics");const usdc=(R.b||[]).find(r=>r.liquidityToken==="USDC"),sol=(R.b||[]).find(r=>r.liquidityToken==="SOL");console.log("RES",JSON.stringify(usdc).slice(0,600));
// 5. ktx with fresh wallet and a known active wallet
const fresh=W.Keypair.generate().publicKey.toBase58();
const dec=async(b64)=>{try{const tx=W.VersionedTransaction.deserialize(Buffer.from(b64,"base64"));const m=tx.message;const keys=m.staticAccountKeys.map(k=>k.toBase58());console.log("  TX v",m.version,"ixs",m.compiledInstructions.length,"alts",m.addressTableLookups.map(a=>a.accountKey.toBase58()),"progs",m.compiledInstructions.map(i=>keys[i.programIdIndex]?.slice(0,8)+":"+Buffer.from(i.data).subarray(0,8).toString("hex")).join(" "),"size",Buffer.from(b64,"base64").length)}catch(e){console.log("  decerr",e.message)}};
for(const [ep,body] of [["deposit",{wallet:fresh,market:MAIN,reserve:sol?.reserve,amount:"0.1"}],["borrow",{wallet:fresh,market:MAIN,reserve:usdc?.reserve,amount:"1"}],["deposit",{wallet:fresh,market:MAIN,reserve:sol?.reserve,amount:"0.1",referrer:"EZC9wzVCvihCsCHEMGADYdsRhcpdRYWzSCfqY"}]]){
 const r=await j(K+"/ktx/klend/"+ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});console.log("KTX",ep,r.s,JSON.stringify(r.h),typeof r.b==="string"?r.b:JSON.stringify(r.b).slice(0,300));
 const t=r.b&&(r.b.transaction||(r.b.data&&r.b.data.transaction));if(t)await dec(t)}
// 6. obligations sample: find a borrower via top obligations? try endpoint list
for(const u of ["/kamino-market/"+MAIN+"/obligations?limit=1","/v2/kamino-market/"+MAIN+"/obligations?limit=1","/kamino-market/"+MAIN+"/leaderboard"]){const r=await j(K+u);console.log("OBL",u,r.s,JSON.stringify(r.b).slice(0,700))}
// OPTIONS preflight-like without origin
const o=await fetch(K+"/ktx/klend/borrow",{method:"OPTIONS"});console.log("OPTIONS",o.status,JSON.stringify(Object.fromEntries(o.headers)));
