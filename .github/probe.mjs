import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext()).newPage();
await pg.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});await pg.waitForTimeout(3000);
await pg.addScriptTag({url:"/evm-vault.js?v=1"});await pg.waitForTimeout(1000);
for(const a of ["0x3DdfA8eC3052539b6C9549F12cEA2C295cfF5296","0x3ddfa8ec3052539b6c9549f12cea2c295cff5296","0x176F3DAb24a159341c0509bB36B833E7fdd0a132"]){
 const r=await pg.evaluate(async a=>{try{const L=await window.kzVault.positions(a);return {n:L.length,err:L.err,L:L.slice(0,6).map(x=>[x.pr,x.chain,x.sym,Math.round(x.usd)])}}catch(e){return {e:String(e)}}},a);console.log("POS",a,JSON.stringify(r))}
const K=["https://api.kamino.finance/kvaults/users/8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21/positions","https://api.kamino.finance/v2/kamino-market/7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF/users/8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21/obligations","https://api.kamino.finance/kamino-market/7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF/users/8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21/obligations","https://api.kamino.finance/kvaults/vaults?limit=2","https://api.kamino.finance/v2/kamino-market"];
for(const u of K){try{const r=await fetch(u);const t=await r.text();console.log("K",r.status,u.slice(27,90),t.slice(0,400).replace(/\n/g," "))}catch(e){console.log("K ERR",u,String(e))}}
await b.close();
