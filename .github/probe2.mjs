import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8"));
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES",permissions:["clipboard-read","clipboard-write"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(5000);
const open=()=>pg.evaluate(()=>{S.addr="0x2762B1DE89fA70705Fb9911De6121c7B261894F0";S.mvx="pdf";saveHelp("",false,"pdf")});const vis=()=>pg.evaluate(()=>{const e=document.getElementById("savehelp");return e?getComputedStyle(e).display:"(quitado)"});
await open();log("abierto:",await vis(),"color copiar:",await pg.evaluate(()=>getComputedStyle(document.querySelector('[data-act="savecopy"]')).backgroundColor));await pg.click('[data-act="savecopy"]');await pg.waitForTimeout(300);log("tras copiar:",await vis(),"portapapeles:",(await pg.evaluate(()=>navigator.clipboard.readText())).slice(0,90));
await open();await pg.click('[data-act="saveclose"]');await pg.waitForTimeout(300);log("tras cerrar:",await vis());
await open();await pg.mouse.click(200,100);await pg.waitForTimeout(300);log("tocando fuera:",await vis());
await open();log("se puede reabrir:",await vis());await br.close();
