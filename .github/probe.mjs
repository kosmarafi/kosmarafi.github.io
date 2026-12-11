import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:390,height:844},locale:"es-ES"})).newPage();const errs=[];pg.on("pageerror",e=>errs.push(e.message));
await pg.goto("http://127.0.0.1:8080/#vault",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(15000);
const t=await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText.replace(/\n+/g," | "));
console.log("VAULT",t.slice(0,1500));
const chips=await pg.evaluate(()=>[...document.querySelectorAll('[data-view="lottery"] button')].map(b=>b.innerText).filter(x=>/Aave/.test(x)).slice(0,3));console.log("CHIPS",JSON.stringify(chips));
await pg.evaluate(()=>{const b=[...document.querySelectorAll('[data-view="lottery"] button')].find(b=>b.innerText.trim()==="Aave");if(b)b.click()});await pg.waitForTimeout(1500);
for(let k=0;k<8;k++){const ok=await pg.evaluate(()=>{const b=[...document.querySelectorAll('[data-view="lottery"] button')].find(b=>/^Ver más/.test(b.innerText.trim()));if(b){b.click();return true}return false});if(!ok)break;await pg.waitForTimeout(400)}
const t2=await pg.evaluate(()=>document.querySelector('[data-view="lottery"]').innerText.replace(/\n+/g," | "));console.log("AAVE",(t2.match(/[^|]*\| [^|]*\| Aave \| [^|]*\| APY \| [^|]*\| [^|]*V4[^|]*/g)||[]).slice(0,10).join(" ## "));console.log("NV4",(t2.match(/V4/g)||[]).length,"NV3",(t2.match(/Aave v3|Horizon|Lido/g)||[]).length);
console.log("ERRS",JSON.stringify(errs));await b.close();
