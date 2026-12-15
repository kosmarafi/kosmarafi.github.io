import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#pools");await pg.waitForTimeout(15000);
for(const pr of ["Meteora","Raydium"]){
  const k=await pg.evaluate(pr=>{const L=Object.values(S.pools).filter(p=>p.pr===pr&&(pr!=="Raydium"||p.clmm)&&/SOL/.test(p.A.s+p.B.s)).sort((a,b)=>b.tvl-a.tvl);return L[0]&&L[0].k},pr);
  log("POOL",pr,k);if(!k)continue;
  await pg.evaluate(k=>{const b=document.querySelector('[data-pool="'+k+'"]');if(b)b.click();else{S.sel=k}},k);
  await pg.waitForTimeout(20000);
  const r=await pg.evaluate(()=>{const p=S.pools[S.sel];const q=LQ[p.id];return {sel:S.sel,q:q&&{ok:q.ok,err:q.err,n:q.pts&&q.pts.length,first:q.pts&&q.pts[0],last:q.pts&&q.pts[q.pts.length-1]},price:p.p,bars:document.querySelectorAll("#rsvg rect[rx]").length}});
  log("RES",pr,JSON.stringify(r));
  const sv=await pg.$("#rsvg");if(sv){await sv.scrollIntoViewIfNeeded();await pg.waitForTimeout(500)}
  // drag test: hi handle
  const before=await pg.evaluate(()=>{const c=pcalc();return [c.pa,c.pb]});
  const bb=sv&&await sv.boundingBox();
  if(bb){const xs=await pg.evaluate(()=>{const h=document.querySelector('#rsvg [data-h="hi"] rect');return h.getBoundingClientRect().x+9});
    const xl0=await pg.evaluate(()=>document.querySelector('#rsvg [data-h="lo"] rect').getBoundingClientRect().x);
    await pg.mouse.move(xs,bb.y+45);await pg.mouse.down();await pg.mouse.move(xs+40,bb.y+45,{steps:5});
    const xl1=await pg.evaluate(()=>document.querySelector('#rsvg [data-h="lo"] rect').getBoundingClientRect().x);
    await pg.mouse.up();await pg.waitForTimeout(300);
    const xl2=await pg.evaluate(()=>document.querySelector('#rsvg [data-h="lo"] rect').getBoundingClientRect().x);
    log("DRAG",pr,JSON.stringify({before,after:await pg.evaluate(()=>{const c=pcalc();return [c.pa,c.pb]}),loX:[xl0,xl1,xl2]}));}
  await shot(pr);
  await pg.evaluate(()=>{const x=document.querySelector("#ps [data-x], #ps .x");x&&x.click()});await pg.waitForTimeout(1000);
}
await br.close();
