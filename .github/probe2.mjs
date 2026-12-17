import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.writeFileSync("_t.html",fs.readFileSync("index.html","utf8").replace('location.href="intent://"','window.__ext="intent://"').replace("async function loadHist(){","window.__h={loadHist:function(){return loadHist()},showHist:function(){return showHist()}};\nasync function loadHist(){"));
const br=await chromium.launch();
const run=async(linked)=>{const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
 await pg.addInitScript(()=>{window.phantom={};navigator.canShare=undefined;navigator.share=undefined});
 const docs=[];await pg.route("**/kosmara-points.kosmarafi.workers.dev/alerts/**",async r=>{const u=r.request().url();if(/alerts\/me/.test(u))return r.fulfill({json:{ready:true,tg:linked}});if(/alerts\/doc/.test(u)){const b=JSON.parse(r.request().postData());docs.push(b.name+" "+b.type+" "+b.data.length+"b64 firma:"+(b.sig?"sí":"no")+" msg:"+b.msg.split("\n")[2]);return r.fulfill({json:{ok:true}})}return r.continue()});
 await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
 await pg.evaluate(async()=>{S.pk="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";S.sw={p:{signMessage:async m=>({signature:new Uint8Array(64).fill(7)})}};const H=window.__h;S.hp="30d";$("addr").value="0x2762B1DE89fA70705Fb9911De6121c7B261894F0";await H.loadHist();S.hn=10;H.showHist();$("hfifo").checked=true});
 await pg.waitForTimeout(1500);log(linked?"VINCULADO":"SIN VINCULAR","tgMe:",JSON.stringify(await pg.evaluate(()=>S.tgMe)));
 for(const b of ["pdf","xlsx","dl"]){await pg.click(`[data-act="${b}"]`);await pg.waitForTimeout(linked?9000:800)}
 log(" envíos a Telegram:",JSON.stringify(docs));log(" navegador externo:",(await pg.evaluate(()=>window.__ext||"(no)")).slice(0,60));await ctx.close()};
await run(true);await run(false);await br.close();
