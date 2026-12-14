import fs from "fs";import { chromium } from "playwright";
const log=(...a)=>console.log(...a);
let s=fs.readFileSync("index.html","utf8");s=s.replace('var ONR_KEY=""','var ONR_KEY="pk_test_demo"');fs.writeFileSync("_t.html",s);
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:390,height:844}});pg.on("pageerror",e=>log("PAGEERR",e.message));
const shot=async t=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",t,i,b.slice(i*60000,(i+1)*60000))};
await pg.goto("http://127.0.0.1:8080/_t.html#swap");await pg.waitForTimeout(6000);await shot("sw");
await pg.evaluate(()=>{const b=document.querySelector("[data-buy]");b&&b.click()});await pg.waitForTimeout(5000);await shot("buy");
await pg.evaluate(()=>{const p=document.getElementById("ps");p.scrollTop=9999;const m=p.querySelector(".mb");if(m)m.scrollTop=9999});await pg.waitForTimeout(500);await shot("buy2");
await br.close();
