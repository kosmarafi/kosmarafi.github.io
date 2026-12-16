import fs from "fs";import vm from "vm";
const log=(...a)=>console.log(...a);
globalThis.localStorage={_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=String(v)}};
vm.runInThisContext(fs.readFileSync("evm-pos.js","utf8"));
const E=globalThis.kzEvmPos;const FORK="http://127.0.0.1:8545";E.CH.ETH.rpc=[FORK];
const rpc=async(m,p)=>{const r=await fetch(FORK,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+": "+JSON.stringify(j.error).slice(0,300));return j.result};
const OW="0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",USDC="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",WETH="0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",MORPHO="0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb";
async function send(tx,from=OW){const h=await rpc("eth_sendTransaction",[{from,to:tx.to,data:tx.data,value:tx.value||"0x0",gas:"0x1c9c380"}]);let rc=null;for(let i=0;i<40&&!rc;i++){rc=await rpc("eth_getTransactionReceipt",[h]);if(!rc)await new Promise(z=>setTimeout(z,400))}return {ok:rc&&rc.status==="0x1",gas:rc&&parseInt(rc.gasUsed,16)}}
await rpc("anvil_setBalance",[MORPHO,"0x56BC75E2D63100000"]);
log("FUNDUSDC",JSON.stringify(await send({to:USDC,data:"0xa9059cbb"+OW.slice(2).padStart(64,"0")+(5000n*10n**6n).toString(16).padStart(64,"0")},MORPHO)));
log("WRAP",JSON.stringify(await send({to:WETH,data:"0xd0e30db0",value:"0x"+(2n*10n**18n).toString(16)})));
const pools=[["3pool","0xbebc44782c7db0a1a60cb6fe97d0b483032ff1c7",USDC,100],["steth","0xdc24316b9ae028f1497c275eb9192a3ea0f67022",E.EEE,0.05],["tricrypto2","0xd51a44d3fae010294c616388b506acda1bfaae46",WETH,0.05],["usde-usdc","0x02950460e2b9529d0e00284a5fa2d7bdf3fa4d72",USDC,100],["crvusd-usdc","0x4dece678ceceb27446b35c672dc7d61f30bad69e",USDC,100]];
for(const [nm,pa,coin,human] of pools){try{
 const I=await E.curveInfo("ETH",pa);if(!I){log("NOINFO",nm);continue}
 const i=I.coins.findIndex(c=>c.a===coin);log("INFO",nm,I.kind,I.i128,I.n,i,I.coins.map(c=>c.sym).join("/"),I.gauge);
 if(i<0)continue;const amts=I.coins.map((c,j)=>j===i?BigInt(Math.floor(human*10**c.dec)):0n);
 const q=await E.curveQuoteIn(I,amts);log("QIN",nm,q.toString());
 const tx=E.txCurveAdd(I,amts,q*99n/100n);for(const x of await E.needTxs("ETH",OW,tx,I.pool,t=>t))log("APP",nm,JSON.stringify(await send(x)));
 log("ADD",nm,JSON.stringify(await send(tx)));const u=await E.curveUser(I,OW);log("USER",nm,u.lp.toString(),u.usd);
 const qo=await E.curveQuoteOut(I,u.lp,i);log("QOUT",nm,qo.toString());
 log("REM",nm,JSON.stringify(await send(E.txCurveRemove(I,u.lp,i,qo*99n/100n))));const u2=await E.curveUser(I,OW);log("USER2",nm,u2.lp.toString());
}catch(e){log("ERR",nm,e.message)}}
