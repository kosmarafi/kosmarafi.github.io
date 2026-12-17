import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace("async function loadHist(){","window.__h={loadHist:function(){return loadHist()},showHist:function(){return showHist()},dlPdf:function(){return dlPdf()},dlXlsx:function(){return dlXlsx()},dlCsv:function(){return dlCsv()}};\nasync function loadHist(){"));
const br=await chromium.launch();
const setup=async(pg)=>{await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);await pg.evaluate(async()=>{const H=window.__h;S.hp="30d";$("addr").value="0x2762B1DE89fA70705Fb9911De6121c7B261894F0";await H.loadHist();S.hn=10;H.showHist();$("hfifo").checked=true})};
// 1) navegador normal: descarga
let pg=await (await br.newContext({...devices["Pixel 7"],locale:"es-ES",acceptDownloads:true})).newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));await setup(pg);
for(const f of ["dlPdf","dlXlsx","dlCsv"]){const [dl]=await Promise.all([pg.waitForEvent("download",{timeout:90000}),pg.evaluate(f=>window.__h[f](),f)]);log("normal",f,dl.suggestedFilename())}
// 2) dentro de una wallet con Compartir
pg=await (await br.newContext({...devices["Pixel 7"],locale:"es-ES"})).newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.addInitScript(()=>{window.phantom={solana:{isPhantom:true}};window.__shared=[];navigator.canShare=()=>true;navigator.share=async o=>{window.__shared.push(o.files.map(f=>f.name+" "+f.size+"B "+f.type).join(","))}});await setup(pg);
for(const f of ["dlPdf","dlXlsx","dlCsv"])await pg.evaluate(f=>window.__h[f](),f);log("wallet+share",JSON.stringify(await pg.evaluate(()=>window.__shared)));
// 3) dentro de una wallet sin Compartir: aviso
pg=await (await br.newContext({...devices["Pixel 7"],locale:"es-ES"})).newPage();await pg.addInitScript(()=>{window.phantom={};navigator.canShare=undefined;navigator.share=undefined});await setup(pg);
await pg.evaluate(()=>window.__h.dlPdf());log("wallet sin share:",await pg.evaluate(()=>{const e=document.getElementById("savehelp");return e&&!e.hidden?e.textContent.replace(/\s+/g," ").slice(0,160):"(sin aviso)"}));
// 4) Compartir rechazado por tardar (NotAllowedError) → botón Compartir
pg=await (await br.newContext({...devices["Pixel 7"],locale:"es-ES"})).newPage();await pg.addInitScript(()=>{window.phantom={};window.__n=0;window.__ok=[];navigator.canShare=()=>true;navigator.share=async o=>{if(window.__n++===0){const e=new Error("x");e.name="NotAllowedError";throw e}window.__ok.push(o.files[0].name)}});await setup(pg);
await pg.evaluate(()=>window.__h.dlPdf());log("tarde:",await pg.evaluate(()=>{const e=document.getElementById("savehelp");return e&&!e.hidden?e.textContent.replace(/\s+/g," ").slice(0,90):"(nada)"}));
await pg.click('[data-act="saveshare"]');await pg.waitForTimeout(500);log("tras botón:",JSON.stringify(await pg.evaluate(()=>[window.__ok,document.getElementById("savehelp").hidden])));
await br.close();
