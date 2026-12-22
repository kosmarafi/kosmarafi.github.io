import fs from "fs";
globalThis.window=globalThis;globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v}};
const of=globalThis.fetch;let BS=null;
globalThis.fetch=async(u,o)=>{if(String(u).includes("blockscout")&&String(u).includes("token-transfers")){console.log("BS",String(u).slice(0,120));return new Response(JSON.stringify(BS||{items:[]}),{status:200})}return of(u,o)};
eval(fs.readFileSync("evm-pos.js","utf8"));eval(fs.readFileSync("evm-vault.js","utf8"));
const K=kzEvmPos,V=kzVault,k=s=>String(K.keccak(Buffer.from(s).toString("hex")));
const rpc=async(u,m,p)=>{const r=await of(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});return (await r.json()).result};
const R="https://base-rpc.publicnode.com";
// ===== T3: Aerodrome staked position
const POOL="0xb2cc224c1c9feE385f8ad6a55b4d94E92359DC59";
const g="0x"+(await rpc(R,"eth_call",[{to:POOL,data:"0xa6f19c84"},"latest"])).slice(26);console.log("gauge",g);
const B=parseInt(await rpc(R,"eth_blockNumber",[]),16),t0=k("Deposit(address,uint256,uint128)");
let L=[];for(let b=B;b>B-200000&&L.length<3;b-=45000){const r=await rpc(R,"eth_getLogs",[{address:g,fromBlock:"0x"+(b-45000).toString(16),toBlock:"0x"+b.toString(16),topics:[t0]}]);if(Array.isArray(r))L=L.concat(r);else console.log("logs err",r)}
console.log("deposits",L.length);
let done=false;
for(const lg of L.reverse()){const user="0x"+lg.topics[1].slice(26),id=BigInt(lg.topics[2]);
 const sc=await rpc(R,"eth_call",[{to:g,data:"0xc69deec5"+user.slice(2).padStart(64,"0")+id.toString(16).padStart(64,"0")},"latest"]);if(BigInt(sc||"0x0")!==1n)continue;
 BS={items:[{from:{hash:user},to:{hash:g},total:{token_id:id.toString()}}]};
 const P=await K.positions(user);const st=P.filter(p=>p.staked);
 console.log("user",user,"id",id.toString(),"positions",P.length,"staked",st.length);
 st.slice(0,2).forEach(p=>console.log(JSON.stringify({pair:p.pair,dex:p.dex,tokenId:p.tokenId,usd:+p.usd.toFixed(2),gauge:p.gauge,rewSym:p.rewSym,rewAmt:p.rewAmt,rewUsd:p.rewUsd,rewApr:p.rewApr,live:p.gaugeLive,inR:p.price>=p.lo&&p.price<=p.hi})));
 if(st[0]){console.log("txStake",JSON.stringify(K.txStake(st[0])));console.log("txUnstake",JSON.stringify(K.txUnstake(st[0])));console.log("txClaim",JSON.stringify(K.txClaim(st[0])));done=true;break}}
console.log("T3 staked found:",done);
// unstaked aerodrome owner with gauge info: take an NFT minted recently? use tokenOfOwnerByIndex of a known holder skipped
// ===== T2: APY history
const it={pr:"Aave",chain:8453,market:"0xA238Dd80C259a72e81d7e4664a9801593F98d1c5",asset:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",dec:6,amt:0};
for(const d of [7,30,90]){const h=await V.apyHist(it,d);console.log("aave",d,"pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"first",new Date(h.pts[0].t).toISOString().slice(0,10),"last",h.pts.at(-1).apy.toFixed(3))}
const mv={pr:"Morpho",chain:8453,vault:"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9",asset:it.asset,dec:6};
for(const d of [7,30,90]){const h=await V.apyHist(mv,d);console.log("morpho",d,"pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3),"sample",h.pts.slice(0,3).map(x=>x.apy.toFixed(2)).join(","))}
const kz={pr:"Kosmara",chain:8453,vault:"0x6C10bf4e658C1e247f84d2190Ee59f26e9723919",asset:it.asset,dec:6};
for(const d of [7,30]){try{const h=await V.apyHist(kz,d);console.log("kosmara",d,"pts",h.pts.length,"avg",h.avg&&h.avg.toFixed(3))}catch(e){console.log("kosmara err",e.message)}}
const eth={pr:"Morpho",chain:1,vault:"0xbeef088055857739C12CD3765F20b7679Def0f51",asset:"0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",dec:6};
try{const h=await V.apyHist(eth,30);console.log("eth morpho 30 pts",h.pts.length,"avg",h.avg.toFixed(3))}catch(e){console.log("eth err",e.message)}
// earned Aave: find supplier from Supply logs
const sl=await rpc(R,"eth_getLogs",[{address:it.market,fromBlock:"0x"+(B-3000).toString(16),toBlock:"latest",topics:["0x2b627736bca15cd5381dcf80b0bf11fd197d01a037c52b927a881a10fb73ba61","0x000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda02913"]}]);
console.log("supply logs",Array.isArray(sl)?sl.length:sl);
if(Array.isArray(sl))for(const lg of sl.slice(0,6)){const u="0x"+lg.topics[2].slice(26);const pos=(await V.positions(u)).filter(p=>p.pr==="Aave"&&!p.v4&&p.chain===8453&&p.asset.toLowerCase()===it.asset.toLowerCase());if(!pos[0])continue;
 const e=await V.earned(pos[0],u);console.log("earned",u,"amt",pos[0].amt.toFixed(2),JSON.stringify(e));if(e)break}
// earned ERC4626 with mocked blockscout (synthetic)
