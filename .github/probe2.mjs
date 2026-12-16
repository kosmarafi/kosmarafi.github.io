import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
let h=fs.readFileSync("index.html","utf8");h=h.replace("async function vtRelay(","window.__t={vtRelay:function(){return vtRelay.apply(null,arguments)},vOpen:function(a,b){return vOpen(a,b)},vtRcvOk:function(a){return vtRcvOk(a)},VT:function(){return VT},rVt:function(){return rVt()}};\nasync function vtRelay(");fs.writeFileSync("_t.html",h);
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
pg.on("request",r=>{const u=r.url();if(/relay\.link/.test(u))log("NET",r.method(),u.replace(/\?.*/,""),(r.postData()||"").slice(0,160))});
pg.on("response",async r=>{if(/relay\.link/.test(r.url())){let b="";try{b=await r.text()}catch(e){b="(no body "+e.message+")"}log("RESP",r.status(),JSON.stringify(r.headers()["access-control-allow-origin"]||""),b.slice(0,300))}});
pg.on("requestfailed",r=>{if(/relay/.test(r.url()))log("FAIL",r.failure()&&r.failure().errorText)});
await pg.goto("http://127.0.0.1:8080/_t.html#lottery");await pg.waitForTimeout(15000);
const r=await pg.evaluate(async()=>{const M=[],T=window.__t,sl=ms=>new Promise(z=>setTimeout(z,ms)),txt=()=>($("vtres")||{}).textContent||"";
 M.push("checksum ok:"+T.vtRcvOk("0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154")+" bad:"+T.vtRcvOk("0xfB6db00f8Dc3909C11aE836e7D8d249869d4a154")+" lower:"+T.vtRcvOk("0xfb6db00f8dc3909c11ae836e7d8d249869d4a154"));
 S.eaddr="";S.rpc="https://api.mainnet-beta.solana.com";S.pk="9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";S.bal[SOLM]=1000;
 S.sw={signTransaction:async(t)=>{throw new Error("STOP-SIGN size="+t.serialize().length+" ix="+t.message.compiledInstructions.length)}};
 for(let i=0;i<20&&!Object.values(S.pools).some(p=>p.vt&&p.vt.pr==="Kosmara");i++)await sl(1000);
 const p=Object.values(S.pools).find(p=>p.vt&&p.vt.pr==="Kosmara");if(!p)return ["no kosmara vault"];
 T.vOpen(p,$("ps"));const V=T.VT();V.pay="sol:"+SOLM;V.amt="0.2";V.rcv="";V.rok=false;T.rVt();await sl(500);
 M.push("box:"+!!$("vtrcv")+" chk:"+!!$("vtrok")+" sum:"+($("vtsum").textContent));
 M.push("bal:"+[...document.querySelectorAll("#ps .dim")].map(x=>x.textContent).filter(x=>/Saldo|Conecta/.test(x)).join("|"));
 const dep=async()=>{document.querySelector("[data-act=vtdep]").click();for(let i=0;i<40;i++){await sl(1000);if(/STOP|falló|válida|casilla|Pon la|ruta|movido|Error|insufficient|saldo/i.test(txt()))break}return txt()};
 M.push("empty: "+await dep());
 const inp=$("vtrcv");inp.value="0x123";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("bad: "+await dep());
 inp.value="0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154";inp.dispatchEvent(new Event("input",{bubbles:true}));M.push("nochk: "+await dep());
 const c=$("vtrok");c.checked=true;c.dispatchEvent(new Event("change",{bubbles:true}));M.push("full: "+await dep());
 return M});
log("RES",JSON.stringify(r,null,1));
await br.close();
// 5
// 6
