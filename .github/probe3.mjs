import { execSync } from "child_process";import fs from "fs";
execSync("cd /tmp && npm i -s @solana/web3.js@1.98.0 >/dev/null 2>&1");
const W3=(await import("/tmp/node_modules/@solana/web3.js/lib/index.cjs.js")).default;
const SR="https://api.mainnet-beta.solana.com";
const rc=async(m,p)=>{for(let a=0;a<5;a++){const r=await fetch(SR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});if(r.status===429){await new Promise(z=>setTimeout(z,2000*(a+1)));continue}const x=await r.json();if(x.error)throw new Error(JSON.stringify(x.error));return x.result}};
// Telegram y DB simulados
const sent=[];const realFetch=globalThis.fetch;globalThis.fetch=async(u,o)=>{if(String(u).includes("api.telegram.org")){sent.push(JSON.parse(o.body));return new Response('{"ok":true}')}return realFetch(u,o)};
const T={alerts:[],al_state:{}};
const DB={prepare:(q)=>({bind:(...a)=>({first:async()=>{if(/FROM al_state/.test(q)){const v=T.al_state[a[0]];return v?{v}:null}return null},all:async()=>({results:[]}),run:async()=>{if(/INSERT INTO al_state/.test(q))T.al_state[a[0]]=a[1];if(/UPDATE alerts SET last/.test(q)){const r=T.alerts.find(x=>x.w===a[1]);if(r)r.last=a[0]}}}),run:async()=>{},all:async()=>/FROM alerts/.test(q)?{results:T.alerts.map(x=>({...x}))}:{results:[]}})};
const mod=await import(new URL("./al/w.mjs",import.meta.url).href);
// 1) PDA igual que web3.js
const src="";
const WP="whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc";
// 2) dueños reales de posiciones de Orca: últimas operaciones de la pool SOL/USDC
const owners=new Set();try{const gp=await rc("getProgramAccounts",["whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc",{encoding:"base64",dataSlice:{offset:40,length:32},filters:[{dataSize:216},{memcmp:{offset:8,bytes:"Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE"}}]}]);console.log("posiciones en la pool",gp.length);
 for(const p of gp.slice(-25)){if(owners.size>=3)break;const mint=new W3.PublicKey(Buffer.from(p.account.data[0],"base64")).toBase58();await new Promise(z=>setTimeout(z,400));try{const la=await rc("getTokenLargestAccounts",[mint]);const ta=la.value.find(x=>x.amount==="1");if(!ta)continue;const ai=await rc("getAccountInfo",[ta.address,{encoding:"jsonParsed"}]);const o=ai.value.data.parsed.info.owner;if(o)owners.add(o)}catch(e){console.log("own err",String(e.message).slice(0,80))}}}catch(e){console.log("gpa err",String(e.message).slice(0,200))}
console.log("orca owners",[...owners].join(","));
// 3) prestatarios reales de Aave en Base (eventos Borrow recientes)
const BR="https://ethereum-rpc.publicnode.com";const bn=parseInt((await (await realFetch(BR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_blockNumber",params:[]})})).json()).result,16);
let lg=[];for(let k=0;k<6&&lg.length<3;k++){const j=await (await realFetch(BR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_getLogs",params:[{address:"0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2",fromBlock:"0x"+(bn-(k+1)*300).toString(16),toBlock:"0x"+(bn-k*300).toString(16),topics:["0xb3d084820fb1a9decffb176436bd02558d15fac9b0ddfed8c465bc7359d7dce0"]}]})})).json();if(j.error)console.log("logs err",JSON.stringify(j.error).slice(0,150));lg=lg.concat(j.result||[])}
console.log("logs",lg.length);const borrowers=[...new Set(lg.map(l=>"0x"+l.topics[2].slice(26)))].slice(0,2);console.log("aave borrowers",borrowers.join(","));
const evms=borrowers.concat(["0x3940E6A962e2712890554d6222996C94Ffa505b7"]);
[...owners].slice(0,2).forEach(w=>T.alerts.push({w,tg_chat:"1",prefs:null,last:null}));evms.forEach(w=>T.alerts.push({w,tg_chat:"2",prefs:null,last:null}));
const env={DB,TG_BOT_TOKEN:"x",HELIUS_RPC:SR};
let res=await mod.__al(env);console.log("RUN1",JSON.stringify(res));sent.forEach(m=>console.log("MSG to",m.chat_id,"::",m.text.replace(/\n/g," | ").slice(0,600)));
T.alerts.forEach(a=>console.log("STATE",a.w.slice(0,8),(a.last||"").slice(0,400)));
const n1=sent.length;res=await mod.__al(env);console.log("RUN2",JSON.stringify(res),"nuevos mensajes:",sent.length-n1);
console.log("al_state keys",Object.keys(T.al_state).join(","));
// PDA check vs web3
const mints=[];for(let i=0;i<5;i++)mints.push(W3.Keypair.generate().publicKey);let okp=0;for(const m of mints){const ref=W3.PublicKey.findProgramAddressSync([Buffer.from("position"),m.toBuffer()],new W3.PublicKey(WP))[0].toBase58();const mine=await mod.__pda(m.toBase58());if(ref===mine)okp++;else console.log("PDA MISMATCH",ref,mine)}console.log("PDA ok",okp,"/5");
