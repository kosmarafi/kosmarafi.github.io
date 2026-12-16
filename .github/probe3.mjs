import fs from "fs";import vm from "vm";
const log=(...a)=>console.log(...a);
globalThis.localStorage={_:{},getItem(k){return this._[k]||null},setItem(k,v){this._[k]=String(v)}};
vm.runInThisContext(fs.readFileSync("evm-pos.js","utf8"));
const E=globalThis.kzEvmPos;const FORK="http://127.0.0.1:8546";const MAIN=E.CH.BASE.rpc.slice();
const rpc=async(m,p)=>{const r=await fetch(FORK,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+": "+JSON.stringify(j.error).slice(0,300));return j.result};
const OW="0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",USDC="0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",MORPHO="0xbbbbbbbbbb9cc5e90e3b3af64bdaf62c37eeffcb";
async function send(tx,from=OW){const h=await rpc("eth_sendTransaction",[{from,to:tx.to,data:tx.data,value:tx.value||"0x0",gas:"0x1c9c380"}]);let rc=null;for(let i=0;i<40&&!rc;i++){rc=await rpc("eth_getTransactionReceipt",[h]);if(!rc)await new Promise(z=>setTimeout(z,500))}return {h,ok:rc&&rc.status==="0x1",gas:rc&&parseInt(rc.gasUsed,16)}}
// 1) blockscout check against mainnet owner of latest token
try{const MR="https://mainnet.base.org";const nx=await (await fetch(MR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_call",params:[{to:E.V4.BASE.pm,data:"0x75794a3c"},"latest"]})})).json();const id=BigInt(nx.result)-50n;
 const ow=await (await fetch(MR,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"eth_call",params:[{to:E.V4.BASE.pm,data:"0x6352211e"+id.toString(16).padStart(64,"0")},"latest"]})})).json();
 const o="0x"+ow.result.slice(26);log("BSOWNER",id.toString(),o);try{const bj=await (await fetch("https://base.blockscout.com/api/v2/addresses/"+o+"/nft?type=ERC-721")).json();log("BSRAW",JSON.stringify(bj).slice(0,700))}catch(e){log("BSRAWERR",e.message)}const pos=await E.positions(o);log("BSPOS",JSON.stringify(pos.filter(p=>p.v4).map(p=>({id:p.tokenId,pair:p.pair,usd:p.usd,pend:p.pend,fee:p.fee,lo:p.lo,hi:p.hi,price:p.price}))).slice(0,900))}catch(e){log("BSERR",e.message)}
E.CH.BASE.rpc=[FORK];
// pool
let gt={};for(let t=0;t<4;t++){const r=await fetch("https://api.geckoterminal.com/api/v2/networks/base/dexes/uniswap-v4-base/pools?sort=h24_volume_usd_desc");if(r.ok){gt=await r.json();break}log("GT",r.status);await new Promise(z=>setTimeout(z,5000))}
log("GTN",JSON.stringify((gt.data||[]).slice(0,8).map(d=>d.attributes.name)));
const cands=(gt.data||[]).filter(d=>/\b(ETH|USDC|cbBTC)\b/.test(d.attributes.name)).map(d=>[d.attributes.address,d.attributes.name,d.attributes.reserve_in_usd]);
log("CANDS",JSON.stringify(cands.slice(0,6)));
let I=null;for(const c of cands){try{const x=await E.poolInfo("BASE",c[0]);log("INFO",c[1],x&&JSON.stringify({fee:x.fee,ts:x.ts,hooks:x.key.hooks,symA:x.symA,symB:x.symB,price:x.price,pxA:x.pxA}));if(x&&!x.hooks){I=x;break}}catch(e){log("INFOERR",e.message)}}
if(!I){log("NOPOOL");process.exit(0)}
const LL=await E.liqLine(I,30);log("LIQ",LL.pts.length,LL.L);
// fund USDC
await rpc("anvil_setBalance",[MORPHO,"0x56BC75E2D63100000"]);
for(const tk of [I.t0,I.t1].filter(x=>x!=="0x0000000000000000000000000000000000000000")){const dec=tk===I.t0?I.dec0:I.dec1;const px=tk===I.mA?I.pxA:I.pxB;const amt=BigInt(Math.floor(500/px*10**dec));log("FUND",tk,JSON.stringify(await send({to:tk,data:"0xa9059cbb"+OW.slice(2).padStart(64,"0")+amt.toString(16).padStart(64,"0")},MORPHO)))}
const t=E.ticks(I,I.price*0.95,I.price*1.05),sp=E.split(I,t.tl,t.tu),usd=100,a=usd*sp.a/I.pxA,b=usd*sp.b/I.pxB;log("AMTS",a,b,JSON.stringify(t));
const tx=E.txMint(I,OW,t.tl,t.tu,a,b,50);const nd=await E.needTxs("BASE",OW,tx,I.npm,x=>x);log("NEED",nd.map(x=>x.lbl).join(" | "));
for(const x of nd)log("APPROVE",JSON.stringify(await send(x)));
const m=await send(tx);log("MINT",JSON.stringify(m));
await E.v4Track("BASE",OW,m.h);log("MEM",localStorage.getItem("kz_v4_BASE_"+OW));
const getP=async()=>{try{return await E.v4Positions("BASE",OW,{})}catch(e){log("V4ERR",e.stack.slice(0,600));return []}};
let P=(await getP())[0];log("POS",P&&JSON.stringify({id:P.tokenId,pair:P.pair,usd:P.usd,liq:P.liq,amtA:P.amtA,amtB:P.amtB,lo:P.lo,hi:P.hi,fee:P.fee}));
if(!P)process.exit(0);
// swap volume to generate fees? skip; test harvest (0 fees ok)
log("HARV",JSON.stringify(await send(E.txHarvest(P,OW))));
const ti=E.txIncrease(P,a/2,b/2,50);for(const x of await E.needTxs("BASE",OW,ti,P.npm,x=>x))log("APPROVE2",JSON.stringify(await send(x)));
log("INC",JSON.stringify(await send(ti)));P=(await getP())[0];log("POS2",P.liq,P.usd);
log("DEC",JSON.stringify(await send(E.txDecrease(P,OW,50,50))));P=(await getP())[0];log("POS3",P.liq,P.usd);
log("CLOSE",JSON.stringify(await send(E.txClose(P,OW,50))));const Pa=(await getP());log("POS4",Pa.length);
