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
// find recent Aero mints with live gauge
let cand=null;
for(let b=B;b>B-45000*40&&!cand;b-=45000){const L=await rpc(F,"eth_getLogs",[{address:NPM,fromBlock:"0x"+(b-45000).toString(16),toBlock:"0x"+b.toString(16),topics:[TR,"0x"+"0".repeat(64)]}])||[];
 for(const lg of L.reverse()){const to="0x"+lg.topics[2].slice(26),id=BigInt(lg.topics[3]);const own=await rpc(F,"eth_call",[{to:NPM,data:"0x6352211e"+p64(id)},"latest"]);if(!own||("0x"+own.slice(26))!==to)continue;
  const pos=await rpc(F,"eth_call",[{to:NPM,data:"0x99fbab88"+p64(id)},"latest"]);const liq=BigInt("0x"+pos.slice(2+64*7,2+64*8));if(liq===0n)continue;
  const code=await rpc(F,"eth_getCode",[to,"latest"]);if(code&&code.length>2)continue;
  const t0="0x"+pos.slice(2+64*2+24,2+64*3),t1="0x"+pos.slice(2+64*3+24,2+64*4),ts=BigInt("0x"+pos.slice(2+64*4,2+64*5));
  const fac="0x"+(await rpc(F,"eth_call",[{to:NPM,data:"0xc45a0155"},"latest"])).slice(26);const pl="0x"+(await rpc(F,"eth_call",[{to:fac,data:"0x28af8d0b"+p64(t0)+p64(t1)+p64(ts&0xffffffn)},"latest"])).slice(26);
  const g="0x"+((await rpc(F,"eth_call",[{to:pl,data:"0xa6f19c84"},"latest"]))||"0x").slice(26);if(/^0x0*$/.test(g))continue;
  cand={user:to,id,pl,g};K.CH.BASE.rpc=[F];const PP=await K.positions(to);const pp=PP.find(x=>x.tokenId===id.toString());if(!pp||!(pp.usd>20)){cand=null;continue}break}}
console.log("cand",JSON.stringify(cand,(k,v)=>typeof v==="bigint"?v.toString():v));
if(cand){K.CH.BASE.rpc=[F];
 const {user,id,g}=cand;
 let P=await K.positions(user);let p=P.find(x=>x.tokenId===id.toString());console.log("before stake:",JSON.stringify({rewTok:p&&p.rewTok,dex:p&&p.dex,pair:p&&p.pair,usd:p&&p.usd,gauge:p&&p.gauge,aero:p&&p.aero,live:p&&p.gaugeLive,rewSym:p&&p.rewSym,staked:p&&p.staked}));
 await rpc(F,"anvil_setBalance",[user,"0x8AC7230489E80000"]);
 for(const t of K.txStake(p)){const h=await rpc(F,"eth_sendTransaction",[{from:user,to:t.to,data:t.data,gas:"0x7a1200"}]);const rc=await rcpt(h);console.log(t.lbl,"status",rc&&rc.status)}
 await rpc(F,"evm_increaseTime",[86400*3]);for(let i=0;i<5;i++)await rpc(F,"evm_mine",[]);await rpc(F,"evm_mine",[]);
 K.stkRemember(p);BS={items:[]};
 P=await K.positions(user);p=P.find(x=>x.tokenId===id.toString());console.log("after stake:",JSON.stringify({staked:p&&p.staked,rewAmt:p&&p.rewAmt,rewUsd:p&&p.rewUsd,rewSym:p&&p.rewSym,rewApr:p&&p.rewApr,gauge:p&&p.gauge}));
 if(p&&p.staked){const tk=p.rewTok;const bal=async()=>{for(let i=0;i<5;i++){const v=await rpc(F,"eth_call",[{to:tk,data:"0x70a08231"+p64(user)},"latest"]);if(v)return BigInt(v);await new Promise(z=>setTimeout(z,1000))}return 0n};const b0=await bal();
  const c=K.txClaim(p);let h=await rpc(F,"eth_sendTransaction",[{from:user,to:c.to,data:c.data,gas:"0x7a1200"}]);let rc=await rcpt(h);console.log("claim status",rc&&rc.status,"got",Number((await bal())-b0)/1e18);
  const u=K.txUnstake(p);h=await rpc(F,"eth_sendTransaction",[{from:user,to:u.to,data:u.data,gas:"0x7a1200"}]);rc=await rcpt(h);console.log("unstake status",rc&&rc.status);
  const own=await rpc(F,"eth_call",[{to:NPM,data:"0x6352211e"+p64(id)},"latest"]);console.log("owner back to user:",("0x"+own.slice(26))===user)}}
// T2 again
const it={pr:"Aave",chain:8453,market:"0xA238Dd80C259a72e81d7e4664a9801593F98d1c5",asset:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",dec:6};
const mv={pr:"Morpho",chain:8453,vault:"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9",asset:it.asset,dec:6};
for(const d of [7,30,90]){try{const h=await V.apyHist(mv,d);console.log("morpho",d,"pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"first",new Date(h.pts[0].t).toISOString().slice(0,10),"sample",h.pts.slice(0,4).map(x=>x.apy.toFixed(2)).join(","))}catch(e){console.log("morpho err",d,e.message)}}
for(const [c,v] of [[1,"0xbeef088055857739C12CD3765F20b7679Def0f51"],[42161,"0x7c574174DA4b2be3f705c6244B4BfA0815a8B3Ed"],[10,"0x3d63934715b6D4c4DFbBC1a00Fe2A2145079DD76"]]){try{const h=await V.apyHist({pr:"Morpho",chain:c,vault:v,dec:6},90);console.log("chain",c,"90d pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"first",new Date(h.pts[0].t).toISOString().slice(0,10))}catch(e){console.log("chain",c,"err",e.message)}}
