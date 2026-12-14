import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#borrow");await pg.waitForTimeout(9000);await pg.evaluate(()=>document.getElementById("brCmp").scrollIntoView());await pg.waitForTimeout(300);await shot(pg,"a");
log("NETS",await pg.evaluate(()=>[...document.querySelectorAll("[data-brnet]")].map(b=>b.getAttribute("data-brnet")+"="+b.textContent).join(" | ")));
await pg.click('[data-brnet="Base"]');await pg.waitForTimeout(500);log("BASE",(await pg.locator("#brCmp .plist").innerText()).slice(0,400).replace(/\n/g," | "));await shot(pg,"b");await br.close();
