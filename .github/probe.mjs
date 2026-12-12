import { chromium } from "playwright";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES"});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));pg.on("console",m=>{if(/XUERR/.test(m.text()))console.log("CONS",m.text().slice(0,600))});
await ctx.route(/helius|rpc/i,r=>r.continue({headers:{...r.request().headers(),origin:"https://kosmarafi.github.io"}}));
await pg.addInitScript(()=>{localStorage.setItem("kz_wl",JSON.stringify([{a:"8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",t:"sol"},{a:"0x176f3dab24a159341c0509bb36b833e7fdd0a132",t:"evm"}]));localStorage.setItem("kz_wsel",JSON.stringify({s:"8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",e:"0x176f3dab24a159341c0509bb36b833e7fdd0a132"}))});
await pg.goto("http://127.0.0.1:8080/#swap",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(4000);
await pg.evaluate(()=>document.querySelector('[data-sm="x"]').click());await pg.waitForTimeout(5000);
const T=async()=>pg.evaluate(()=>document.getElementById("swap").innerText.replace(/\n+/g," | ").slice(0,700));
console.log("SWAP",await T());
// abrir selector "to", elegir Arbitrum y buscar PEPE/ARB
await pg.evaluate(()=>document.querySelector('[data-xp="to"]').click());await pg.waitForTimeout(800);
console.log("CHAINS",await pg.evaluate(()=>[...document.querySelectorAll("#xpk [data-xpc]")].map(b=>b.innerText).join(",")));
await pg.evaluate(()=>document.querySelector('#xpk [data-xpc="42161"]').click());await pg.waitForTimeout(9000);
await pg.fill("#xpq","ARB");await pg.waitForTimeout(400);
console.log("ARBLIST",await pg.evaluate(()=>document.querySelector("#xpk .tkp-l").innerText.replace(/\n+/g," | ").slice(0,300)));
const j=(await pg.screenshot({type:"jpeg",quality:55})).toString("base64");j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG v "+i+" "+c));
await pg.evaluate(()=>{const b=document.querySelector("#xpk [data-xpi]");b&&b.click()});await pg.waitForTimeout(600);
await pg.fill("#xamt","1");await pg.evaluate(()=>document.querySelector('[data-act="xquote"]').click());await pg.waitForTimeout(15000);
console.log("Q1",await T());
// ahora a BTC (solo THORChain)
await pg.evaluate(()=>document.querySelector('[data-xp="to"]').click());await pg.waitForTimeout(500);await pg.evaluate(()=>document.querySelector('#xpk [data-xpc="BTC"]').click());await pg.waitForTimeout(500);
console.log("BTCLIST",await pg.evaluate(()=>document.querySelector("#xpk .tkp-l").innerText.replace(/\n+/g," | ").slice(0,200)));
await pg.evaluate(()=>{const b=document.querySelector("#xpk [data-xpi]");b&&b.click()});await pg.waitForTimeout(600);
await pg.fill("#xdest","bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh");await pg.fill("#xamt","1");await pg.evaluate(()=>document.querySelector('[data-act="xquote"]').click());await pg.waitForTimeout(15000);
console.log("Q2",await T());
console.log("ERRS",JSON.stringify(errs));await b.close();
// r
