import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace("window.kzOK=true;","window.__h={setLang,rLot};window.kzOK=true;"));
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html");await pg.waitForTimeout(4000);
for(const L of ["fr","de","ja","en"]){
 await pg.evaluate(async(L)=>{await __h.setLang(L)},L);await pg.waitForTimeout(500);
 const r=await pg.evaluate(()=>{const d=document.createElement("div");d.id="tst";d.innerHTML='<p>No tienes saldo suficiente.</p><p>Cargando tokens de Base…</p><p>Paso 1 de 2: firma el cambio de 0,5 SOL</p><p>Necesitas un poco de ETH para el gas. Se cambia un poco de SOL</p><p><b>Sin cuentas ni datos personales.</b> Kosmara no te pide email, nombre ni registro.</p>';document.body.appendChild(d);return new Promise(ok=>setTimeout(()=>{const t=d.innerText;d.remove();ok(t)},300))});
 log(L+":",r.replace(/\n+/g," | "));
}
await pg.evaluate(async()=>{await __h.setLang("ja");location.hash="#vault";S.vf="loop";__h.rLot()});await pg.waitForTimeout(12000);
log("loops ja:",(await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText)).replace(/\s+/g," ").slice(150,600));
await br.close();
