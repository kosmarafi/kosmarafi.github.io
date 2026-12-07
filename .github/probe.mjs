import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.addInitScript(()=>{localStorage.setItem("kz_wl",JSON.stringify([{a:"8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",t:"sol"},{a:"0x176f3dab24a159341c0509bb36b833e7fdd0a132",t:"evm"}]));localStorage.setItem("kz_wsel",JSON.stringify({s:"8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",e:"0x176f3dab24a159341c0509bb36b833e7fdd0a132"}))});
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
await pg.evaluate(()=>document.querySelector('[data-pft="vault"]').click());
for(const t of [8000,12000]){await pg.waitForTimeout(t);console.log("VAULT",await pg.evaluate(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,2500)))}
console.log("ERRS",JSON.stringify(errs));await b.close();
