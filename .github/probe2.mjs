import fs from "fs";import { chromium } from "playwright";
const log=(...a)=>console.log(...a);
let s=fs.readFileSync("index.html","utf8");
s=s.replace("function rBr(){","window._br=function(){return {BR:BR,rBrCmp:rBrCmp,jlOpen:jlOpen}};function rBr(){");
fs.writeFileSync("_t.html",s);
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844}});pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#borrow");await pg.waitForTimeout(15000);
for(const pf of ["Morpho","Compound","Spark","Jupiter"]){await pg.evaluate(pf=>{const K=window._br();K.BR.pf=pf;K.BR.want="all";K.BR.col="all";K.rBrCmp()},pf);await pg.waitForTimeout(800);
 const n=await pg.evaluate(()=>[...document.querySelectorAll("#brCmp [data-brgo]")].map(x=>x.innerText.replace(/\s+/g," ")).slice(0,4));log("ROWS",pf,JSON.stringify(n))}
await pg.evaluate(()=>{const K=window._br();K.BR.pf="Morpho";K.rBrCmp()});await pg.waitForTimeout(500);
await pg.evaluate(()=>document.querySelector("#brCmp").scrollIntoView());await shot("list");
await pg.evaluate(()=>{const x=document.querySelector("#brCmp [data-brgo]");x&&x.click()});await pg.waitForTimeout(3000);await shot("morpho");
log("CMPERR",await pg.evaluate(()=>window._br().BR.cmpErr));
await pg.evaluate(()=>{const x=document.querySelector('[data-act="closeps"]');x&&x.click();const K=window._br();K.BR.pf="Jupiter";K.rBrCmp()});await pg.waitForTimeout(500);
await pg.evaluate(()=>{const x=document.querySelector("#brCmp [data-brgo]");x&&x.click()});await pg.waitForTimeout(2000);await pg.fill("#jlba","100").catch(e=>log("E",e.message));await pg.fill("#jlca","5").catch(e=>log("E",e.message));await pg.waitForTimeout(500);await shot("jl");
await br.close();
