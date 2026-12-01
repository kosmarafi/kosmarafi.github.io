import { chromium } from "playwright";
import fs from "fs";
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844},locale:"es-ES"});const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.route(/helius|solana/,async r=>{const h=Object.assign({},r.request().headers(),{origin:"https://kosmarafi.github.io",referer:"https://kosmarafi.github.io/"});const res=await fetch(r.request().url(),{method:r.request().method(),headers:h,body:r.request().postData()});const body=await res.text();if(!res.ok)console.log("RPC",res.status,r.request().url().replace(/api-key=[^&]*/,"KEY").slice(0,90),body.slice(0,120));r.fulfill({status:res.status,headers:{"content-type":"application/json","access-control-allow-origin":"*"},body})});
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
const ev=(f,a)=>pg.evaluate(f,a);
const st=async()=>ev(()=>document.getElementById("hst").textContent+" | filas tabla: "+document.querySelectorAll("#hres tr").length);
const wait=async()=>{for(let i=0;i<200;i++){await pg.waitForTimeout(2000);const t=await ev(()=>document.getElementById("hst").textContent);if(/filas|No se pudo|no parece/.test(t))return}};
await ev(()=>document.getElementById("movimientos").scrollIntoView());await pg.waitForTimeout(500);await pg.screenshot({path:"shots/m1.png"});
await pg.fill("#addr","8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21");
await ev(()=>document.querySelector('[data-hp="30d"]').click());await pg.waitForTimeout(300);
await ev(()=>document.querySelector('[data-act="load"]').click());await wait();console.log("SOL 7d",await st());
await ev(()=>document.querySelector('[data-hp="365d"]').click());await wait();console.log("SOL 365d",await st());
await ev(()=>document.querySelector('[data-hp="c"]').click());await pg.waitForTimeout(300);
await pg.fill("#hf","2026-11-20");await pg.fill("#ht","2026-11-25");await pg.screenshot({path:"shots/m2.png"});
await ev(()=>document.querySelector('[data-act="happly"]').click());await wait();console.log("SOL custom",await st());
const fechas=await ev(()=>[...document.querySelectorAll("#hres tr td:first-child")].map(x=>x.textContent));console.log("FECHAS",fechas[0],"…",fechas[fechas.length-1]);
/*eth*/await pg.fill("#addr","0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045");await ev(()=>document.querySelector('[data-hp="30d"]').click());await pg.waitForTimeout(200);
await ev(()=>document.querySelector('[data-act="load"]').click());await wait();console.log("ETH 30d",await st());
const f2=await ev(()=>[...document.querySelectorAll("#hres tr td:first-child")].map(x=>x.textContent));console.log("FECHAS ETH",f2[0],"…",f2[f2.length-1]);
await ev(()=>document.getElementById("movimientos").scrollIntoView());await pg.waitForTimeout(400);await pg.screenshot({path:"shots/m3.png"});
console.log("ERRS",JSON.stringify(errs));
for(const f of fs.readdirSync("shots")){const p2=await b.newPage();await p2.goto("file://"+process.cwd()+"/shots/"+f);const j=(await p2.screenshot({type:"jpeg",quality:55})).toString("base64");await p2.close();j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG "+f+" "+i+" "+c))}
await b.close();
// r
