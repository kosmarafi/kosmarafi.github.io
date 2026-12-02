import { chromium } from "playwright";
import fs from "fs";
const SOLA="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},locale:"es-ES",acceptDownloads:true});const pg=await ctx.newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));pg.on("console",m=>{if(/DBG/.test(m.text()))console.log("C",m.text().slice(0,250))});
await pg.addInitScript(([A])=>{localStorage.setItem("kz_watch",JSON.stringify({a:A,t:"sol"}))},[SOLA]);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
const ev=(f,a)=>pg.evaluate(f,a);const click=a=>ev(s=>{const e=document.querySelector(s);if(e)e.click();return !!e},a);
const wait=async()=>{for(let i=0;i<20;i++){await pg.waitForTimeout(1200);const t=await ev(()=>document.getElementById("pfList").innerText);if(!/Cargando/.test(t))return}console.log("WAIT TIMEOUT",await ev(()=>document.getElementById("pfList").innerText.slice(0,300).replace(/\n+/g," | ")))};
const cnt=()=>ev(()=>({bloques:document.querySelectorAll("#pfList .pos").length-1,filas:document.querySelectorAll("#pfList table tr").length-1,info:(document.querySelector("#pfList .two")||{}).previousElementSibling?.textContent}));
await ev(()=>window.scrollTo(0,document.getElementById("pfList").getBoundingClientRect().top+window.scrollY-20));await pg.waitForTimeout(400);await pg.screenshot({path:"shots/h0.png"});
await click('[data-pft="closed"]');await wait();console.log("INICIAL",JSON.stringify(await cnt()));console.log("RESUMEN",await ev(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,1500)));
await ev(()=>window.scrollTo(0,document.getElementById("pfList").getBoundingClientRect().top+window.scrollY-20));await pg.waitForTimeout(300);await pg.screenshot({path:"shots/h1.png"});
await click("[data-cpmore]");await pg.waitForTimeout(500);console.log("VER MAS",JSON.stringify(await cnt()));
await click('[data-cpview="l"]');await pg.waitForTimeout(500);console.log("LISTA",JSON.stringify(await cnt()));
await ev(()=>document.querySelector("#pfList table").scrollIntoView());await pg.waitForTimeout(300);await pg.screenshot({path:"shots/h2.png"});
await click('[data-cpper="7d"]');console.log("T0",await ev(()=>document.getElementById("pfList").innerText.slice(-120).replace(/\n+/g," | ")));await wait();console.log("7 DIAS",JSON.stringify(await cnt()),(await ev(()=>document.getElementById("pfList").innerText.replace(/\n+/g," | ").slice(0,500))));
await click('[data-cpper="c"]');await pg.waitForTimeout(300);await pg.fill("#cpf","2026-11-20");await pg.fill("#cpt","2026-11-27");await click('[data-act="cpapply"]');await wait();
console.log("FECHAS",JSON.stringify(await cnt()),await ev(()=>[...document.querySelectorAll("#pfList table tr td:nth-child(2)")].map(x=>x.textContent).join(" | ")));
await click('[data-cpper="all"]');await wait();
const dl=pg.waitForEvent("download",{timeout:60000});await click('[data-act="cpcsv"]');const d=await dl;const pth=await d.path();const csv=fs.readFileSync(pth,"utf8");
console.log("CSV",d.suggestedFilename(),csv.split("\n").length-1,"filas");console.log("CSV1",csv.split("\n").slice(0,3).join(" || "));
console.log("ERRS",JSON.stringify(errs));
for(const f of fs.readdirSync("shots")){const p2=await b.newPage();await p2.goto("file://"+process.cwd()+"/shots/"+f);const j=(await p2.screenshot({type:"jpeg",quality:55})).toString("base64");await p2.close();j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG "+f+" "+i+" "+c))}
await b.close();
// r
// r
