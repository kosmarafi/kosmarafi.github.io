import { execSync } from "child_process";
execSync("cd /tmp && npm i -s @solana/web3.js@1.98.0 >/dev/null 2>&1");
const W3=(await import("/tmp/node_modules/@solana/web3.js/lib/index.cjs.js")).default;
const SR="https://api.mainnet-beta.solana.com";const sl=ms=>new Promise(z=>setTimeout(z,ms));
const rc=async(m,p)=>{for(let a=0;a<6;a++){const r=await fetch(SR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});if(r.status===429){await sl(3000*(a+1));continue}const x=await r.json();if(x.error){if(/limit|429|Too many/i.test(JSON.stringify(x.error))){await sl(3000*(a+1));continue}throw new Error(JSON.stringify(x.error))}return x.result}throw new Error("rate")};
const mod=await import(new URL("./al/w.mjs",import.meta.url).href);
const gp=await rc("getProgramAccounts",["whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc",{encoding:"base64",dataSlice:{offset:40,length:32},filters:[{dataSize:216},{memcmp:{offset:8,bytes:"Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE"}}]}]);
let ok=0;const S=gp.slice(-6);for(const p of S){const mint=new W3.PublicKey(Buffer.from(p.account.data[0],"base64")).toBase58();const mine=await mod.__pda(mint);if(mine===p.pubkey)ok++;else console.log("MISMATCH",p.pubkey,mine)}console.log("PDA real de Orca coincide:",ok,"/",S.length);
// dueño de alguna posición, despacio
const owners=[];for(const p of gp.slice(-12)){if(owners.length>=2)break;const mint=new W3.PublicKey(Buffer.from(p.account.data[0],"base64")).toBase58();try{await sl(2500);const la=await rc("getTokenLargestAccounts",[mint]);const ta=(la&&la.value||[]).find(x=>x.amount==="1");if(!ta)continue;await sl(1500);const ai=await rc("getAccountInfo",[ta.address,{encoding:"jsonParsed"}]);owners.push(ai.value.data.parsed.info.owner)}catch(e){console.log("own",String(e.message).slice(0,80))}}
console.log("dueños",owners.join(","));
const sent=[];const rf=globalThis.fetch;globalThis.fetch=async(u,o)=>{if(String(u).includes("api.telegram.org")){sent.push(JSON.parse(o.body));return new Response('{"ok":true}')}return rf(u,o)};
const T={alerts:owners.map(w=>({w,tg_chat:"9",prefs:JSON.stringify({range:true,depeg:false}),last:null})),al_state:{}};
const DB={prepare:(q)=>({bind:(...a)=>({first:async()=>null,all:async()=>({results:[]}),run:async()=>{if(/UPDATE alerts SET last/.test(q)){const r=T.alerts.find(x=>x.w===a[1]);if(r)r.last=a[0]}}}),run:async()=>{},all:async()=>/FROM alerts/.test(q)?{results:T.alerts.map(x=>({...x}))}:{results:[]}})};
if(owners.length){const res=await mod.__al({DB,TG_BOT_TOKEN:"x",HELIUS_RPC:SR});console.log("RUN",JSON.stringify(res));sent.forEach(m=>console.log("MSG",m.text.replace(/\n/g," | ").slice(0,500)));T.alerts.forEach(a=>console.log("STATE",a.w.slice(0,6),(a.last||"").slice(0,300)))}
