import fs from "fs";import { chromium } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844}});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
await pg.fill("#wadr","6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj");await pg.click("[data-wgo]");await pg.waitForTimeout(14000);
await pg.evaluate(()=>document.getElementById("pfTot").scrollIntoView());await pg.waitForTimeout(300);
const b=(await (await pg.$("#pfTot")).screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG","t",i,b.slice(i*60000,(i+1)*60000));
await br.close();
