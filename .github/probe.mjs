import { chromium } from "playwright";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES"});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
for(const u of ["https://api.orca.so/v2/solana/pools/search?q=NVDAx&limit=50","https://api-v3.raydium.io/pools/info/mint?mint1=ANTBTZQ1EUuTxUs3tfeampxdqTWPHmwyJmcWj4xoAyNe&poolType=all&poolSortField=default&sortType=desc&pageSize=50&page=1","https://dlmm.datapi.meteora.ag/pools?page=1&page_size=100&sort_by=volume_24h:desc&filter_by="+encodeURIComponent("is_blacklisted=false && tvl>=20000")+"&query=SPCXx"]){try{const r=await fetch(u);const t=await r.text();console.log("API",r.status,u.slice(0,60),t.length,t.slice(0,300))}catch(e){console.log("APIERR",u,e.message)}}
await pg.goto("http://127.0.0.1:8080/#pools",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
await pg.evaluate(()=>document.querySelector('[data-chip="xst"]').click());await pg.waitForTimeout(9000);
console.log("XST",await pg.evaluate(()=>[...document.querySelectorAll("#plist .prow")].map(r=>r.innerText.replace(/\n+/g," ")).slice(0,25).join(" || ")));
await pg.evaluate(()=>{const m=document.querySelector("[data-more]");if(m)m.click()});await pg.waitForTimeout(500);
console.log("STAT",await pg.evaluate(()=>(document.querySelector(".stat")||{}).innerText));
const shot=(await pg.screenshot()).toString("base64");const ch=shot.match(/.{1,60000}/g);ch.forEach((c,i)=>console.log("IMG 1 "+i+" "+c));
await pg.evaluate(()=>document.querySelector('[data-chip="rwa"]').click());await pg.waitForTimeout(7000);
console.log("RWA",await pg.evaluate(()=>[...document.querySelectorAll("#plist .prow")].map(r=>r.innerText.replace(/\n+/g," ")).slice(0,15).join(" || ")));
console.log("ERRS",errs.slice(0,5).join(" | "));await b.close();
