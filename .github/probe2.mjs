import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
let h=fs.readFileSync("index.html","utf8");fs.writeFileSync("_t.html",h);
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"],locale:"es-ES"});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
const run=async(fresh)=>{await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(6000);
 return await pg.evaluate(async(fresh)=>{const M=[],sl=ms=>new Promise(z=>setTimeout(z,ms));
  if(fresh)try{localStorage.removeItem("kz_cpn")}catch(e){}
  S.pk="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";const w=hSol();const now=Math.floor(Date.now()/1e3);
  // 37 posiciones desordenadas: la i-ésima más reciente tiene pnl = i (1 = la más reciente)
  const L=[];for(let i=1;i<=37;i++)L.push({whirlpool_address:i%2?"PoolA":"PoolB",realized_pnl:{usd_value:i},total_deposits_usd:100,total_fees_collected:{usd_value:0.5},timestamp:now-i*3600,entry_timestamp:now-i*3600-1800,position_address:"pos"+i,transaction_signature:"sig"+i});
  L.sort(()=>Math.random()-.5);CPP.PoolA={s:"SOL / USDC",fee:.04};CPP.PoolB={s:"JUP / SOL",fee:.3};
  CP.n=cpNGet();CP.L=L;CP.done=true;CP.busy=false;CP.err="";CP.key=cpKey(w);S.hOpen=true;rPf();await sl(300);
  const st=()=>{const b=$("cpbody");const t=b.querySelector("b").textContent;const rows=[...b.querySelectorAll(".row")].map(r=>r.textContent);return t+" | cards="+b.querySelectorAll(".pos .srow b").length+" | "+(rows.find(x=>/PNL total/.test(x))||"")+" | first="+(b.querySelectorAll(".pos")[GL2()]||{textContent:""}).textContent.slice(0,40)};
  const GL2=()=>{const b=$("cpbody");return [...b.querySelectorAll(".pos")].findIndex(p=>/Cerrada/.test(p.textContent))};
  const inp=$("cpn");M.push("campo: value="+inp.value+" type="+inp.type+" inputmode="+inp.inputMode+" tot="+$("cptot").textContent+" label="+inp.closest(".srow").textContent.replace(/\s+/g," "));
  M.push("20: "+st());
  inp.focus();inp.value="5";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("5: "+st()+" | focus kept="+(document.activeElement===inp));
  rPf();M.push("rPf mientras escribe no borra el campo: "+(document.activeElement===$("cpn")));
  inp.value="999";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("999: "+st());
  inp.value="";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("vacío (sin cambio): "+st());
  inp.value="0";inp.dispatchEvent(new Event("input",{bubbles:true}));inp.dispatchEvent(new Event("change",{bubbles:true}));M.push("0 → "+inp.value+": "+st());
  inp.value="1";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("1: "+st());
  inp.value="7";inp.dispatchEvent(new Event("input",{bubbles:true}));inp.blur();M.push("7 pool table: "+[...$("cpbody").querySelectorAll("table tr")].slice(1).map(r=>r.textContent.replace(/\s+/g," ").slice(0,60)).join(" || "));
  M.push("stored="+localStorage.getItem("kz_cpn"));
  // Lista
  CP.view="l";rPf();M.push("lista filas="+($("cpbody").querySelectorAll("table")[1]||$("cpbody").querySelectorAll("table")[0]).querySelectorAll("tr").length);CP.view="b";
  return M},fresh)};
log("RES1",JSON.stringify(await run(true),null,1));
log("RES2 (recarga)",JSON.stringify(await pg.evaluate(()=>[]),null,1));
const r2=await (async()=>{await pg.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg.waitForTimeout(5000);return pg.evaluate(()=>"CP.n tras recargar="+CP.n)})();log(r2);
// localStorage roto → 20 sin romper
const ctx2=await br.newContext({...devices["Pixel 7"]});const pg2=await ctx2.newPage();pg2.on("pageerror",e=>log("PAGEERR2",e.message));
await pg2.addInitScript(()=>{Object.defineProperty(window,"localStorage",{get(){throw new Error("blocked")}})});
await pg2.goto("http://127.0.0.1:8080/_t.html#portfolio");await pg2.waitForTimeout(5000);log("sin localStorage:",await pg2.evaluate(()=>{try{cpNSet(5);return "CP.n="+CP.n+" get="+cpNGet()}catch(e){return "ERR "+e.message}}));
await pg.setViewportSize({width:412,height:900});
await pg.evaluate(async()=>{S.pk="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";const now=Math.floor(Date.now()/1e3);const L=[];for(let i=1;i<=37;i++)L.push({whirlpool_address:i%2?"PoolA":"PoolB",realized_pnl:{usd_value:i},total_deposits_usd:100,total_fees_collected:{usd_value:0.5},timestamp:now-i*3600,entry_timestamp:now-i*3600-1800,position_address:"pos"+i,transaction_signature:"sig"+i});CPP.PoolA={s:"SOL / USDC",fee:.04};CPP.PoolB={s:"JUP / SOL",fee:.3};CP.L=L;CP.done=true;CP.key=cpKey(hSol());S.hOpen=true;rPf();$("pfHist").scrollIntoView()});
await pg.waitForTimeout(800);const H=await pg.$("#pfHist");const bb=await H.boundingBox();await pg.screenshot({path:"shot.png",fullPage:true,clip:{x:bb.x,y:bb.y,width:bb.width,height:Math.min(bb.height,1400)}});const b=fs.readFileSync("shot.png").toString("base64");for(let i=0;i<b.length;i+=8000)log("SHOT"+String(i/8000).padStart(4,"0")+" "+b.slice(i,i+8000));
await br.close();
