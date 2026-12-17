import fs from "fs";import { chromium, devices } from "playwright";import { execSync } from "child_process";
const log=(...a)=>console.log(...a);
fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace("async function loadHist(){","window.__h={loadHist:function(){return loadHist()},showHist:function(){return showHist()},dlPdf:function(){return dlPdf()}};\nasync function loadHist(){"));
const br=await chromium.launch();const pg=await (await br.newContext({...devices["Pixel 7"],locale:"es-ES",acceptDownloads:true})).newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
await pg.evaluate(async()=>{const H=window.__h;S.hp="30d";$("addr").value="0x2762B1DE89fA70705Fb9911De6121c7B261894F0";await H.loadHist();S.hn=30;H.showHist();$("hfifo").checked=true});
const t0=Date.now();const [dl]=await Promise.all([pg.waitForEvent("download",{timeout:90000}),pg.click('[data-act="pdf"]')]);await dl.saveAs("/tmp/m.pdf");log("PDF",dl.suggestedFilename(),fs.statSync("/tmp/m.pdf").size,"bytes",Date.now()-t0,"ms");
log("toast/status",await pg.evaluate(()=>$("hst").textContent.slice(0,80)));
try{execSync("pip3 install -q pypdf 2>/dev/null || pip3 install -q --break-system-packages pypdf");log(execSync(`python3 -c "
from pypdf import PdfReader;r=PdfReader('/tmp/m.pdf');print('pages',len(r.pages));t=' '.join(p.extract_text() for p in r.pages)
for k in ['Movimientos','Resumen FIFO','Por activo','Ventas y permutas','Entradas y traspasos','Revisar','Lo que queda','Ganancias','€']:print(k, k in t)
print(t[:600])
"`).toString())}catch(e){log("PY ERR",e.message)}
await br.close();
