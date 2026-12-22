import fs from "fs";
globalThis.window=globalThis;globalThis.localStorage={_s:{},getItem(k){return this._s[k]||null},setItem(k,v){this._s[k]=v}};
const of=globalThis.fetch;let BS=null;
globalThis.fetch=async(u,o)=>{if(String(u).includes("blockscout")&&String(u).includes("token-transfers")){console.log("BS",String(u).slice(0,120));return new Response(JSON.stringify(BS||{items:[]}),{status:200})}return of(u,o)};
eval(fs.readFileSync("evm-pos.js","utf8"));eval(fs.readFileSync("evm-vault.js","utf8"));
const K=kzEvmPos,V=kzVault,k=s=>String(K.keccak(Buffer.from(s).toString("hex")));
const rpc=async(u,m,p)=>{const r=await of(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});return (await r.json()).result};
const R="https://base-rpc.publicnode.com";
// ===== T3: Aerodrome staked position
const B=parseInt(await rpc(R,"eth_blockNumber",[]),16),TR="0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
let done=false,seen=0;
for(const npm of ["0xa990c6a764b73bf43cee5bb40339c3322fb9d55f","0x827922686190790b37229fd06084350e74485b72"]){if(done)break;
 for(let b=B;b>B-45000*80&&!done&&seen<150;b-=45000){const L=await rpc(R,"eth_getLogs",[{address:npm,fromBlock:"0x"+(b-45000).toString(16),toBlock:"0x"+b.toString(16),topics:[TR]}]);if(!Array.isArray(L))continue;
  for(const lg of L.reverse()){if(lg.topics.length<4)continue;const from="0x"+lg.topics[1].slice(26),to="0x"+lg.topics[2].slice(26),id=BigInt(lg.topics[3]);if(/^0x0+$/.test(from)||/^0x0+$/.test(to))continue;seen++;
   const sc=await rpc(R,"eth_call",[{to,data:"0xc69deec5"+from.slice(2).padStart(64,"0")+id.toString(16).padStart(64,"0")},"latest"]);if(!sc||sc.length<66||BigInt(sc)!==1n)continue;
   BS={items:[{from:{hash:from},to:{hash:to},total:{token_id:id.toString()}}]};
   const P=await K.positions(from);const st=P.filter(p=>p.staked);console.log("user",from,"id",id.toString(),"positions",P.length,"staked",st.length,"withGauge",P.filter(p=>p.gauge).length);
   st.slice(0,2).forEach(p=>console.log(JSON.stringify({pair:p.pair,dex:p.dex,tokenId:p.tokenId,usd:+p.usd.toFixed(2),gauge:p.gauge,rewSym:p.rewSym,rewAmt:p.rewAmt,rewUsd:p.rewUsd,rewApr:p.rewApr,live:p.gaugeLive,inR:p.price>=p.lo&&p.price<=p.hi})));
   P.filter(p=>!p.staked&&p.gauge).slice(0,1).forEach(p=>console.log("unstaked w/ gauge",JSON.stringify({pair:p.pair,rewApr:p.rewApr,live:p.gaugeLive})));
   if(st[0]){console.log("txStake",JSON.stringify(K.txStake(st[0])));console.log("txUnstake",JSON.stringify(K.txUnstake(st[0])));console.log("txClaim",JSON.stringify(K.txClaim(st[0])));done=true;break}}}}
console.log("seen non-mint transfers",seen);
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
const sl=await rpc(R,"eth_getLogs",[{address:it.market,fromBlock:"0x"+(B-30000).toString(16),toBlock:"latest",topics:["0x2b627736bca15cd5381dcf80b0bf11fd197d01a037c52b927a881a10fb73ba61","0x000000000000000000000000833589fcd6edb6e08f4c7c32d4f71b54bda02913"]}]);
console.log("supply logs",Array.isArray(sl)?sl.length:sl);
if(Array.isArray(sl))for(const lg of sl.slice(0,6)){const u="0x"+lg.topics[2].slice(26);const pos=(await V.positions(u)).filter(p=>p.pr==="Aave"&&!p.v4&&p.chain===8453&&p.asset.toLowerCase()===it.asset.toLowerCase());if(!pos[0])continue;
 const e=await V.earned(pos[0],u);console.log("earned",u,"amt",pos[0].amt.toFixed(2),JSON.stringify(e));if(e)break}
// earned ERC4626 with mocked blockscout (synthetic)

// synthetic ERC4626 earned via mocked blockscout
{const user="0x1111111111111111111111111111111111111111",vt="0x6C10bf4e658C1e247f84d2190Ee59f26e9723919",U="0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",Z="0x0000000000000000000000000000000000000000";
 const old=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u);
  if(u.includes("/addresses/"+user+"/token-transfers"))return new Response(JSON.stringify({items:[{from:{hash:Z},to:{hash:user},transaction_hash:"0xa",timestamp:"2026-12-10T10:00:00Z"},{from:{hash:Z},to:{hash:user},transaction_hash:"0xb",timestamp:"2026-12-12T10:00:00Z"},{from:{hash:user},to:{hash:Z},transaction_hash:"0xc",timestamp:"2026-12-15T10:00:00Z"}],next_page_params:null}));
  if(u.includes("/transactions/0xa/"))return new Response(JSON.stringify({items:[{token:{address_hash:U},from:{hash:"0x2222222222222222222222222222222222222222"},to:{hash:vt.toLowerCase()},total:{value:"100000000"}},{token:{address_hash:U},from:{hash:vt.toLowerCase()},to:{hash:"0xbeef"},total:{value:"100000000"}}]}));
  if(u.includes("/transactions/0xb/"))return new Response(JSON.stringify({items:[{token:{address_hash:U},from:{hash:user},to:{hash:vt.toLowerCase()},total:{value:"50000000"}}]}));
  if(u.includes("/transactions/0xc/"))return new Response(JSON.stringify({items:[{token:{address_hash:U},from:{hash:"0xbeef"},to:{hash:vt.toLowerCase()},total:{value:"30000000"}},{token:{address_hash:U},from:{hash:vt.toLowerCase()},to:{hash:user},total:{value:"30000000"}}]}));
  return old(u,o)};
 const e=await V.earned({pr:"Kosmara",chain:8453,vault:vt,asset:U,dec:6,amt:121.5},user);console.log("synthetic earned (expect 1.5, dep 150, wd 30):",JSON.stringify(e));globalThis.fetch=old}
