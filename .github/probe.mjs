import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#lottery",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(15000);
console.log("TXT",await pg.evaluate(()=>{const e=document.getElementById("lotMain");return e?e.innerText.replace(/\n+/g," | "):"none"}));
await pg.evaluate(()=>{const e=document.getElementById("lotMain");if(e)e.scrollIntoView()});await pg.waitForTimeout(500);
const shot=(await pg.screenshot()).toString("base64");shot.match(/.{1,60000}/g).forEach((c,i)=>console.log("IMG 1 "+i+" "+c));
await pg.evaluate(()=>{const r=document.querySelector('#lotMain [data-pool]');if(r)r.click()});await pg.waitForTimeout(3000);
console.log("DEP",await pg.evaluate(()=>{const e=document.getElementById("ps")||document.body;return e.innerText.slice(0,600).replace(/\n+/g," | ")}));
console.log("ERRS",errs.slice(0,3).join("|"));await b.close();
