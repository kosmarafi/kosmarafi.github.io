import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot({fullPage:false})).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(8000);
await pg.evaluate(()=>{const b=document.querySelector("#bConn");b&&b.click()});await pg.waitForTimeout(800);
const w=await pg.$("#wadr");log("WADR",!!w);if(w){await pg.fill("#wadr","6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj");await pg.evaluate(()=>document.querySelector("[data-wgo]").click())}
await pg.waitForTimeout(30000);
await pg.evaluate(()=>{const b=document.querySelector("[data-hopen]");b&&b.click()});await pg.waitForTimeout(45000);
const H=await pg.evaluate(()=>{const e=document.getElementById("pfHist");return e?e.innerText:"NOHIST"});
log("HIST",H.replace(/\n+/g," ¦ ").slice(0,3500));
const O=await pg.evaluate(()=>{const e=document.getElementById("pfList");return e?e.innerText:"NOLIST"});
log("OPEN",O.replace(/\n+/g," ¦ ").slice(0,2500));
await pg.evaluate(()=>{const e=document.querySelector("#pfHist .pos");e&&e.scrollIntoView()});await pg.waitForTimeout(800);await shot("sum");
await pg.evaluate(()=>{const e=document.querySelectorAll("#pfHist .pos");e[2]&&e[2].scrollIntoView()});await pg.waitForTimeout(800);await shot("card");
await br.close();
