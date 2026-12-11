import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#vault",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(15000);
const t=await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText.replace(/\n+/g," | "));
console.log("VAULT",t.slice(0,1500));
const chips=await pg.evaluate(()=>[...document.querySelectorAll('[data-view="lottery"] button')].map(b=>b.innerText).filter(x=>/Aave/.test(x)).slice(0,3));console.log("CHIPS",JSON.stringify(chips));
await pg.evaluate(()=>{const b=[...document.querySelectorAll('[data-view="lottery"] button')].find(b=>b.innerText.trim()==="Aave");if(b)b.click()});await pg.waitForTimeout(1500);
const t2=await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText.replace(/\n+/g," | "));const i=t2.indexOf("V4");console.log("AAVE",t2.slice(Math.max(0,i-300),i+900));
console.log("ERRS",JSON.stringify(errs));await b.close();
