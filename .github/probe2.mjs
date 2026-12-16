import fs from "fs";import { chromium, devices } from "playwright";
const log=(...a)=>console.log(...a);
fs.copyFileSync("index.html","_t.html");
const br=await chromium.launch();const ctx=await br.newContext({...devices["Pixel 7"]});const pg=await ctx.newPage();pg.on("pageerror",e=>log("PAGEERR",e.message));
await pg.goto("http://127.0.0.1:8080/_t.html#lottery");await pg.waitForTimeout(12000);
const r=await pg.evaluate(async()=>{const M=[];S.eaddr="0xfb6db00f8dc3909c11ae836e7d8d249869d4a154";S.ev={request:async(q)=>{if(q.method==="eth_chainId")return "0x2105";if(q.method==="eth_getBalance")return "0x0";if(q.method==="eth_gasPrice")return "0x989680";if(q.method==="eth_sendTransaction")throw new Error("SENT-"+JSON.stringify(q.params[0]).slice(0,80));throw new Error("m "+q.method)}};
 S.pk="6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj";S.bal[SOLM]=0.05;S.sw={signTransaction:async(t)=>{throw new Error("STOP-SIGN ok, instr="+t.message.compiledInstructions.length)}};
 try{await kzGas.ensure(8453,1,h=>M.push(h.replace(/<[^>]+>/g,"")),{soft:true})}catch(e){M.push("ERR "+e.message)}
 // no SOL: should try EVM
 S.pk="";try{await kzGas.ensure(8453,1,h=>M.push(h.replace(/<[^>]+>/g,"")),{soft:true});M.push("returned(no source, soft)")}catch(e){M.push("ERR2 "+e.message)}
 try{await kzGas.send({to:"0x0000000000000000000000000000000000000001",data:"0x",lbl:"x"})}catch(e){M.push("ESEND "+e.message)}
 return M});
log("RES",JSON.stringify(r,null,1));
await br.close();
