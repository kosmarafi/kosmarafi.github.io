import { DatabaseSync } from "node:sqlite";import fs from "fs";
fs.writeFileSync("/tmp/w.mjs",fs.readFileSync("points-worker/worker.js","utf8"));const W=(await import("/tmp/w.mjs")).default;
const db=new DatabaseSync(":memory:");db.exec(fs.readFileSync("points-worker/schema.sql","utf8").replace(/,\n  dex TEXT DEFAULT 'orca'.*\n/,"\n"));
const mk=(q)=>{const st=db.prepare(q);return{bind:(...a)=>({first:async()=>st.get(...a)??null,run:async()=>{st.run(...a);return{}},all:async()=>({results:st.all(...a)})}),first:async()=>st.get()??null,run:async()=>{st.run();return{}},all:async()=>({results:st.all()})}};
const DB={prepare:(q)=>{try{return mk(q)}catch(e){if(/ALTER/.test(q))return{run:async()=>{throw e}};throw e}}};
const env={DB,HELIUS_RPC:"x"};
const rpc=async(u,m,p)=>{const r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});return (await r.json()).result};
const B="https://mainnet.base.org",TR="0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const bn=parseInt(await rpc(B,"eth_blockNumber",[]),16);
for(const npm of ["0x03a520b32c04bf3beef7beb72e919cf822ed34f1","0x4857db576ee0e45f10525ec59527bfd10beec60b"]){
 const L=await rpc("https://base-rpc.publicnode.com","eth_getLogs",[{address:npm,fromBlock:"0x"+(bn-20000).toString(16),toBlock:"latest",topics:[TR,"0x"+"0".repeat(64)]}]);
 let ok=0;for(const l of (L||[]).reverse()){const rc=await rpc(B,"eth_getTransactionReceipt",[l.transactionHash]);const w="0x"+l.topics[2].slice(26);if(!rc||rc.from.toLowerCase()!==w)continue;
  const r=await W.fetch(new Request("https://w/ev",{method:"POST",body:JSON.stringify({w,chain:8453,hash:l.transactionHash})}),env);const j=await r.json();console.log(npm.slice(0,8),"ev",JSON.stringify(j));if(j.positions){ok++;if(ok>=2)break}}}
db.prepare("UPDATE positions SET last_acc=last_acc-2*86400, opened=opened-2*86400").run();
await new Promise(ok=>W.scheduled({cron:"*/20 * * * *"},Object.assign({},env),{waitUntil:p=>p.then(ok,e=>{console.log("ERR",e);ok()})}));
console.log(JSON.stringify(db.prepare("SELECT pos,round(usd,2) usd,in_range,round(pts,2) pts,closed FROM positions").all(),null,0));
// /rl mocked
const of=globalThis.fetch;globalThis.fetch=async(u,o)=>{if(String(u).includes("requests/v3"))return new Response(JSON.stringify({requests:[{status:"success",user:"8AMfcuQj8vqZq3dg3XPNzVxL9cwNfCGkJgWTqtqohQ21",recipient:"0x1111111111111111111111111111111111111111",data:{appFees:{actual:[{recipient:"0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154",bps:"20",amountUsd:"0.2"}]}}}]}));return of(u,o)};
const rl=async(b)=>(await (await W.fetch(new Request("https://w/rl",{method:"POST",body:JSON.stringify(b)}),Object.assign({RELAY_API_KEY:"k"},env))).text());
console.log("rl vault",await rl({id:"0x"+"1".repeat(64),kind:"vault"}));console.log("rl again",await rl({id:"0x"+"1".repeat(64),kind:"vault"}));
console.log("rl swap",await rl({id:"0x"+"2".repeat(64),kind:"swap"}));
console.log(JSON.stringify(db.prepare("SELECT k,cap FROM holds").all()),JSON.stringify(db.prepare("SELECT w,swap FROM wallets WHERE swap>0").all()));
