import fs from "fs";import { chromium, devices } from "playwright";import { execSync } from "child_process";
const log=(...a)=>console.log(...a);
fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace("async function loadHist(){","window.__h={loadHist:function(){return loadHist()},showHist:function(){return showHist()},hFifo:function(){return hFifo()},hFTabs:function(r){return hFTabs(r)},hTxs:function(){return hTxs()},dlXlsx:function(){return dlXlsx()},dlCsv:function(){return dlCsv()},iso:function(t){return iso(t)}};\nasync function loadHist(){"));
// wallet de Ethereum activa: alguien que acaba de usar el router de Uniswap (datos públicos de Blockscout)
let cands=[];for(const R of ["0x3fc91a3afd70395cd496c647d5a6cc9d4b2b7fad","0x66a9893cc07d91d95644aedd05d03f95e1dba8af"]){try{const ur=await (await fetch("https://eth.blockscout.com/api/v2/addresses/"+R+"/transactions")).json();cands=cands.concat((ur.items||[]).filter(t=>t.to&&t.to.hash&&t.to.hash.toLowerCase()===R&&t.status==="ok").map(t=>t.from.hash))}catch(e){log("bs err",e.message)}}
cands=[...new Set(cands)];log("eth candidates",cands.slice(0,5).join(","));
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES",acceptDownloads:true});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
pg.on("requestfailed",r=>{if(/llama|frankfurter|blockscout/.test(r.url()))log("REQFAIL",r.url().slice(0,100),r.failure()&&r.failure().errorText)});
await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
const test=async(addr,label)=>{const out=await pg.evaluate(async([addr,label])=>{const M=[],H=window.__h,loadHist=H.loadHist,showHist=H.showHist,hFifo=H.hFifo,hFTabs=H.hFTabs,hTxs=H.hTxs,iso=H.iso;
  S.hp="30d";$("addr").value=addr;await loadHist();M.push(label+" status: "+$("hst").textContent);if(!S.rows||!S.rows.length)return M;
  S.hn=40;showHist();$("hfifo").checked=true;
  try{const t0=Date.now();const r=await hFifo();const FT=hFTabs(r);M.push("fifo ms="+(Date.now()-t0)+" rows="+S.rows.length+" txs="+hTxs().length+" D="+r.D.length+" A="+r.A.length+" V="+r.V.length);
   M.push("resumen: "+FT.R.r.map(x=>x.join("=")).join(" | "));M.push("por activo: "+FT.B.r.slice(0,6).map(x=>x.join("/")).join(" | "));
   r.D.slice(0,10).forEach(d=>M.push(" D "+iso(d.ts)+" "+d.tipo+" "+d.q.toFixed(6)+" "+d.act+" por "+d.por+" vt="+d.vt.toFixed(2)+" va="+d.va.toFixed(2)+" g="+d.g.toFixed(2)+" h="+d.h.slice(0,10)));
   r.D.slice(0,3).forEach(d0=>{const L=S.rows.filter(x=>x.h===d0.h);M.push(" filas "+d0.h.slice(0,10)+": "+L.map(x=>(+x.imp).toFixed(6)+" "+x.act+"["+x.ty+"]"+(x.nft?"(nft)":"")).join(", "))});
   r.V.slice(0,4).forEach(v=>M.push(" V "+v.tipo+" "+v.act+" "+String(v.nota).slice(0,90)));
   const chk=r.D.reduce((s,d)=>s+d.g,0)-(r.D.reduce((s,d)=>s+d.vt,0)-r.D.reduce((s,d)=>s+d.va,0));M.push("cuadre g=vt-va: "+chk.toFixed(9));
   M.push("disposiciones sin valor: "+r.D.filter(d=>!(d.vt>0)).length+" · internas ETH: "+S.rows.filter(x=>x.ty==="interna").length);
  }catch(e){M.push("ERR "+e.message)}
  return M},[addr,label]);out.forEach(x=>log(x))};
for(const c of cands.slice(0,8)){const n=await pg.evaluate(async a=>{const H=window.__h;S.hp="30d";$("addr").value=a;await H.loadHist();return (S.rows||[]).length},c);log("cand",c,"rows",n);if(n>=8&&n<1500){await test(c,"ETH "+c);const d=await pg.evaluate(async()=>{const r=await window.__h.hFifo();return r.D.length});if(d>=3)break}}
try{const [dl]=await Promise.all([pg.waitForEvent("download",{timeout:90000}),pg.evaluate(()=>window.__h.dlXlsx())]);await dl.saveAs("/tmp/fifo.xlsx");log("xlsx saved");
 try{execSync("pip3 install -q openpyxl 2>/dev/null || pip3 install -q --break-system-packages openpyxl")}catch(e){}
 log(execSync(`python3 -c "
import openpyxl;wb=openpyxl.load_workbook('/tmp/fifo.xlsx');print('sheets',wb.sheetnames)
for n in wb.sheetnames:
  ws=wb[n];print('==',n,ws.max_row,'x',ws.max_column)
  for row in ws.iter_rows(min_row=1,max_row=7,values_only=True):print('  ',[str(c)[:22] if c is not None else '' for c in row][:11])
"`).toString())}catch(e){log("XLSX ERR",e.message)}
try{const [dl]=await Promise.all([pg.waitForEvent("download",{timeout:60000}),pg.evaluate(()=>window.__h.dlCsv())]);await dl.saveAs("/tmp/fifo.csv");const c=fs.readFileSync("/tmp/fifo.csv","utf8");log("csv lines",c.split("\n").length,"secciones",["RESUMEN FIFO","VENTAS Y PERMUTAS","REVISAR"].map(s=>c.includes(s)).join(","))}catch(e){log("CSV ERR",e.message)}
await br.close();
