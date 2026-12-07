import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
const E="0xc91fc9dd7f1bb6ec429eddb577b9ace6236b2147";
await pg.addInitScript(E=>{localStorage.setItem("kz_wl",JSON.stringify([{a:E,t:"evm"}]));localStorage.setItem("kz_wsel",JSON.stringify({s:"",e:E}))},E);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
await pg.evaluate(()=>document.querySelector('[data-pft="vault"]').click());await pg.waitForTimeout(15000);
console.log("VAULT",await pg.evaluate(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,2500)));
await pg.screenshot({path:"s.png"});const j=(await pg.screenshot({type:"jpeg",quality:50})).toString("base64");j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG v "+i+" "+c));
console.log("ERRS",JSON.stringify(errs));await b.close();
// r
