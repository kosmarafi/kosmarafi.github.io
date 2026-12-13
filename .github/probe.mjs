import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();
for(const [w,h,t] of [[390,844,"m"],[1280,900,"d"]]){const pg=await br.newPage({viewport:{width:w,height:h},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#vault");await pg.waitForTimeout(12000);await pg.click('[data-act="vmore"]');await pg.waitForTimeout(500);
log("N0",t,await pg.locator("#vlist .prow").count(),(await pg.evaluate(()=>document.getElementById("lotInfo").innerHTML)).slice(0,1500));await shot(pg,t+"0");await pg.type("#vq","eth",{delay:80});await pg.waitForTimeout(500);log("N1",t,await pg.locator("#vlist .prow").count(),await pg.evaluate(()=>document.activeElement.id));
await pg.evaluate(()=>document.getElementById("vq").scrollIntoView({block:"start"}));await pg.waitForTimeout(300);await shot(pg,t);await pg.close()}
await br.close();
