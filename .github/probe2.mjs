import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#pools");await pg.waitForTimeout(30000);
const L=await pg.evaluate(()=>({crv:Object.values(S.pools).filter(p=>p.pr==="Curve"&&p.net).slice(0,3).map(p=>[p.k,p.A.s+"/"+p.B.s]),v4:Object.values(S.pools).filter(p=>p.net&&p.pr==="Uniswap"&&String(p.id).length===66).slice(0,3).map(p=>[p.k,p.A.s+"/"+p.B.s]),bal:Object.values(S.pools).filter(p=>p.pr==="Balancer").length}));
log("LIST",JSON.stringify(L));
for(const [k,n] of L.crv.slice(0,2)){await pg.evaluate(k=>{S.sel=k;rPs()},k);await pg.waitForTimeout(12000);
 await pg.evaluate(()=>{const i=document.getElementById("lmamt");if(i){i.value="100";i.dispatchEvent(new Event("input",{bubbles:true}))}});await pg.waitForTimeout(5000);
 log("CRV",n,(await pg.evaluate(()=>$("ps").innerText)).replace(/\n+/g," ¦ ").slice(0,700));await shot("crv");await pg.evaluate(()=>{S.sel="";rPs()})}
for(const [k,n] of L.v4.slice(0,3)){await pg.evaluate(k=>{S.sel=k;rPs()},k);await pg.waitForTimeout(20000);
 log("V4",n,(await pg.evaluate(()=>$("ps").innerText)).replace(/\n+/g," ¦ ").slice(0,600),await pg.evaluate(()=>document.querySelectorAll("#ecsvg rect").length));await pg.evaluate(()=>{S.sel="";rPs()})}
await br.close();
