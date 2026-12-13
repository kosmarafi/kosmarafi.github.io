import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844},locale:"es-ES"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#home");await pg.waitForTimeout(4000);await pg.evaluate(()=>scrollTo(0,document.body.scrollHeight));await pg.waitForTimeout(400);
await pg.click('[data-fgo="m:lang"]');await pg.waitForTimeout(800);log("TOP",(await pg.locator("#lgl").innerText()).replace(/\n/g," | "));await shot(pg,"t");
await pg.fill("#lgq","pol");await pg.waitForTimeout(300);const t=Date.now();await pg.click('[data-lang="pl"]');
await pg.waitForFunction(()=>/Połącz|portfel/i.test(document.body.innerText),null,{timeout:30000}).catch(()=>{});log("PL ms",Date.now()-t,(await pg.locator("body").innerText()).slice(0,200).replace(/\n/g," | "));
await pg.fill("#lgq","");await pg.waitForTimeout(300);await pg.click('[data-lang="it"]');await pg.waitForTimeout(2500);log("IT",(await pg.locator("body").innerText()).slice(0,400).replace(/\n/g," | "));
await br.close();
