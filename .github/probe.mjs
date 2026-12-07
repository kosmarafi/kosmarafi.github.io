import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
const E="0xc91fc9dd7f1bb6ec429eddb577b9ace6236b2147";
await pg.addInitScript(E=>{localStorage.setItem("kz_wl",JSON.stringify([{a:E,t:"evm"}]));localStorage.setItem("kz_wsel",JSON.stringify({s:"",e:E}))},E);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(12000);
await pg.evaluate(()=>document.querySelector('[data-pft="vault"]').click());await pg.waitForTimeout(3000);
const t=await pg.evaluate(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | "));const i=t.indexOf("préstamo");console.log("VAULT",t.slice(i-20,i+400));
console.log("ERRS",JSON.stringify(errs));await b.close();
