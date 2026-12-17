import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace('location.href="intent://"','window.__ext="intent://"').replace("async function loadHist(){","window.__h={loadHist:function(){return loadHist()},showHist:function(){return showHist()}};\nasync function loadHist(){"));
const br=await chromium.launch();
// A) enlace directo: carga y descarga solo, sin tocar nada
let ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES",acceptDownloads:true}),pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const t0=Date.now();const dlP=pg.waitForEvent("download",{timeout:120000});
await pg.goto("http://127.0.0.1:8080/_t.html?mv=0x2762B1DE89fA70705Fb9911De6121c7B261894F0&mp=30d&mn=10&mfi=1&mx=pdf");
try{const dl=await dlP;log("A descarga automática:",dl.suggestedFilename(),(Date.now()-t0)+"ms","url ahora:",pg.url().replace(/^.*?_t\.html/,""),"fifo casilla:",await pg.evaluate(()=>$("hfifo")&&$("hfifo").checked),"N:",await pg.evaluate(()=>S.hn))}catch(e){log("A ERR",e.message)}
// B) dentro de la wallet sin Compartir: al pulsar PDF abre el navegador externo con el enlace
ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));await pg.addInitScript(()=>{window.phantom={};navigator.canShare=undefined;navigator.share=undefined});
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
await pg.evaluate(async()=>{const H=window.__h;S.hp="30d";$("addr").value="0x2762B1DE89fA70705Fb9911De6121c7B261894F0";await H.loadHist();S.hn=15;H.showHist();$("hfifo").checked=true});
const t1=Date.now();await pg.click('[data-act="pdf"]');log("B tiempo hasta abrir:",(Date.now()-t1)+"ms","ext:",await pg.evaluate(()=>window.__ext));
await pg.waitForTimeout(2200);log("B aviso si no se abrió:",await pg.evaluate(()=>{const e=$("savehelp");return e&&!e.hidden?e.textContent.replace(/\s+/g," ").slice(0,120):"(nada)"}));
await br.close();
