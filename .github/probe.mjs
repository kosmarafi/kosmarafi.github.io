const RPC="https://mainnet.base.org",W="0x6C10bf4e658C1e247f84d2190Ee59f26e9723919";
async function call(to,data){const r=await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_call",params:[{to,data},"latest"]})});return (await r.json()).result}
function str(h){try{const b=Buffer.from(h.slice(2),"hex");const len=Number(BigInt("0x"+b.subarray(32,64).toString("hex")));return b.subarray(64,64+len).toString()}catch(e){return h}}
console.log("NAME",str(await call(W,"0x06fdde03")),"SYM",str(await call(W,"0x95d89b41")),"ASSET",await call(W,"0x38d52e0f"),"TA",await call(W,"0x01e1d114"),"OWNER",await call(W,"0x8da5cb5b"),"PERF",await call(W,"0x87788782"));
for(const u of ["https://api.morpho.org/v1/vaults-v2/8453:"+W+"/state","https://api.morpho.org/v1/vaults-v2/8453:"+W+"/apy-averages?lookback=seven_days","https://api.morpho.org/v1/vaults-v2/8453:0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9/apy-averages?lookback=seven_days"]){try{const r=await fetch(u);console.log("API",r.status,u.slice(25,110),(await r.text()).slice(0,300))}catch(e){console.log("ERR",u,e.message)}}
import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844}})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#vault",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(4000);
if(!(await pg.evaluate(()=>!!window.kzEvmPos)))await pg.addScriptTag({url:"/evm-pos.js"});if(!(await pg.evaluate(()=>!!window.kzVault)))await pg.addScriptTag({url:"/evm-vault.js?v=8"});await pg.waitForTimeout(1000);
const r=await pg.evaluate(async()=>{const v=await new Promise(ok=>{let n=0;const t=setInterval(()=>{if(window.kzVault||n++>40){clearInterval(t);ok(window.kzVault)}},250)});if(!v)return "no kzVault";const L=await v.morphoVaults();return L.filter(x=>x.pr==="Kosmara").map(x=>JSON.stringify({n:x.name,apy:x.apy,tvl:x.tvl}))});
console.log("KZ",JSON.stringify(r));console.log("ERRS",errs.slice(0,3).join("|"));await b.close();
