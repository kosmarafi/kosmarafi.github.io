import * as W from "@solana/web3.js";import BN from "bn.js";import { createRequire } from "module";const require=createRequire(import.meta.url);const M=require("@meteora-ag/dlmm");
const DLMM=(M.DLMM&&M.DLMM.create)?M.DLMM:(M.default&&M.default.create)?M.default:(M.default&&M.default.default)||M;console.log("DLMMKEYS",Object.keys(M).slice(0,8).join(","),typeof DLMM.getAllLbPairPositionsByUser);const C=new W.Connection("https://api.mainnet-beta.solana.com","confirmed");
const sigs=(await C.getSignaturesForAddress(new W.PublicKey("LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo"),{limit:60})).filter(x=>!x.err).map(x=>x.signature);
const seen=new Set();let found=null;
for(const s of sigs){if(found)break;try{await new Promise(z=>setTimeout(z,600));const t=await C.getTransaction(s,{maxSupportedTransactionVersion:0});const u=t.transaction.message.staticAccountKeys[0].toBase58();if(seen.has(u))continue;seen.add(u);
 const map=await DLMM.getAllLbPairPositionsByUser(C,new W.PublicKey(u));for(const [k,info] of map){const p=(info.lbPairPositionsData||[])[0];if(p){found={u,pair:k.toBase58?k.toBase58():String(k),pos:p.publicKey.toBase58()};break}}}catch(e){console.log("ERR",e.message.slice(0,100))}}
console.log("FOUND",JSON.stringify(found));
if(found){const d=await DLMM.create(C,new W.PublicKey(found.pair));const pos=await d.getPosition(new W.PublicKey(found.pos)),pd=pos.positionData;
 let txs=await d.removeLiquidity({user:new W.PublicKey(found.u),position:pos.publicKey,fromBinId:pd.lowerBinId,toBinId:pd.upperBinId,bps:new BN(10000),shouldClaimAndClose:true});
 txs=[].concat(txs);console.log("NTX",txs.length);const {blockhash}=await C.getLatestBlockhash();
 for(const [i,t] of txs.entries()){try{const msg=new W.TransactionMessage({payerKey:new W.PublicKey(found.u),recentBlockhash:blockhash,instructions:t.instructions}).compileToV0Message();const v=new W.VersionedTransaction(msg);const b=v.serialize();console.log("TX",i,"ix",t.instructions.length,"size",b.length);
  if(i===0){const s=await C.simulateTransaction(v,{sigVerify:false,replaceRecentBlockhash:true});console.log("SIM0",JSON.stringify(s.value.err),(s.value.logs||[]).filter(l=>/rror|fail/i.test(l)).slice(-2).join("|"))}}catch(e){console.log("TXERR",i,e.message)}}}
