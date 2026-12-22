import fs from "fs";
globalThis.window=globalThis;globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v}};
const of=globalThis.fetch;let BS=null;
globalThis.fetch=async(u,o)=>{if(String(u).includes("blockscout")&&String(u).includes("token-transfers")){return new Response(JSON.stringify(BS||{items:[]}),{status:200})}return of(u,o)};
eval(fs.readFileSync("evm-pos.js","utf8"));eval(fs.readFileSync("evm-vault.js","utf8"));
const K=kzEvmPos,V=kzVault;
const rcpt=async(h)=>{for(let i=0;i<40;i++){const r=await rpc(F,"eth_getTransactionReceipt",[h]);if(r)return r;await new Promise(z=>setTimeout(z,500))}return null};
const rpc=async(u,m,p)=>{const r=await of(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error&&!/nonexistent/.test(j.error.message))console.log("rpcerr",m,JSON.stringify(j.error).slice(0,200));return j.result};
const F="http://127.0.0.1:8546",TR="0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",NPM="0x4857db576ee0e45f10525ec59527bfd10beec60b",p64=x=>BigInt(x).toString(16).padStart(64,"0");
// reward token on other chains (llama)

const B=parseInt(await rpc(F,"eth_blockNumber",[]),16);
// T2 again
const it={pr:"Aave",chain:8453,market:"0xA238Dd80C259a72e81d7e4664a9801593F98d1c5",asset:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",dec:6};
const mv={pr:"Morpho",chain:8453,vault:"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9",asset:it.asset,dec:6};
for(const d of [7,30,90]){try{const h=await V.apyHist(mv,d);console.log("morpho",d,"pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"first",new Date(h.pts[0].t).toISOString().slice(0,10),"sample",h.pts.slice(0,4).map(x=>x.apy.toFixed(2)).join(","))}catch(e){console.log("morpho err",d,e.message)}}
for(const [c,v] of [[1,"0xbeef088055857739C12CD3765F20b7679Def0f51"],[42161,"0x7c574174DA4b2be3f705c6244B4BfA0815a8B3Ed"],[10,"0x3d63934715b6D4c4DFbBC1a00Fe2A2145079DD76"]]){try{const h=await V.apyHist({pr:"Morpho",chain:c,vault:v,dec:6},90);console.log("chain",c,"90d pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"first",new Date(h.pts[0].t).toISOString().slice(0,10))}catch(e){console.log("chain",c,"err",e.message)}}
