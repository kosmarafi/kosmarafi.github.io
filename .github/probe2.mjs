import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
const cnt=async t=>log("ICO",t,await pg.evaluate(()=>{const L=[...document.querySelectorAll(".view.on .ico")];return L.length+" total, sin img: "+L.filter(e=>!e.querySelector("img")).map(e=>e.dataset.s||e.textContent).slice(0,15).join(",")}));
await pg.goto("http://127.0.0.1:8080/#vault");await pg.waitForTimeout(10000);await cnt("vault");await shot(pg,"v");
await pg.click('[data-act="vmore"]').catch(()=>{});await pg.waitForTimeout(1000);for(let y=0;y<30;y++){await pg.mouse.wheel(0,1500);await pg.waitForTimeout(150)}await pg.waitForTimeout(3000);await cnt("vaultall");
await pg.goto("http://127.0.0.1:8080/#borrow");await pg.waitForTimeout(9000);await pg.click('[data-br="more"]').catch(()=>{});await pg.waitForTimeout(3000);await cnt("borrow");
await pg.goto("http://127.0.0.1:8080/#pools");await pg.waitForTimeout(12000);await cnt("pools");await shot(pg,"p");
await br.close();
