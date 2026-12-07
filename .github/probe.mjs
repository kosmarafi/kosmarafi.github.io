import { chromium } from "playwright";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES"});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));pg.on("console",m=>{if(m.type()==="error")errs.push("C:"+m.text().slice(0,200))});
await ctx.route(/helius|rpc/i,r=>r.continue({headers:{...r.request().headers(),origin:"https://kosmarafi.github.io",referer:"https://kosmarafi.github.io/"}}));
const SO="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
for(const net of ["all","evm"]){
await pg.addInitScript(([SO,net])=>{localStorage.setItem("kz_wl",JSON.stringify([{a:SO,t:"sol"},{a:"0x176f3dab24a159341c0509bb36b833e7fdd0a132",t:"evm"}]));localStorage.setItem("kz_wsel",JSON.stringify({s:SO,e:"0x176f3dab24a159341c0509bb36b833e7fdd0a132"}));localStorage.setItem("kz_pfnet",net)},[SO,net]);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(8000);
await pg.evaluate(()=>document.querySelector('[data-pft="liq"]').click());await pg.waitForTimeout(15000);
console.log("POS",net,await pg.evaluate(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,700)));}
console.log("ERRS",JSON.stringify(errs.slice(0,8)));await b.close();
