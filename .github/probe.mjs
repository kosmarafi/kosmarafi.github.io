import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
for(const t of [6000,14000]){await pg.waitForTimeout(t);console.log("TICK",t,await pg.evaluate(()=>{const b=[...document.querySelectorAll("#hTick .tick-in > button")];return b.slice(0,b.length/4).map(x=>x.innerText.replace(/\n+/g," ")).join(" | ")}))}
console.log("BTN",await pg.evaluate(()=>document.querySelector(".hz-alt").innerText));console.log("ERRS",JSON.stringify(errs));await b.close();
// r
// r
