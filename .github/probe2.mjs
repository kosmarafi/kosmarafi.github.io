import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#borrow");await pg.waitForTimeout(9000);
for(const [k,v] of [["want","all"],["col","all"]]){await pg.click('[data-bf="'+k+'"]');await pg.waitForTimeout(400);await pg.click('[data-bfo="'+k+'|'+v+'"]');await pg.waitForTimeout(400)}
log("ALL",(await pg.locator("#brCmp").innerText()).slice(0,700).replace(/\n/g," | "));await pg.evaluate(()=>document.getElementById("brCmp").scrollIntoView());await shot(pg,"a");
await pg.click('[data-bf="col"]');await pg.waitForTimeout(400);await pg.click('[data-bfo="col|BTC"]');await pg.waitForTimeout(400);log("BTC",(await pg.locator("#brCmp .plist").innerText()).slice(0,400).replace(/\n/g," | "));await br.close();
