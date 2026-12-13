import { chromium } from "playwright";
const b=await chromium.launch();
for(const [w,h,tag] of [[390,844,"m"],[1280,900,"d"]]){
const pg=await (await b.newContext({viewport:{width:w,height:h},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#pools",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(14000);
console.log("SOL"+tag,await pg.evaluate(()=>[...document.querySelectorAll("#pools .tabsrow .chip")].map(x=>x.innerText).join(",")+" rows="+document.querySelectorAll("#plist .prow").length));
console.log("ETH"+tag,await pg.evaluate(()=>{const e=document.getElementById("poolsEth");return e?[...e.querySelectorAll(".tabsrow .chip")].map(x=>x.innerText).join(",")+" rows="+e.querySelectorAll(".prow").length:"none"}));
console.log("BNB"+tag,await pg.evaluate(()=>{const e=document.getElementById("poolsBnb");return e?[...e.querySelectorAll(".tabsrow .chip")].map(x=>x.innerText).join(","):"none"}));
await pg.evaluate(()=>{const c=document.querySelector('#poolsEth [data-nc="eth:btc"]');if(c)c.click()});await pg.waitForTimeout(9000);
console.log("ETHBTC"+tag,await pg.evaluate(()=>{const e=document.getElementById("poolsEth");return [...e.querySelectorAll(".prow")].map(r=>r.innerText.replace(/\n+/g," ")).join(" || ")+" | "+e.querySelector(".stat").innerText}));
await pg.evaluate(()=>{const e=document.getElementById("poolsEth");e.scrollIntoView()});await pg.waitForTimeout(500);
const shot=(await pg.screenshot()).toString("base64");shot.match(/.{1,60000}/g).forEach((c,i)=>console.log("IMG "+tag+" "+i+" "+c));
console.log("ERRS"+tag,errs.slice(0,3).join("|"));}
await b.close();
