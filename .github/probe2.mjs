import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#borrow");await pg.waitForTimeout(9000);await pg.evaluate(()=>document.getElementById("brCmp").scrollIntoView());await pg.waitForTimeout(300);await shot(pg,"a");
await pg.click('[data-bf="net"]');await pg.waitForTimeout(600);await shot(pg,"b");await pg.click('[data-bfo="net|Base"]');await pg.waitForTimeout(600);
log("LIST",(await pg.locator("#brCmp").innerText()).slice(0,600).replace(/\n/g," | "));await pg.evaluate(()=>document.getElementById("brCmp").scrollIntoView());await shot(pg,"c");
const d=await br.newPage({viewport:{width:1280,height:900}});await d.goto("http://127.0.0.1:8080/#borrow");await d.waitForTimeout(9000);await d.evaluate(()=>document.getElementById("brCmp").scrollIntoView());await shot(d,"d");await br.close();
