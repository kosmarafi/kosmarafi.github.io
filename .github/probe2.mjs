import fs from "fs";import { chromium } from "playwright";
const log=(...a)=>console.log(...a);
let s=fs.readFileSync("index.html","utf8");
s=s.replace("function i18t(k){","function i18t(k){var __r=i18t0(k);if(__r==null&&I18.lang!=='es'&&/[a-záéíóúñ]{3}/i.test(k)&&!/^[A-Z0-9$€.,\\s/%+-]+$/.test(k))(window._miss=window._miss||new Set()).add(k);return __r}function i18t0(k){");
s=s.replace("var I18={lang:","window._kz=function(){return {S:S,MN:MN,mOpen:mOpen,rMenu:rMenu,kzShow:kzShow}};var I18={lang:");
fs.writeFileSync("_t.html",s);
const br=await chromium.launch();
const pg=await br.newPage({viewport:{width:390,height:844},locale:"de-DE"});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.addInitScript(()=>{try{localStorage.setItem("kz_lang","de")}catch(e){}});
await pg.goto("http://127.0.0.1:8080/_t.html#home");await pg.waitForTimeout(8000);
const views=["pools","swap","portfolio","lottery","borrow","home"];
for(const v of views){await pg.evaluate(v=>{location.hash="#"+(v==="lottery"?"vault":v)},v);await pg.waitForTimeout(6000);await pg.evaluate(()=>{for(let y=0;y<document.body.scrollHeight;y+=600)window.scrollTo(0,y)});await pg.waitForTimeout(1500)}
// swap cross-chain mode
await pg.evaluate(()=>{location.hash="#swap"});await pg.waitForTimeout(2000);await pg.click('text=Netzübergreifend').catch(()=>{});await pg.click('[data-mode="x"]').catch(()=>{});await pg.waitForTimeout(3000);
// vault deposit modal
await pg.evaluate(()=>{location.hash="#vault"});await pg.waitForTimeout(3000);await pg.click('[data-act="vmore"]').catch(()=>{});await pg.waitForTimeout(1000);
await pg.evaluate(()=>{const b=document.querySelector('.view.on .prow');if(b)b.click()});await pg.waitForTimeout(3000);await pg.evaluate(()=>{const x=document.querySelector('[data-act="closeps"]');if(x)x.click()});
// borrow modal
await pg.evaluate(()=>{location.hash="#borrow"});await pg.waitForTimeout(4000);await pg.evaluate(()=>{const b=document.querySelector('[data-brgo]');if(b)b.click()});await pg.waitForTimeout(4000);await pg.evaluate(()=>{const x=document.querySelector('[data-act="closeps"]');if(x)x.click()});
await pg.evaluate(()=>{const b=document.querySelector('[data-bf="net"]');if(b)b.click()});await pg.waitForTimeout(800);await pg.evaluate(()=>{const x=document.querySelector('[data-vpx]');if(x)x.click()});
// pools modal
await pg.evaluate(()=>{location.hash="#pools"});await pg.waitForTimeout(3000);await pg.evaluate(()=>{const b=document.querySelector('.view.on .prow');if(b)b.click()});await pg.waitForTimeout(3000);await pg.evaluate(()=>{const x=document.querySelector('[data-act="closeps"]');if(x)x.click()});
// menu views with fake wallet
await pg.evaluate(()=>{const K=window._kz();K.S.eaddr="0x1111111111111111111111111111111111111234";});
for(const v of ["main","lang","slip","cur","alerts","help","risk","priv","install"]){await pg.evaluate(v=>{const K=window._kz();K.mOpen(v)},v);await pg.waitForTimeout(1200)}
// points bubble
await pg.evaluate(()=>{const x=document.querySelector('[data-act="closeps"]');if(x)x.click();const m=document.querySelector(".mclose");if(m)m.click();const b=document.querySelector("#ptsB,.ptsb,[data-pts]");if(b)b.click()});await pg.waitForTimeout(2500);
const miss=await pg.evaluate(()=>[...(window._miss||[])]);
fs.writeFileSync("miss.json",JSON.stringify(miss));log("MISSN",miss.length);
for(let i=0;i<miss.length;i+=40)log("MISS",JSON.stringify(miss.slice(i,i+40)));
await br.close();
