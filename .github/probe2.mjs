import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8"));
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html#vault");await pg.waitForTimeout(15000);
await pg.evaluate(()=>{S.vf="Fluid";rLot()});await pg.waitForTimeout(1500);
log("list:",(await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText)).replace(/\s+/g," ").slice(250,900));
await pg.evaluate(()=>{const r=document.querySelector('[data-view="lottery"] [data-pool^="vt:"]');r&&r.click()});await pg.waitForTimeout(2500);
log("sheet:",(await pg.textContent("#ps")).replace(/\s+/g," ").slice(0,500));
await br.close();
