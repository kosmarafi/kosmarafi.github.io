import fs from "fs";
globalThis.window=globalThis;
eval(fs.readFileSync("borrow.js","utf8"));
const B=kzBorrow,FU={1:"http://127.0.0.1:8545",8453:"http://127.0.0.1:8546"};
B.CHX[1].rpc=[FU[1]];B.CHX[8453].rpc=[FU[8453]];
const U="0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266",FEE="0xfb6db00f8dc3909c11ae836e7d8d249869d4a154";
const rpc=async(c,m,p)=>{const r=await fetch(FU[c],{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+": "+JSON.stringify(j.error).slice(0,400));return j.result};
const p64=x=>BigInt(x).toString(16).padStart(64,"0");
const bal=async(c,t,a)=>BigInt(await rpc(c,"eth_call",[{to:t,data:"0x70a08231"+p64(a)},"latest"]));
async function run(c,txs){for(const t of txs){const tx={from:U,to:t.to,data:t.data,value:t.value||"0x0",gas:t.gas||"0x"+(600000).toString(16)};let h;try{h=await rpc(c,"eth_sendTransaction",[tx])}catch(e){console.log("  FAIL send",t.lbl,e.message);try{await rpc(c,"eth_call",[tx,"latest"])}catch(z){console.log("  call:",z.message)}return false}
 let r=null;for(let i=0;i<40&&!r;i++){r=await rpc(c,"eth_getTransactionReceipt",[h]);if(!r)await new Promise(z=>setTimeout(z,300))}
 console.log("  ",t.lbl,r&&r.status,"gas",r&&parseInt(r.gasUsed,16));if(!r||r.status!=="0x1"){try{await rpc(c,"eth_call",[tx,"latest"])}catch(z){console.log("  revert:",z.message)}return false}}return true}
const L=await B.mLoops();console.log("loops",L.length);L.slice(0,40).forEach(v=>console.log(" ",v.chain,v.col+"/"+v.bor,"lltv",v.lltv,"y",v.y.toFixed(2),"b",v.bApy.toFixed(2),"maxL",B.mMaxL(v),"apy@3",(v.y*3-v.bApy*2).toFixed(2),"liq",Math.round(v.liq)));
async function test(c,pick,pay,amt,Lx,prep){
 const v=L.filter(x=>x.chain===c&&pick(x)).sort((a,b)=>b.liq-a.liq)[0];if(!v){console.log("no market",c);return}
 console.log("== test",c,v.col+"/"+v.bor,"lltv",v.lltv,"pay",pay,"L",Lx);
 if(prep)await prep(v);
 const f0=await bal(c,pay==="bor"?v.bm:v.cm,FEE),fb0=await bal(c,v.bm,FEE),fc0=await bal(c,v.cm,FEE);
 const o=await B.mLeverTx({v,user:U,pay,amt,L:Lx,slipPpm:5000,native:pay==="bor"&&v.bm.toLowerCase()===B.ZXB&&false});
 console.log("  buy",o.buy,"maxSell",o.maxSell,"maxBor",o.maxBor,"ltv",o.ltv.toFixed(4),"hf",o.hf.toFixed(3),"fee",o.fee,"zx",o.zxFee,"txs",o.txs.map(t=>t.lbl).join(","));
 if(!await run(c,o.txs))return;
 let s=await B.mState(v,U);console.log("  after: col",s.col,"debt",s.debt,"auth",s.auth,"x",(Number(s.col)*Number(s.P)/1e36/(Number(s.col)*Number(s.P)/1e36-Number(s.debt))).toFixed(2));
 console.log("  fee to Kosmara (loan token)",(await bal(c,v.bm,FEE))-fb0);
 const cb0=await bal(c,v.cm,U),lb0=await bal(c,v.bm,U);
 const k=await B.mCloseTx({v,user:U,slipPpm:5000});console.log("  close: debt",k.debt,"maxSell",k.maxSell,"col",k.col,"fee",k.fee,"txs",k.txs.map(t=>t.lbl).join(","));
 if(!await run(c,k.txs))return;
 s=await B.mState(v,U);console.log("  after close: col",s.col,"debt",s.debt,"bsh",s.bsh,"auth",s.auth,"got col",(await bal(c,v.cm,U))-cb0,"got loan",(await bal(c,v.bm,U))-lb0,"fee col",(await bal(c,v.cm,FEE))-fc0);
}
const WETH={1:"0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",8453:"0x4200000000000000000000000000000000000006"};
// Base: pay WETH (wrap first)
try{await test(8453,v=>/wstETH|cbETH|weETH/.test(v.col)&&v.bor==="WETH","bor",5n*10n**17n,3,async v=>{await run(8453,[{to:WETH[8453],data:"0xd0e30db0",value:"0x"+(10n**18n).toString(16),lbl:"wrap"}])})}catch(e){console.log("ERR base",e.message)}
// Base: pay WETH with native ETH
try{const v=L.filter(x=>x.chain===8453&&/wstETH|cbETH|weETH/.test(x.col)&&x.bor==="WETH").sort((a,b)=>b.liq-a.liq)[0];const o=await B.mLeverTx({v,user:U,pay:"bor",amt:3n*10n**17n,L:2,slipPpm:5000,native:true});console.log("== native",o.txs.map(t=>t.lbl+":"+t.value).join(","));await run(8453,o.txs);const s=await B.mState(v,U);console.log("  native after col",s.col,"debt",s.debt);const k=await B.mCloseTx({v,user:U,slipPpm:5000});await run(8453,k.txs);console.log("  closed",(await B.mState(v,U)).debt)}catch(e){console.log("ERR native",e.message)}
// Ethereum: pay wstETH (stake ETH -> wstETH)
try{await test(1,v=>v.col==="wstETH"&&v.bor==="WETH","col",10n**18n,5,async v=>{await run(1,[{to:v.cm,data:"0x",value:"0x"+(2n*10n**18n).toString(16),lbl:"get wstETH",gas:"0x"+(300000).toString(16)}]);console.log("  wstETH bal",await bal(1,v.cm,U))})}catch(e){console.log("ERR eth",e.message)}
// Ethereum stable: sUSDS/USDT pay USDT? needs USDT; skip
//r2
