import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#pools");await pg.waitForTimeout(15000);
for(const pr of ["Orca","Raydium","Meteora"]){
  const k=await pg.evaluate(pr=>{const L=Object.values(S.pools).filter(p=>p.pr===pr&&(pr!=="Raydium"||p.clmm)&&/^(SOL|WSOL)$/.test(p.A.s)&&/USDC/.test(p.B.s)).sort((a,b)=>b.tvl-a.tvl);return L[0]&&L[0].k},pr);
  log("POOL",pr,k);if(!k)continue;
  await pg.evaluate(k=>{ST.r=2;ST.amt="1";ST.pay="A";S.sel=k;rPs()},k);
  await pg.waitForTimeout(20000);
  for(const w of ["1h","24h"]){await pg.evaluate(w=>{localStorage.setItem("kz_yp",w);sumPs()},w);await pg.waitForTimeout(300);
   log("EST",pr,w,await pg.evaluate(()=>{const p=S.pools[S.sel],q=LQ[p.id],o=YN[p.id],c=pcalc();return JSON.stringify({txt:$("pyest").innerText,q:q&&(q.ok?"ok":q.err),share:ynShare(p,c,q),earn:o&&ynEarn(o,ypCur()),pB:o&&o.pB,fee:o&&o.fee,vw:o&&o.vw,apr:p.apr,tvl:p.tvl})}))}
  const sv=await pg.$("#pyest");if(sv){await sv.scrollIntoViewIfNeeded()}await shot(pr);
}
await br.close();
