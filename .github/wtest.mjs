import fs from "fs";import crypto from "crypto";
let src=fs.readFileSync("points-worker/worker.js","utf8");const R0=src.length;src=src.replace("lvl = hf < 1.2 ? 2 : hf < 1.5 ? 1 : 0, prev = H[k]","lvl = hf < 1.2 ? 2 : hf < 99 ? 1 : 0, prev = H[k]");console.log("hacked",src.length!==R0);
fs.writeFileSync("/tmp/wk.mjs",src);const W=(await import("/tmp/wk.mjs")).default;
const of=globalThis.fetch;const rpc=async(u,m,p)=>{const r=await of(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});return (await r.json()).result};
const A="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";const b58=u=>{let n=0n;for(const x of u)n=n*256n+BigInt(x);let s="";while(n>0n){s=A[Number(n%58n)]+s;n/=58n}for(const x of u){if(x===0)s="1"+s;else break}return s};
const b58d=s=>{let n=0n;for(const c of s)n=n*58n+BigInt(A.indexOf(c));const o=[];while(n>0n){o.unshift(Number(n&255n));n>>=8n}for(const c of s){if(c==="1")o.unshift(0);else break}return Buffer.from(o)};
// ---- find real EVM borrowers
const E="https://ethereum-rpc.publicnode.com",B="https://base-rpc.publicnode.com";
const top=(x)=>"0x"+x.slice(26);
const eb=parseInt(await rpc(E,"eth_blockNumber",[]),16),bb=parseInt(await rpc(B,"eth_blockNumber",[]),16);
const sp=await rpc(E,"eth_getLogs",[{address:"0xC13e21B648A5Ee794902342038FF3aDAB66BE987",fromBlock:"0x"+(eb-3000).toString(16),toBlock:"latest",topics:["0xb3d084820fb1a9decffb176436bd02558d15fac9b0ddfed8c465bc7359d7dce0"]}]);
const spU=Array.isArray(sp)&&sp.length?top(sp[sp.length-1].topics[2]):null;console.log("spark borrower",spU);
const CM="0xc3d688B66703497DAA19211EEdff47f25384cdc3";const cp=await rpc(E,"eth_getLogs",[{address:CM,fromBlock:"0x"+(eb-3000).toString(16),toBlock:"latest",topics:["0x9b1bfa7fa9ee420a16e124f794c35ac9f90472acc99140eb2f6447c714cad8eb"]}]);
let cpU=null;if(Array.isArray(cp))for(const l of cp.reverse()){const u=top(l.topics[1]);const d=await rpc(E,"eth_call",[{to:CM,data:"0x374c49b4"+u.slice(2).padStart(64,"0")},"latest"]);if(d&&d.length>2&&BigInt(d)>0n){cpU=u;break}}console.log("compound borrower",cpU);
const mj=await (await of("https://blue-api.morpho.org/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:"{marketPositions(first:3,orderBy:BorrowShares,orderDirection:Desc,where:{chainId_in:[8453]}){items{user{address} healthFactor}}}"})})).json();
console.log("morpho q",JSON.stringify(mj).slice(0,300));const moU=mj.data&&mj.data.marketPositions.items[0]&&mj.data.marketPositions.items[0].user.address;
// ---- Solana mocks: Orca, Raydium, Meteora synthetic
const WHIRL="whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc",RAY="CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK",DL="LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo";
const SOL="So11111111111111111111111111111111111111112",USDC="EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const m1=b58(crypto.randomBytes(32)),m2=b58(crypto.randomBytes(32)),pO=b58(crypto.randomBytes(32)),pR=b58(crypto.randomBytes(32)),pM=b58(crypto.randomBytes(32)),posM=b58(crypto.randomBytes(32));
const pdaOf={};// filled lazily from getMultipleAccounts request
const acct=(owner,buf)=>({owner,data:[buf.toString("base64"),"base64"],lamports:1,executable:false});
const orcaPos=()=>{const b=Buffer.alloc(216);b58d(pO).copy(b,8);b.writeBigUInt64LE(5n,72);b.writeInt32LE(-100,88);b.writeInt32LE(100,92);return b};
const rayPos=()=>{const b=Buffer.alloc(281);b58d(pR).copy(b,41);b.writeInt32LE(-500,73);b.writeInt32LE(-200,77);b.writeBigUInt64LE(7n,81);return b};
const metPos=()=>{const b=Buffer.alloc(8120);b58d(pM).copy(b,8);b[100]=1;b.writeInt32LE(10,7912);b.writeInt32LE(20,7916);return b};
const orcaPool=()=>{const b=Buffer.alloc(653);b.writeInt32LE(0,81);b58d(SOL).copy(b,101);b58d(USDC).copy(b,181);return b};
const rayPool=()=>{const b=Buffer.alloc(1544);b58d(SOL).copy(b,73);b58d(USDC).copy(b,105);b.writeInt32LE(-28654,269);return b};
const metPool=()=>{const b=Buffer.alloc(904);b.writeInt32LE(15,76);b58d(SOL).copy(b,88);b58d(USDC).copy(b,120);return b};
let gpaFilters=null,mgaCalls=0;
const solMock=(body)=>{const one=(c)=>{if(c.method==="getTokenAccountsByOwner")return {value:c.params[1].programId===WHIRL?[]:[m1,m2].map(m=>({account:{data:{parsed:{info:{mint:m,tokenAmount:{decimals:0,amount:"1"}}}}}}))};
 if(c.method==="getProgramAccounts"){gpaFilters=c.params[1].filters;return [{pubkey:posM,account:acct(DL,metPos())}]}
 if(c.method==="getMultipleAccounts"){mgaCalls++;const ks=c.params[0];if(mgaCalls===1)return {value:ks.map((k,i)=>i===0?acct(WHIRL,orcaPos()):i===ks.length/2+1?acct(RAY,rayPos()):null)};return {value:ks.map(k=>k===pO?acct(WHIRL,orcaPool()):k===pR?acct(RAY,rayPool()):k===pM?acct(DL,metPool()):null)}}
 return null};
 return Array.isArray(body)?body.map((c)=>({jsonrpc:"2.0",id:c.id,result:one(c)})):{jsonrpc:"2.0",id:body.id,result:one(body)}};
// ---- DB mock
const SOLW=b58(crypto.randomBytes(32));
const rows=[SOLW,spU,cpU,moU].filter(Boolean).map(w=>({w,tg_chat:"1",email:null,email_ok:0,prefs:JSON.stringify({apy:false,better:false,liq:false,depeg:false,hf:true,range:true}),last:"{}"}));
const DB={prepare:q=>({all:async()=>({results:rows}),bind:(...x)=>({first:async()=>/SELECT v FROM al_state/.test(q)?null:/SELECT tg_chat, email, prefs/.test(q)?rows.find(r=>r.w===x[0])||null:null,run:async()=>{if(/UPDATE alerts SET last/.test(q)){const r=rows.find(r=>r.w===x[1]);if(r)r.last=x[0]}if(/email_ok=1/.test(q)){const r=rows.find(r=>r.w===x[0]);if(r)r.email_ok=1}if(/INSERT INTO alerts \(w, email, email_ok/.test(q)){let r=rows.find(r=>r.w===x[0]);if(!r){r={w:x[0]};rows.push(r)}r.email=x[1];r.email_ok=0}},all:async()=>({results:rows})}),run:async()=>{},first:async()=>null})};
const sent=[],mails=[];
globalThis.fetch=async(u,o)=>{u=String(u);if(u==="https://helius.mock/"){return new Response(JSON.stringify(solMock(JSON.parse(o.body))))}
 if(u.includes("api.telegram.org")){sent.push(JSON.parse(o.body).text);return new Response('{"ok":true}')}
 if(u.includes("api.resend.com")){mails.push(JSON.parse(o.body));return new Response('{"id":"x"}')}
 if(u.includes("api.kamino.finance")&&u.includes("/obligations"))return new Response(JSON.stringify([{obligationAddress:"Ob1",refreshedStats:{loanToValue:"0.6",liquidationLtv:"0.75",userTotalBorrow:"100"}}]));
 if(u.includes("lend/v1/borrow/positions"))return new Response(JSON.stringify([{id:3,vaultId:1,supply:"2000000000",borrow:"150000000",vault:{liquidationThreshold:900,supplyToken:{symbol:"SOL",decimals:9,price:"150"},borrowToken:{symbol:"USDC",decimals:6,price:"1"}}}]));
 if(u.includes("lend/v1/earn/positions"))return new Response("[]");
 return of(u,o)};
const env={DB,TG_BOT_TOKEN:"T",TG_BOT_NAME:"Kosmara_bot",HELIUS_RPC:"https://helius.mock/",TG_SECRET:"sec",RESEND_API_KEY:"re_x",MAIL_FROM:"Kosmara <avisos@kosmara.test>"};
const r=await W.fetch(new Request("https://w/admin/alerts?key=K"),Object.assign({ADMIN_KEY:"K"},env));const out=await r.json();console.log("cron:",JSON.stringify(out));
console.log("gPA filters",JSON.stringify(gpaFilters));
sent.forEach(t=>console.log("---\n"+t));
// email flow
const wE=rows[1]?rows[1].w:SOLW;
rows.forEach(r=>{r.last="{}"});
const sv=await W.fetch(new Request("https://w/alerts/me?w="+wE),env);console.log("me",await sv.text());

// email flow
const ME="0x1111111111111111111111111111111111111111";
const kp=null;
const em=await W.fetch(new Request("https://w/alerts/emailok?w="+wE+"&e=x%40y.com&t=bad"),env);console.log("emailok bad:",(await em.text()).includes("no válido"));
