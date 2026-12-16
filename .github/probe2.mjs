import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();
const V=new Set();pg.on("pageerror",e=>log("PAGEERR",e.message));pg.on("console",m=>{const t=m.text();if(/Content Security Policy|Refused|integrity/i.test(t)){V.add(t.slice(0,250))}});
await pg.addInitScript(()=>{document.addEventListener("securitypolicyviolation",e=>console.log("Refused CSPV "+e.violatedDirective+" "+e.blockedURI))});
await pg.goto("http://127.0.0.1:8080/_t.html#pools");await pg.waitForTimeout(20000);
log("POOLS",await pg.evaluate(()=>Object.keys(S.pools).length), await pg.evaluate(()=>typeof solanaWeb3));
// open orca, raydium, meteora, evm, curve
for(const pr of ["Orca","Raydium","Meteora"]){const k=await pg.evaluate(pr=>{const L=Object.values(S.pools).filter(p=>p.pr===pr&&!p.net).sort((a,b)=>b.tvl-a.tvl);return L[0]&&L[0].k},pr);if(!k)continue;await pg.evaluate(k=>{S.sel=k;rPs()},k);await pg.waitForTimeout(9000);await pg.evaluate(()=>{S.sel="";rPs()})}
for(const pr of ["Uniswap","Curve"]){const k=await pg.evaluate(pr=>{const L=Object.values(S.pools).filter(p=>p.pr===pr&&p.net);return L[0]&&L[0].k},pr);if(!k)continue;await pg.evaluate(k=>{S.sel=k;rPs()},k);await pg.waitForTimeout(9000);await pg.evaluate(()=>{S.sel="";rPs()})}
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
const w=await pg.$("#wadr");if(w){await pg.fill("#wadr","6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj");await pg.evaluate(()=>document.querySelector("[data-wgo]").click())}
await pg.waitForTimeout(20000);
await pg.goto("http://127.0.0.1:8080/_t.html#lottery");await pg.waitForTimeout(10000);
await pg.goto("http://127.0.0.1:8080/_t.html#borrow");await pg.waitForTimeout(10000);
await pg.goto("http://127.0.0.1:8080/_t.html#swap");await pg.waitForTimeout(8000);
log("XJ",await pg.evaluate(async()=>{try{await xjLoad();return typeof ExcelJS}catch(e){return "ERR "+e.message}}));
log("SDK",await pg.evaluate(()=>[!!window.kzSdk,!!window.kzEvmPos,!!(window.kzMet&&kzMet.ready),!!(window.kzRay&&kzRay.ready)].join(",")));
log("VIOL",JSON.stringify([...V]));
await br.close();
