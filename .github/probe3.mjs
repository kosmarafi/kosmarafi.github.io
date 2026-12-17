import { execSync } from "child_process";
const log=(...a)=>console.log(...a);
const W="https://kosmara-points.kosmarafi.workers.dev/relay/quote";
const rpc=async(port,m,p)=>{const r=await fetch("http://127.0.0.1:"+port,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+": "+JSON.stringify(j.error));return j.result};
const h32=v=>BigInt(v).toString(16).padStart(64,"0"),a32=a=>a.toLowerCase().replace(/^0x/,"").padStart(64,"0");
const q=async b=>{const r=await fetch(W,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)});const j=await r.json();if(!j.steps)throw new Error("quote "+r.status+" "+JSON.stringify(j).slice(0,300));j.steps.forEach(s=>{if(!s.items&&s.data)s.items=[{data:s.data}]});return j};
// contratos oficiales de Relay (misma lógica que rlCtr/rlOk de la web)
const CH=await (await fetch("https://api.relay.link/chains")).json();const M={};CH.chains.forEach(c=>{const S={};const add=v=>{if(typeof v==="string"&&/^0x[0-9a-f]{40}$/i.test(v))S[v.toLowerCase()]=1;else if(v&&typeof v==="object")Object.values(v).forEach(add)};add(c.contracts);add(c.protocol);add(c.solverAddresses);M[c.id]=S});
const ok=(c,tx,tok)=>{const S=M[c]||{},to=String(tx.to).toLowerCase(),d=String(tx.data||"").toLowerCase();if(d.startsWith("0x095ea7b3"))return to===tok.toLowerCase()&&!!S["0x"+d.slice(34,74)];return !!S[to]};
const BUSDC="0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",WETH="0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",POOL="0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2";
const user="0x1111111111111111111111111111111111111111";
// 1) Base USDC (otra red) -> garantía WETH en Aave Ethereum a nombre de user, con gas en destino
await rpc(8546,"anvil_setBalance",[user,"0x"+(10n**18n).toString(16)]);
await rpc(8546,"anvil_dealERC20",[user,BUSDC,"0x"+(1000n*10n**6n).toString(16)]);
const dep=2000000000000000n;
const txs=[{to:WETH,value:"0",data:"0x095ea7b3"+a32(POOL)+h32(dep)},{to:POOL,value:"0",data:"0x617ba037"+a32(WETH)+h32(dep)+a32(user)+h32(0)}];
let Q=await q({user,originChainId:8453,destinationChainId:1,originCurrency:BUSDC,destinationCurrency:WETH,amount:dep.toString(),tradeType:"EXACT_OUTPUT",recipient:user,txs,topupGas:true,topupGasAmount:"2000000"});
log("EVM quote in",Q.details.currencyIn.amount,"out",Q.details.currencyOut.amount,"app$",Q.fees&&Q.fees.app&&Q.fees.app.usd,"steps",Q.steps.map(s=>s.id).join(","),"topup",JSON.stringify(Q.details.currencyGasTopup||Q.details.gasTopup||"").slice(0,120));
for(const s of Q.steps)for(const it of s.items){const d=it.data;log(" step",s.id,"to",d.to,"chain",d.chainId,"whitelist",ok(8453,d,BUSDC));
 const h=await rpc(8546,"eth_sendTransaction",[{from:user,to:d.to,data:d.data,value:"0x"+BigInt(d.value||0).toString(16),gas:"0x"+(BigInt(d.gas||300000)*13n/10n).toString(16)}]);
 let rc=null;for(let i=0;i<30&&!rc;i++){rc=await rpc(8546,"eth_getTransactionReceipt",[h]);if(!rc)await new Promise(z=>setTimeout(z,500))}log("  status",rc&&rc.status)}
const bal=BigInt(await rpc(8546,"eth_call",[{to:BUSDC,data:"0x70a08231"+a32(user)},"latest"]));log("USDC left",Number(bal)/1e6);
// whitelist negative test
log("neg approve to attacker",ok(8453,{to:BUSDC,data:"0x095ea7b3"+a32("0x000000000000000000000000000000000000beef")+h32(1)},BUSDC),"neg to",ok(8453,{to:"0x000000000000000000000000000000000000beef",data:"0x"},BUSDC));
// 2) Solana SOL -> garantía WETH en Aave Ethereum (préstamo) con gas en destino: construir y simular la tx de Solana
execSync("cd /tmp && npm i -s @solana/web3.js@1.98.0 >/dev/null 2>&1");
const Wb=(await import("/tmp/node_modules/@solana/web3.js/lib/index.cjs.js")).default;
const SR="https://api.mainnet-beta.solana.com",rich="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";
const rc=async(m,p)=>{const r=await fetch(SR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const x=await r.json();if(x.error)throw new Error(JSON.stringify(x.error));return x.result};
Q=await q({user:rich,originChainId:792703809,destinationChainId:1,originCurrency:"11111111111111111111111111111111",destinationCurrency:WETH,amount:dep.toString(),tradeType:"EXACT_OUTPUT",recipient:user,txs,topupGas:true,topupGasAmount:"2000000"});
log("SOL quote in",Q.details.currencyIn.amount,"steps",Q.steps.length,"app$",Q.fees&&Q.fees.app&&Q.fees.app.usd);
const D=Q.steps[0].items[0].data,hx=d=>Uint8Array.from(Buffer.from(d,/^[0-9a-f]*$/i.test(d)?"hex":"base64"));
const ixs=D.instructions.map(i=>new Wb.TransactionInstruction({programId:new Wb.PublicKey(i.programId),keys:i.keys.map(k=>({pubkey:new Wb.PublicKey(k.pubkey),isSigner:k.isSigner,isWritable:k.isWritable})),data:hx(i.data)}));
const alts=[];for(const a of D.addressLookupTableAddresses||[]){const ai=await rc("getAccountInfo",[a,{encoding:"base64"}]);const raw=Buffer.from(ai.value.data[0],"base64"),ad=[];for(let o=56;o+32<=raw.length;o+=32)ad.push(new Wb.PublicKey(raw.slice(o,o+32)));alts.push(new Wb.AddressLookupTableAccount({key:new Wb.PublicKey(a),state:{deactivationSlot:BigInt("18446744073709551615"),lastExtendedSlot:0,lastExtendedSlotStartIndex:0,authority:undefined,addresses:ad}}))}
const bh=await rc("getLatestBlockhash",[{commitment:"confirmed"}]);const tx=new Wb.VersionedTransaction(new Wb.TransactionMessage({payerKey:new Wb.PublicKey(rich),recentBlockhash:bh.value.blockhash,instructions:ixs}).compileToV0Message(alts));
const sm=await rc("simulateTransaction",[Buffer.from(tx.serialize()).toString("base64"),{encoding:"base64",sigVerify:false,replaceRecentBlockhash:true,commitment:"confirmed"}]);log("SOL sim err",JSON.stringify(sm.value.err),"size",tx.serialize().length);
