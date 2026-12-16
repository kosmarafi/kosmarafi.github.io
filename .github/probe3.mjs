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
log("WRAP",JSON.stringify(await send({to:WETH,data:"0xd0e30db0",value:"0x"+(3n*10n**18n).toString(16)})));
const q='{poolGetPools(first:40,orderBy:totalLiquidity,orderDirection:desc,where:{chainIn:[MAINNET],protocolVersionIn:[3],minTvl:200000}){id address name type protocolVersion poolTokens{address symbol}}}';
let v3=[];try{const M=async(m,p)=>{for(const u of ["https://ethereum-rpc.publicnode.com","https://eth.drpc.org","https://cloudflare-eth.com"]){try{const r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.result)return j.result;log("RPCERR",u,JSON.stringify(j.error||j).slice(0,150))}catch(e){log("RPCX",u,e.message)}}return []};
 const bn=parseInt(await rpc("eth_blockNumber",[]),16);const lg=await M("eth_getLogs",[{address:"0xba1333333333a1ba1108e8412f11850a5c319ba9",fromBlock:"0x"+(bn-400).toString(16),toBlock:"0x"+bn.toString(16)}]);log("NLOGS",lg.length);
 const seen={};lg.forEach(l=>{if(l.topics[1]){const a="0x"+l.topics[1].slice(26);seen[a]=(seen[a]||0)+1}});v3=Object.entries(seen).sort((a,b)=>b[1]-a[1]).slice(0,20).map(x=>["v3pool "+x[1],x[0]])}catch(e){log("LOGERR",e.message)}
log("V3LIST",JSON.stringify(v3.slice(0,20)));
const pools=v3;const WST="0x7f39c581f595b53c5cb19bd0b3f8da6c935e2ca0",USDT="0xdac17f958d2ee523a2875f2db20b1a0e7f02c4b8";
for(const t of [WST,USDT]){const dec=t===WST?18n:6n,amt=t===WST?2n*10n**18n:5000n*10n**6n;log("FUND2",t,JSON.stringify(await send({to:t,data:"0xa9059cbb"+OW.slice(2).padStart(64,"0")+amt.toString(16).padStart(64,"0")},MORPHO)))}let done=0;
for(const [nm,id] of pools){try{
 const I=await E.balInfo("ETH",id);if(!I){log("NOINFO",nm);continue}
 const coin=I.coins.find(c=>c.a===WETH)||I.coins.find(c=>c.a===USDC)||I.coins.find(c=>c.a===WST)||I.coins.find(c=>c.a===USDT);if(!coin){log("NOCOIN",nm,I.coins.map(c=>c.sym).join("/"));continue}
 const i=I.coins.indexOf(coin);log("INFO",nm,"v"+I.v,I.type,I.coins.map(c=>c.sym).join("/"),"bpti",I.bpti,"i",i);
 const human=coin.a===WETH||coin.a===WST?0.05:100,amts=I.coins.map((c,k)=>k===i?BigInt(Math.floor(human*10**c.dec)):0n);
 const qi=await E.balQuoteIn(I,amts);log("QIN",nm,qi.toString());
 const tx=E.txBalAdd(I,OW,amts,qi*99n/100n);for(const x of await E.needTxs("ETH",OW,tx,tx.spender,t=>t))log("APP",nm,x.lbl,JSON.stringify(await send(x)));
 log("ADD",nm,JSON.stringify(await send(tx)));const u=await E.balUser(I,OW);log("USER",nm,u.lp.toString(),u.usd);
 const qo=await E.balQuoteOut(I,u.lp,i);log("QOUT",nm,qo.toString());
 const tr=E.txBalRemove(I,OW,u.lp,i,qo*99n/100n);for(const x of await E.needTxs("ETH",OW,tr,tr.spender,t=>"LP"))log("APP2",nm,JSON.stringify(await send(x)));
 log("REM",nm,JSON.stringify(await send(tr)));const u2=await E.balUser(I,OW);log("USER2",nm,u2.lp.toString());if(++done>=3)break;
}catch(e){log("ERR",nm,e.message)}}
