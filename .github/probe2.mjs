import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
let h=fs.readFileSync("index.html","utf8");
h=h.replace("async function rlGo(","window.__t={vOpen:function(a,b){return vOpen(a,b)},VT:function(){return VT},rVt:function(){return rVt()},BM:function(){return BM},rBm:function(){return rBm()},bmPays:function(){return bmPays()},brOpen:function(a,b){return brOpen(a,b)},bmGo:function(){return bmGo()},vtPays:function(i){return vtPays(i)}};\nasync function rlGo(");h=h.replace("function fe(e){","function fe(e){try{console.log('FE',String(e&&e.message).slice(0,300),String(e&&e.stack||'').split('\\n').slice(0,4).join(' | '))}catch(z){}");fs.writeFileSync("_t.html",h);
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));pg.on("console",m=>{const t=m.text();if(/^FE/.test(t))log(t.slice(0,600))});
pg.on("request",r=>{const u=r.url();if(/relay\.link|kosmara-points/.test(u))log("NET",r.method(),u.replace(/\?.*/,""))});
await pg.goto("http://127.0.0.1:8080/_t.html#lottery");await pg.waitForTimeout(15000);
const r=await pg.evaluate(async()=>{const M=[],T=window.__t,sl=ms=>new Promise(z=>setTimeout(z,ms));const SENT=[];
 const ev={request:async({method,params})=>{if(method==="eth_chainId")return ev._c||"0xa4b1";if(method==="wallet_switchEthereumChain"){ev._c=params[0].chainId;return null}if(method==="eth_getBalance")return "0xde0b6b3a7640000";if(method==="eth_gasPrice")return "0x3b9aca00";if(method==="eth_estimateGas")return "0x30000";
  if(method==="eth_sendTransaction"){SENT.push(params[0]);throw new Error("STOP-EVM to="+params[0].to+" sel="+String(params[0].data).slice(0,10)+" spender=0x"+String(params[0].data).slice(34,74)+" chain="+ev._c)}if(method==="wallet_getCapabilities")return {};throw new Error("unsupported "+method)}};
 S.ev=ev;S.eaddr="0xfb6db00f8dc3909c11ae836e7d8d249869d4a154";
 const ARBUSDC="0xaf88d065e77c8cc2239327c5edb3a432268e5831";HD.evm=[{c:42161,m:ARBUSDC,s:"USDC",d:6,a:100,px:1,v:100,ok:true}];
 for(let i=0;i<20&&!Object.values(S.pools).some(p=>p.vt&&p.vt.pr==="Kosmara");i++)await sl(1000);
 // A) Bóveda Kosmara (Base) pagando con USDC de Arbitrum
 const p=Object.values(S.pools).find(p=>p.vt&&p.vt.pr==="Kosmara");if(!p)return ["no vault"];
 T.vOpen(p,$("ps"));const V=T.VT();const opt=T.vtPays(p.vt).find(x=>x.c===42161);M.push("opt far:"+!!opt);V.pay=opt.c+":"+opt.m;V.amt="5";T.rVt();await sl(500);
 M.push("pay sel: "+JSON.stringify((typeof vtPay==="function"?vtPay():{}).c));
 M.push("sum: "+($("vtsum")||{}).textContent);M.push("box: "+[...document.querySelectorAll("#ps .dim")].map(x=>x.textContent).filter(x=>/firma|signature/i.test(x)).join(" | "));
 document.querySelector("[data-act=vtdep]").click();for(let i=0;i<60;i++){await sl(1000);if(/STOP|bloqueado|blocked|ruta|route|Error|saldo|balance/i.test(($("vtres")||{}).textContent||""))break}
 M.push("vault res: "+($("vtres")||{}).textContent);
 // B) Préstamo en Aave Ethereum con SOL (Solana) como garantía + préstamo
 S.pk="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";S.bal[SOLM]=1000;HD.sol=[{m:SOLM,s:"SOL",d:9,a:1000,px:150,v:150000,ok:true}];
 S.sw={signTransaction:async t=>{throw new Error("STOP-SOL size="+t.serialize().length+" ix="+t.message.compiledInstructions.length)}};
 const B=window.kzBorrow||(await brLoad());const MK=await kzBorrow.markets();const m=MK.find(x=>x.chain===1&&!x.kind&&!x.v4&&x.R.some(r=>/^WETH$/i.test(r.sym)&&r.canCol));if(!m)return M.concat(["no eth market"]);
 await T.brOpen("new",m);await sl(3000);const BM=T.BM();const weth=m.R.find(r=>/^WETH$/i.test(r.sym));BM.ck=weth.asset;const usdc=m.R.find(r=>/^USDC$/i.test(r.sym));BM.bk=usdc.asset;
 const L=T.bmPays();const so=L.find(x=>x.c==="sol");M.push("borrow pays: "+L.map(x=>x.s+"@"+x.c).join(","));BM.pay=so.k;BM.ca="0.05";BM.ba="1";T.rBm();await sl(2000);
 M.push("bsum: "+(document.querySelector("#ps .sum")||{}).textContent);
 await T.bmGo();M.push("borrow res: "+(($("bmres")||{}).textContent));
 return M});
log("RES",JSON.stringify(r,null,1));await br.close();
