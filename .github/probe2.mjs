import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async (t,sel)=>{const e=sel&&await pg.$(sel);const b=(e?await e.screenshot():await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#pools");await pg.waitForTimeout(20000);
const ev=await pg.evaluate(()=>Object.values(S.pools).filter(p=>p.net&&!p.kind&&/^(Uniswap|PancakeSwap|Aerodrome)$/.test(p.pr)).sort((a,b)=>(b.tvl||0)-(a.tvl||0)).slice(0,3).map(p=>[p.k,p.pr,p.net,p.A.s+"/"+p.B.s]));
log("EVP",JSON.stringify(ev));
for(const e of ev.slice(0,2)){
  await pg.evaluate(k=>{S.sel=k;rPs()},e[0]);await pg.waitForTimeout(25000);
  await pg.evaluate(()=>{const i=document.getElementById("ecamt");if(i){i.value="100";i.dispatchEvent(new Event("input",{bubbles:true}))}});await pg.waitForTimeout(1500);
  for(const w of ["1h","24h"]){await pg.evaluate(w=>{localStorage.setItem("kz_yp",w);ecDraw()},w);
   log("EVEST",e[1],e[2],e[3],w,await pg.evaluate(()=>{const I=EC.info,id=I&&I.chain+I.pool,q=ECL[id];return JSON.stringify({y:$("ecyest")&&$("ecyest").innerText.replace(/\n/g," "),q:q&&(q.ok?"ok "+q.pts.length+" L="+q.L:JSON.stringify(q)),bars:document.querySelectorAll("#ecsvg rect").length,v:ECL["v"+id]})}))}
  await pg.evaluate(()=>{const e=document.getElementById("ecsvg");e&&e.scrollIntoView({block:"center"})});await shot("ev"+e[1],".mb");
  await pg.evaluate(()=>{$("ps").hidden=true});
}
const k=await pg.evaluate(()=>{const L=Object.values(S.pools).filter(p=>p.pr==="Raydium"&&p.clmm&&!p.net).sort((a,b)=>b.tvl-a.tvl);return L[0].k});
await pg.evaluate(k=>{ST.r=5;ST.amt="1";S.sel=k;rPs()},k);await pg.waitForTimeout(15000);
await pg.evaluate(()=>{const e=document.getElementById("pyest");e&&e.scrollIntoView({block:"center"})});await shot("ray",".mb");
await pg.evaluate(()=>{$("ps").hidden=true});
await pg.evaluate(k=>{S.sel=k;rPs()},k);await pg.waitForTimeout(300);log("CACHED",await pg.evaluate(()=>{const q=LQ[S.pools[S.sel].id];return JSON.stringify({ok:q&&q.ok,cached:q&&q.cached,ls:!!localStorage.getItem("kz_lq_"+S.pools[S.sel].id)})}));
await br.close();
