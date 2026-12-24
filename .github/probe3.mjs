import fs from "fs";
new Function(fs.readFileSync(".github/evm-pos-test.js","utf8"))();
const K=globalThis.kzEvmPos,R="http://127.0.0.1:8547";K.CH.ARB.rpc=[R];
const rpc=async(m,p)=>{const r=await (await fetch(R,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})})).json();if(r.error)throw new Error(JSON.stringify(r.error));return r.result};
const L=await K.fdxVaults("ARB");console.log("VAULTS",L.length,L.map(x=>x.coins.map(c=>c.sym).join("/")+"#"+x.vid+"(t"+x.type+") apr="+x.apr.toFixed(2)+" tvl="+Math.round(x.tvl)).join(" | "));
const user="0x1111111111111111111111111111111111111234";await rpc("anvil_setBalance",[user,"0x"+(10n**19n).toString(16)]);
const send=async(tx,lbl)=>{const h=await rpc("eth_sendTransaction",[{from:user,to:tx.to,data:tx.data,value:tx.value||"0x0",gas:"0x2dc6c0"}]);let rc=null;for(let i=0;i<20&&!rc;i++){rc=await rpc("eth_getTransactionReceipt",[h]);if(!rc)await new Promise(r=>setTimeout(r,500))}console.log("TX",lbl,rc.status,"gas",parseInt(rc.gasUsed,16));return rc};
for(const want of [["sUSDai","USDC"],["wstETH","ETH"]]){
 const I=L.find(x=>x.coins[0].sym===want[0]&&x.coins[1].sym===want[1])||L.find(x=>x.coins.some(c=>c.sym===want[1]));if(!I){console.log("NOVAULT",want);continue}
 console.log("I",I.vault,I.type,I.dex,I.coins.map(c=>c.sym+":"+c.a).join(" "),"shareUsd",I.shareUsd);
 const ethIdx=I.coins.findIndex(c=>c.a===K.EEE);
 let amts;
 if(ethIdx>=0){amts=I.coins.map((c,i)=>i===ethIdx?10n**18n:0n)}
 else{ /* dar USDT0 al usuario desde un holder: impersonar el vault de Fluid Liquidity */ const liq="0x52aa899454998be5b000ad077a46bbe360f4e497";const c=I.coins[1];await rpc("anvil_setBalance",[liq,"0x"+(10n**18n).toString(16)]);
   const h=await rpc("eth_sendTransaction",[{from:liq,to:c.a,data:"0xa9059cbb"+user.slice(2).padStart(64,"0")+(1000n*10n**BigInt(c.dec)).toString(16).padStart(64,"0"),gas:"0x30d40"}]);await new Promise(r=>setTimeout(r,1500));console.log("FUND",JSON.stringify(await rpc("eth_getTransactionReceipt",[h])||{}).slice(0,60));
   amts=[0n,1000n*10n**BigInt(c.dec)]}
 const sh=await K.fdxQuoteIn(I,amts);console.log("QUOTEIN shares",sh.toString(),"usd≈",Number(sh)/1e18*I.shareUsd);
 const tx=K.txFdxAdd(I,amts,sh*99n/100n,0);const need=await K.needTxs("ARB",user,tx,tx.spender,()=>"");for(const n of need)await send(n,n.lbl);
 try{await rpc("eth_call",[{from:user,to:tx.to,data:tx.data,value:tx.value,gas:"0x2dc6c0"},"latest"])}catch(e){console.log("CALLERR",e.message.slice(0,400))}
 for(const ms of [0n,sh*99n/100n]){const t2=K.txFdxAdd(I,amts,ms,0);try{await rpc("eth_call",[{from:user,to:t2.to,data:t2.data,value:t2.value,gas:"0x2dc6c0"},"latest"]);console.log("CALLOK min",ms.toString())}catch(e){console.log("CALLERR2 min",ms.toString(),e.message.slice(0,300))}}
 console.log("DATA",tx.data.slice(0,10),tx.value);
 await send(tx,"deposit");
 const r1=await K._calls("ARB",[["0xa5c3e16523eeeddcc34706b0e6be88b4c6ea95cc","0xc67b5093"+user.slice(2).padStart(64,"0")]]);console.log("RAWNFT",JSON.stringify(r1).slice(0,400));
 try{const id=BigInt("0x"+r1[0].slice(-64));const r3=await K._calls("ARB",[["0xa5c3e16523eeeddcc34706b0e6be88b4c6ea95cc","0x1949138e"+id.toString(16).padStart(64,"0")],["0xaa21a86030eaa16546a759d2d10fd3bf9d053bc7","0x5bbf0e14"+(32).toString(16).padStart(64,"0")+"1".padStart(64,"0")+id.toString(16).padStart(64,"0")]]);console.log("RAW3",JSON.stringify(r3).slice(0,1200))}catch(e){console.log("ERR3",e.message)}
 try{const fac="0x324c5dc1fc42c7a4d43d92df1eba58a54d13bf2d";const r2=await K._calls("ARB",[[fac,"0x70a08231"+user.slice(2).padStart(64,"0")]]);console.log("FACBAL",r2)}catch(e){console.log("FACERR",e.message)}
 const u=await K.fdxUser(I,user);console.log("USER nft",u.nft.toString(),"shares",u.lp.toString(),"usd",u.usd);
 const P=await K.fdxPositions("ARB",user);console.log("POS",JSON.stringify(P.map(p=>[p.pair,p.usd.toFixed(2),p.mint])));
 const out=ethIdx>=0?ethIdx:1;const half=u.lp/2n,q1=await K.fdxQuoteOut(I,half,out);console.log("QUOTEOUT half",q1.toString());
 await send(K.txFdxRemove(I,user,half,out,q1*99n/100n,u.nft,false),"withdraw50");
 const u2=await K.fdxUser(I,user);const q2=await K.fdxQuoteOut(I,u2.lp,out);console.log("LEFT",u2.lp.toString(),"quote",q2.toString());
 await send(K.txFdxRemove(I,user,u2.lp,out,q2*99n/100n,u2.nft,true),"withdrawAll");
 const u3=await K.fdxUser(I,user);console.log("AFTER",u3.lp.toString());
}
