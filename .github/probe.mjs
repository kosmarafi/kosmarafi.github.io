import { chromium } from "playwright";
import fs from "fs";
const SOLA="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:390,height:844},locale:"es-ES"});const errs=[];pg.on("pageerror",e=>errs.push(e.message));
pg.on("console",m=>{if(/CORS|blocked|Failed to fetch/i.test(m.text()))console.log("CONSOLE",m.text().slice(0,200))});
await pg.addInitScript(([A])=>{localStorage.setItem("kz_watch",JSON.stringify({a:A,t:"sol"}))},[SOLA]);
await pg.goto("http://127.0.0.1:8080/#portfolio",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(6000);
const ev=(f,a)=>pg.evaluate(f,a);
console.log("WCH",await ev(()=>localStorage.getItem("kz_watch")));
await ev(()=>{const x=document.createElement("button");x.setAttribute("data-pft","closed");document.body.appendChild(x);x.click();x.remove()});
for(let i=0;i<20;i++){await pg.waitForTimeout(1500);const t=await ev(()=>document.getElementById("pfList").innerText);if(!/Cargando/.test(t))break}
console.log("LIST",(await ev(()=>document.getElementById("pfList").innerText)).replace(/\n+/g," | ").slice(0,1500));
await ev(()=>document.getElementById("pfList").scrollIntoView());await pg.waitForTimeout(300);await pg.screenshot({path:"shots/c1.png"});
await ev(()=>{const b=document.querySelector("[data-cpmore]");if(b)b.click()});await pg.waitForTimeout(4000);
console.log("COUNT",await ev(()=>document.querySelectorAll("#pfList .pos").length));
console.log("ERRS",JSON.stringify(errs));
for(const f of fs.readdirSync("shots")){const p2=await b.newPage();await p2.goto("file://"+process.cwd()+"/shots/"+f);const j=(await p2.screenshot({type:"jpeg",quality:55})).toString("base64");await p2.close();j.match(/.{1,3000}/g).forEach((c,i)=>console.log("IMG "+f+" "+i+" "+c))}
await b.close();
// r
