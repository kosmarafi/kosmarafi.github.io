import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
for(const t of [8000,15000,25000]){await pg.waitForTimeout(t===8000?8000:t-8000);console.log("TOP",t,await pg.evaluate(()=>document.getElementById("hTop").innerText.replace(/\n+/g," | ")))}
console.log("ERRS",JSON.stringify(errs));await b.close();
