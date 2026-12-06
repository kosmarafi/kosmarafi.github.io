import { chromium } from "playwright";
const b=await chromium.launch();
async function run(file,view){const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.75,isMobile:true,hasTouch:true,locale:"es-ES"});const pg=await ctx.newPage();
 const cdp=await ctx.newCDPSession(pg);await cdp.send("Emulation.setCPUThrottlingRate",{rate:6});
 await pg.goto("http://127.0.0.1:8080/"+file+view,{waitUntil:"domcontentloaded"});await pg.waitForTimeout(9000);
 const r=await pg.evaluate(async()=>{const T=[];let last=performance.now(),run=true;(function f(t){T.push(t-last);last=t;if(run)requestAnimationFrame(f)})(performance.now());
  const H=document.documentElement.scrollHeight-innerHeight;for(let k=0;k<2;k++){for(let i=0;i<=60;i++){scrollTo(0,H*i/60);await new Promise(r=>setTimeout(r,16))}for(let i=60;i>=0;i--){scrollTo(0,H*i/60);await new Promise(r=>setTimeout(r,16))}}
  run=false;T.shift();T.sort((a,b)=>a-b);const n=T.length,avg=T.reduce((a,b)=>a+b,0)/n;return{n,avg:avg.toFixed(1),p50:T[n>>1].toFixed(1),p95:T[Math.floor(n*.95)].toFixed(1),long:T.filter(x=>x>50).length}});
 console.log("RES",file,view,JSON.stringify(r));await ctx.close()}
for(const f of ["index.html","v_nocos.html","v_nofx.html","v_nodoor.html","v_noorb.html"])await run(f,"#home")
await b.close();
// r
