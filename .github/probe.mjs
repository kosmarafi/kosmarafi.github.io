import { chromium } from "playwright";
const b=await chromium.launch();
for(const [w,h,tag] of [[390,844,"m"],[1280,800,"d"]]){
const pg=await (await b.newContext({viewport:{width:w,height:h},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#lottery",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(14000);
console.log("INFO"+tag,await pg.evaluate(()=>{const e=document.getElementById("lotInfo");return e?e.innerText.slice(0,500).replace(/\n+/g," | "):"none"}));
await pg.evaluate(()=>{const r=document.querySelector('#lotMain [data-pool]');if(r)r.click()});await pg.waitForTimeout(2500);
await pg.evaluate(()=>{const r=document.querySelector('[data-vpk]');if(r)r.click()});await pg.waitForTimeout(800);
const shot=(await pg.screenshot()).toString("base64");shot.match(/.{1,60000}/g).forEach((c,i)=>console.log("IMG "+tag+" "+i+" "+c));
console.log("ERRS"+tag,errs.slice(0,3).join("|"));}
await b.close();
// r
