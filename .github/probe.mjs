import fs from "fs";
eval(fs.readFileSync("evm-vault.js","utf8"));const V=globalThis.kzVault;
const L=await V.aaveMarkets();const v3=L.filter(x=>!x.v4),v4=L.filter(x=>x.v4);
console.log("V3",v3.length,[...new Set(v3.map(x=>x.chain+" "+x.name))].join(" | "));
console.log("V4",v4.length,v4.map(x=>x.name+" "+x.sym+" "+x.apy.toFixed(2)+"%").join(" | "));
const rpc=async(m,p)=>{const r=await fetch("http://127.0.0.1:8545",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)throw new Error(m+": "+JSON.stringify(j.error));return j.result};
const W="0x28C6c06298d514Db089934071355E5743bf21d60";await rpc("anvil_impersonateAccount",[W]);await rpc("anvil_setBalance",[W,"0x56BC75E2D63100000"]);
const send=async t=>{const h=await rpc("eth_sendTransaction",[{from:W,to:t.to,data:t.data,value:t.value||"0x0",gas:"0x1E8480"}]);let r=null;for(let i=0;i<60&&!r;i++){r=await rpc("eth_getTransactionReceipt",[h]);if(!r){await rpc("evm_mine",[]).catch(()=>{});await new Promise(z=>setTimeout(z,1000))}}return r&&r.status};
const it=v4.find(x=>x.sym==="USDC"&&/Main/.test(x.name));console.log("IT",JSON.stringify(it));
const raw=10000000n;const tx=await V.depositTx(it,W,raw,false);
console.log("APPROVE",await send({to:it.asset,data:V.approveData(tx.spender,raw)}));
console.log("SUPPLY",await send(tx));
// leer posición en el fork: llamada a getUserSuppliedAssets(reserveId,user) desconocida -> usar balance de USDC del spoke antes/después
const W2=await V.withdrawTxs({v4:true,spoke:it.spoke,rid:it.rid,raw:raw.toString()},W,100,false);console.log("WITHDRAW",await send(W2[0]));
const W3=await V.withdrawTxs({v4:true,spoke:it.spoke,rid:it.rid,raw:raw.toString()},W,50,false);console.log("WITHDRAW-AGAIN(should fail or 0)",await send(W3[0]).catch(e=>String(e).slice(0,150)));
