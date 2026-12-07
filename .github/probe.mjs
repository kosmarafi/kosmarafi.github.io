import { chromium } from "playwright";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES"});
for(const run of [1,2]){const pg=await ctx.newPage();const t0=Date.now();await pg.goto("http://127.0.0.1:8080/#pools",{waitUntil:"domcontentloaded"});
 const seen={};for(let i=0;i<80;i++){await pg.waitForTimeout(500);const r=await pg.evaluate(()=>["poolsEth","poolsBnb","poolsBase","poolsArb"].map(id=>{const e=document.getElementById(id);const m=/(\d+) pools/.exec(e?e.innerText:"");return [id,m?+m[1]:0]}));
  r.forEach(([id,n])=>{if(n>0&&!seen[id])seen[id]=((Date.now()-t0)/1000).toFixed(1)});if(Object.keys(seen).length===4&&i>30)break}
 console.log("RUN",run,JSON.stringify(seen),JSON.stringify(await pg.evaluate(()=>["poolsEth","poolsBnb","poolsBase","poolsArb"].map(id=>(/(\d+) pools/.exec(document.getElementById(id).innerText)||[])[1]))));await pg.close()}
await b.close();
