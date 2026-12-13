import { chromium } from "playwright";
const log=(...a)=>console.log(...a);const shot=async(pg,tag)=>{const b=(await pg.screenshot()).toString("base64");for(let i=0;i*60000<b.length;i++)log("IMG",tag,i,b.slice(i*60000,(i+1)*60000))};
const br=await chromium.launch();const pg=await br.newPage({viewport:{width:1280,height:900}});pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/#home");await pg.waitForTimeout(5000);await pg.evaluate(()=>scrollTo(0,document.body.scrollHeight));await pg.waitForTimeout(800);await shot(pg,"f");
await pg.click('[data-fgo="m:lang"]');await pg.waitForTimeout(1200);await shot(pg,"l");log("FLG",await pg.locator("img.flg").count());await br.close();
