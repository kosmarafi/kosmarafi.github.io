import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);let H=fs.readFileSync("index.html","utf8");
for(const [a,b] of [["async function evSwitch(id){","async function evSwitch(id){if(window.__evSwitch)return window.__evSwitch(id);"],["async function needEvm(){","async function needEvm(){if(window.__needEvm)return window.__needEvm();"],["async function evAtomic(c){","async function evAtomic(c){if(window.__evAtomic)return window.__evAtomic(c);"],["async function evRun(c,txs,r){","async function evRun(c,txs,r){if(window.__evRun)return window.__evRun(c,txs,r);"],["window.kzOK=true;","window.__h={vtWithdraw:vtWithdraw,voGo:voGo,stkAct:stkAct,rewGo:rewGo};window.kzOK=true;"]]){if(!H.includes(a))console.log("MISSING",a);H=H.replace(a,b)}
fs.writeFileSync("_t.html",H);
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.route("**/intents/status/v3**",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({status:"success",txHashes:["0xdest"]})}));
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
await pg.evaluate(async()=>{await vtLoad();
 S.eaddr="0x3154Cf16ccdb4C6d922629664174b904d80F2C35";window.__needEvm=async()=>true;window.__evSwitch=async()=>{};window.__evAtomic=async()=>true;window.__T=[];window.__evRun=async(c,txs,r)=>{window.__T.push({c,txs:txs.map(t=>({to:t.to,lbl:t.lbl,sel:String(t.data).slice(0,10)}))});return "0xabc"}});
const X={pr:"Aave",chain:8453,market:"0xA238Dd80C259a72e81d7e4664a9801593F98d1c5",asset:"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",sym:"USDC",dec:6,raw:"5000000",amt:5,usd:5};
// modal
const p1=pg.evaluate(x=>{const el=document.createElement("div");el.id="wres";document.body.appendChild(el);return __h.vtWithdraw(x,el)},X);
await pg.waitForSelector("#kzvo");log("options:",await pg.$$eval("#kzvo option",o=>o.map(x=>x.textContent).join(" | ")));
await pg.selectOption("#kzvo","sol:11111111111111111111111111111111");await pg.waitForTimeout(300);log("sol addr box visible:",await pg.isVisible("#kzvsw"),"fee:",await pg.textContent("#kzvfee"));
await pg.fill("#kzvsa","8AMfcuQj8vqZq3dg3XPNzVxL9cwNfCGkJgWTqtqohQ21");await pg.waitForTimeout(6000);log("preview:",await pg.textContent("#kzvq"));
await pg.click('.kzc [data-k="1"]');await p1;await pg.waitForTimeout(1500);
log("result:",(await pg.textContent("#wres")).slice(0,200));log("txs:",JSON.stringify(await pg.evaluate(()=>window.__T)));
// same-chain ETH and Arbitrum USDC via voGo
for(const dst of ["8453:0x0000000000000000000000000000000000000000","42161:0xaf88d065e77c8cC2239327C5EDb3A432268e5831"]){
 const r=await pg.evaluate(async([x,d])=>{window.__T=[];const el=document.createElement("div");try{await __h.voGo(x,{pct:50,dst:d,sa:""},el)}catch(e){return "ERR "+e.message}return el.textContent.slice(0,120)+" :: "+JSON.stringify(window.__T)},[X,dst]);log(dst,"->",r)}
// non-atomic path
await pg.evaluate(()=>{window.__evAtomic=async()=>false;let n=0;kzVault.balance=async()=>{n++;return n>1?4990000n:0n}});
log("non-atomic:",await pg.evaluate(async x=>{window.__T=[];const el=document.createElement("div");try{await __h.voGo(x,{pct:100,dst:"8453:0x0000000000000000000000000000000000000000",sa:""},el)}catch(e){return "ERR "+e.message}return el.textContent.slice(0,80)+" :: "+JSON.stringify(window.__T.map(t=>t.txs.map(y=>y.lbl)))},X));
// T2 UI: chart box
await pg.evaluate(x=>{const d=document.createElement("div");d.id="ahx";d.innerHTML=ahBox(Object.assign({},x));document.body.appendChild(d)},X);await pg.waitForTimeout(6000);
log("chart:",(await pg.textContent("#ahx")).slice(0,200),"svg:",await pg.$$eval("#ahx svg polyline",e=>e.length));
await pg.click('#ahx [data-ahd="7"]');await pg.waitForTimeout(5000);log("chart7:",(await pg.textContent("#ahx")).slice(0,160));
// T3 UI: fake staked position card + not staked
const card=await pg.evaluate(()=>{const base={evm:true,chain:"BASE",dex:"Aerodrome",mint:"e8453_aero_1",npm:"0x827922686190790b37229fd06084350e74485b72",tokenId:"1",owner:S.eaddr.toLowerCase(),pair:"WETH/USDC",fee:0.05,symA:"WETH",symB:"USDC",amtA:1,amtB:3000,usd:6000,price:3000,lo:2000,hi:4000,pend:0,gauge:"0x0000000000000000000000000000000000000abc",rewTok:"0x940181a94A35A4569E4529A3CDfB74e38FD98631",rewSym:"AERO",rewPx:1,gaugeLive:true,rewApr:23.5};
 const a=posCard(Object.assign({},base,{staked:true,rewAmt:12.34,rewUsd:12.3,rewRaw:"12340000000000000000"})),b=posCard(Object.assign({},base,{mint:"e8453_aero_2"}));const d=document.createElement("div");d.innerHTML=a+b;document.body.appendChild(d);return d.textContent.replace(/\s+/g," ").slice(0,900)});log("cards:",card);
await br.close();
