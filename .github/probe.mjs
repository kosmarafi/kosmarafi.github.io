import { chromium } from "playwright";
import fs from "fs";
const SOLA="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",EVA="0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES"});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.addInitScript(([A])=>{if(!sessionStorage.getItem("x")){sessionStorage.setItem("x","1");localStorage.setItem("kz_watch",JSON.stringify({a:A,t:"sol"}))}},[SOLA]);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(7000);
const ev=(f,a)=>pg.evaluate(f,a);const click=a=>ev(s=>{const e=document.querySelector(s);if(e)e.click();return !!e},a);
const st=()=>ev(()=>({pan:(document.querySelector(".wpan")||{}).innerText?.replace(/\n+/g," | "),tot:document.getElementById("pfTot").innerText.replace(/\n+/g," | ").slice(-160),tok:document.querySelectorAll("#pfList .hrw").length,ls:[localStorage.getItem("kz_wl"),localStorage.getItem("kz_wsel")]}));
fs.mkdirSync("shots",{recursive:true});const shot=async n=>{await ev(()=>window.scrollTo(0,document.getElementById("pfTot").getBoundingClientRect().top+window.scrollY-10));await pg.waitForTimeout(400);await pg.screenshot({path:"shots/"+n+".png"})};
console.log("MIGRADO",JSON.stringify(await st()));await shot("a");
await click("[data-wadd]");await pg.waitForTimeout(300);await pg.fill("#wadr",EVA);await click("[data-wgo]");await pg.waitForTimeout(12000);
console.log("DOS",JSON.stringify(await st()));await shot("b");
await click('[data-pfnet="sol"]');await pg.waitForTimeout(800);console.log("SOLO SOL",JSON.stringify(await st()));
await click('[data-pfnet="evm"]');await pg.waitForTimeout(800);console.log("SOLO EVM",JSON.stringify(await st()));await shot("c");
await click('[data-pfnet="all"]');await click('[data-pft="liq"]');await pg.waitForTimeout(8000);console.log("POS",await ev(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,300)));
await pg.selectOption('[data-wsel="s"]',"");await pg.waitForTimeout(9000);console.log("SIN SOL",JSON.stringify(await st()));
await pg.selectOption('[data-wsel="s"]',SOLA);await pg.waitForTimeout(9000);console.log("VUELVE SOL",JSON.stringify(await st()));
await click('[data-wdel="'+EVA.toLowerCase()+'"]');await pg.waitForTimeout(6000);console.log("QUITA EVM",JSON.stringify(await st()));
await pg.reload({waitUntil:"domcontentloaded"});await pg.waitForTimeout(7000);console.log("RECARGA",JSON.stringify(await st()));
console.log("ERRS",JSON.stringify(errs));
for(const f of fs.readdirSync("shots")){const p2=await b.newPage();await p2.goto("file://"+process.cwd()+"/shots/"+f);const j=(await p2.screenshot({type:"jpeg",quality:55})).toString("base64");await p2.close();j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG "+f+" "+i+" "+c))}
await b.close();
// r
