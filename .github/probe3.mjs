import fs from "fs";
globalThis.window=globalThis;
eval(fs.readFileSync("borrow.js","utf8"));
const B=globalThis.kzBorrow,log=(...a)=>console.log(...a);
// 1) Datos reales
let t0=Date.now(),M=await B.markets(true);const k={};M.forEach(m=>{const x=m.pf||(m.v4?"V4":"Aave");k[x]=(k[x]||0)+1});
log("MK",JSON.stringify(k),"ms",Date.now()-t0,"ERR",JSON.stringify(B.forkErr()));
for(const pf of ["Spark","Compound","Morpho"]){for(const m of M.filter(m=>m.pf===pf).slice(0,pf==="Compound"?9:3))log("M",pf,m.cn,m.name,JSON.stringify(m.R.slice(0,5).map(r=>[r.sym,r.dec,+r.px.toFixed(3),r.bApy!=null?+r.bApy.toFixed(2):null,+r.ltv.toFixed(3),+r.lt.toFixed(3),r.canCol,r.canBor,Math.round(r.liq),Math.round(r.tvl||0)])))}
// 2) Fork
const ACC="0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
B.CHX[1].rpc=["http://127.0.0.1:8545"];B.CHX[8453].rpc=["http://127.0.0.1:8546"];
M=await B.markets(true);
async function rpc(c,m,p){return B.rpc(c,m,p)}
async function send(c,t,lbl){const h=await rpc(c,"eth_sendTransaction",[{from:ACC,to:t.to,data:t.data,value:t.value||"0x0",gas:"0x1E8480"}]);let r=null;for(let i=0;i<40&&!r;i++){r=await rpc(c,"eth_getTransactionReceipt",[h]);if(!r)await new Promise(z=>setTimeout(z,250))}log("TX",c,lbl||t.lbl,r&&r.status);if(!r||r.status!=="0x1")throw new Error("fallo "+(lbl||t.lbl));}
async function run(c,L,lbl){for(const t of L)await send(c,t,lbl)}
const W={1:"0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",8453:"0x4200000000000000000000000000000000000006"};
async function prep(c){await rpc(c,"anvil_setBalance",[ACC,"0x"+(100n*10n**18n).toString(16)]);await send(c,B.wrapTx(W[c],10n*10n**18n),"wrap")}
const pos=async(lbl)=>{const L=await B.userPositions(ACC);log("POS",lbl,JSON.stringify(L.map(g=>[g.kind||"aave",g.name,g.debt.map(d=>[d.sym,+d.amt.toFixed(4)]),g.col.map(x=>[x.sym,+x.amt.toFixed(4)]),g.acc&&[+(g.acc.hf).toFixed(3),Math.round(g.acc.col),Math.round(g.acc.debt),+g.acc.lt.toFixed(3)]])))};
async function flow(m,cSym,bSym,camt,bamt){
 const c=m.chain,cr=m.R.find(r=>r.canCol&&r.sym===cSym),br=m.R.find(r=>r.canBor&&r.sym===bSym);if(!cr||!br){log("SKIP",m.name,cSym,bSym);return}
 const sp=B.spender(m),ca=B.raw(camt,cr.dec),ba=B.raw(bamt,br.dec);
 await send(c,B.approveTx(cr.asset,sp,ca));await run(c,await B.opSupply(m,cr,ca,ACC));await run(c,await B.opBorrow(m,br,ba,ACC));
 log("ACCT",m.name,JSON.stringify(await B.acct(m,ACC)));
 return {m,cr,br,sp,c}}
const ER=[];
async function tryit(n,f){try{await f()}catch(e){ER.push(n+": "+e.message);log("ERRF",n,e.message)}}
// Base: Comet USDC, Morpho WETH/USDC, Aave v3 base (extra USDC)
await prep(8453);
let F1,F2;
await tryit("comet",async()=>{F1=await flow(M.find(m=>m.pf==="Compound"&&m.chain===8453&&m.R[0].sym==="USDC"),"WETH","USDC","1","100")});
await tryit("morpho",async()=>{F2=await flow(M.filter(m=>m.pf==="Morpho"&&m.chain===8453&&m.R[0].sym==="USDC"&&m.R[1].sym==="WETH").sort((a,b)=>b.R[0].liq-a.R[0].liq)[0],"WETH","USDC","1","100")});
await tryit("aave-extra",async()=>{const a=M.find(m=>!m.kind&&!m.v4&&m.chain===8453&&!m.sub);await flow(a,"WETH","USDC","1","60")});
await pos("base-open");
const USDC="0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
await tryit("comet-repay",async()=>{const {m,br,sp,c}=F1;await send(c,B.approveTx(USDC,sp,B.MAXU));await run(c,await B.opRepay(m,br,"max",ACC));await run(c,await B.opWithdraw(m,F1.cr,"max",ACC))});
await tryit("morpho-repay",async()=>{const {m,br,sp,c}=F2;await send(c,B.approveTx(USDC,sp,B.MAXU));await run(c,await B.opRepay(m,br,"max",ACC));await run(c,await B.opWithdraw(m,F2.cr,"max",ACC))});
await pos("base-closed");
// Ethereum: Spark WETH -> DAI (+ Aave DAI extra)
await prep(1);
let F3;
await tryit("spark",async()=>{F3=await flow(M.find(m=>m.pf==="Spark"),"WETH","DAI","1","100")});
await tryit("aave-dai",async()=>{const a=M.find(m=>!m.kind&&!m.v4&&m.chain===1&&!m.sub);await flow(a,"WETH","DAI","1","20")});
await pos("eth-open");
await tryit("spark-repay",async()=>{const {m,br,sp,c}=F3;await send(c,B.approveTx(br.asset,sp,B.MAXU));await run(c,await B.opRepay(m,br,"max",ACC));await run(c,await B.opWithdraw(m,F3.cr,"max",ACC))});
await pos("eth-closed");
log("DONE",JSON.stringify(ER));
