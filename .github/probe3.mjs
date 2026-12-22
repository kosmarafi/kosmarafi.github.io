import fs from "fs";
globalThis.window=globalThis;globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v}};
eval(fs.readFileSync("evm-pos.js","utf8"));eval(fs.readFileSync("evm-vault.js","utf8"));
const K=kzEvmPos,V=kzVault,F="http://127.0.0.1:8546",U0="0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266";K.CH.BASE.rpc=[F];
const rpc=async(m,p)=>{const r=await fetch(F,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+" "+JSON.stringify(j.error).slice(0,300));return j.result};
const p64=x=>BigInt(x).toString(16).padStart(64,"0");
async function send(t){const h=await rpc("eth_sendTransaction",[{from:U0,to:t.to,data:t.data,value:t.value||"0x0",gas:"0x"+(800000).toString(16)}]);let r=null;for(let i=0;i<30&&!r;i++){r=await rpc("eth_getTransactionReceipt",[h]);if(!r)await new Promise(z=>setTimeout(z,300))}console.log("  tx",r.status,"gas",parseInt(r.gasUsed,16));return r}
const L=await V.fluidVaults();L.forEach(v=>console.log("fluid",v.chain,v.name,v.sym,v.dec,"apy",v.apy.toFixed(2),"tvl",Math.round(v.tvl),v.vault));
const v=L.find(x=>x.chain===8453&&x.sym==="USDC");
const USDC="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",slot=K.keccak(p64(U0)+p64(9));
await rpc("anvil_setStorageAt",[USDC,slot,"0x"+p64(1000n*10n**6n)]);
console.log("usdc",BigInt(await rpc("eth_call",[{to:USDC,data:"0x70a08231"+p64(U0)},"latest"])));
const d=await V.depositTx(v,U0,"100000000",false);console.log("dep to",d.to,"spender",d.spender);
await send({to:USDC,data:"0x095ea7b3"+p64(d.spender)+p64(100000000n)});await send(d);
const P=await V.positions(U0);const fp=P.filter(x=>x.pr==="Fluid");console.log("positions",JSON.stringify(fp.map(x=>({n:x.name,amt:x.amt,usd:x.usd,sh:x.shares}))),"err",P.err);
const w=await V.withdrawTxs(Object.assign({},fp[0]),U0,100,false);for(const t of w)await send(t);
console.log("usdc after",BigInt(await rpc("eth_call",[{to:USDC,data:"0x70a08231"+p64(U0)},"latest"])));
try{const h=await V.apyHist({pr:"Fluid",chain:1,vault:L.find(x=>x.chain===1&&x.sym==="USDC").vault,dec:6},30);console.log("hist pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(2))}catch(e){console.log("hist err",e.message)}
