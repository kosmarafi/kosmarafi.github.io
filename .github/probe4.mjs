import fs from "fs";
import * as W from "@solana/web3.js";
globalThis.window=globalThis;eval(fs.readFileSync("borrow.js","utf8"));const B=globalThis.kzBorrow;
const C=new W.Connection("https://api.mainnet-beta.solana.com","confirmed");
const V=await B.jupLend();console.log("V",V.length,JSON.stringify(V.slice(0,3)));
const progOf=async m=>(await C.getAccountInfo(new W.PublicKey(m))).owner.toBase58();
async function sim(signer,vid,pid,col,debt,lbl,extra){
 try{await new Promise(z=>setTimeout(z,4000));const v=V.find(x=>x.id===vid);const j=await B.jlTx(W,signer,v,pid,col,debt,progOf,extra);
 const ix=j.ixs.map(i=>new W.TransactionInstruction({programId:new W.PublicKey(i.programId),keys:i.accounts.map(a=>({pubkey:new W.PublicKey(a.pubkey),isSigner:a.isSigner,isWritable:a.isWritable})),data:Buffer.from(i.data,"base64")}));
 const alts=[];for(const a of j.alts){const r=await C.getAddressLookupTable(new W.PublicKey(a));if(r.value)alts.push(r.value)}
 const bh=(await C.getLatestBlockhash()).blockhash;
 const tx=new W.VersionedTransaction(new W.TransactionMessage({payerKey:new W.PublicKey(signer),recentBlockhash:bh,instructions:[W.ComputeBudgetProgram.setComputeUnitLimit({units:1000000}),...ix]}).compileToV0Message(alts));
 const s=await C.simulateTransaction(tx,{sigVerify:false,replaceRecentBlockhash:true});
 console.log("SIM",lbl,"nft",j.nftId,"nix",ix.length,"size",tx.serialize().length,"err",JSON.stringify(s.value.err),(s.value.logs||[]).filter(l=>/rror|fail|insufficient/i.test(l)).slice(-3).join(" | "))}catch(e){console.log("SIM",lbl,"EXC",e.message)}}
const P=await B.jlPositions("6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj");console.log("POS",JSON.stringify(P.map(p=>[p.id,p.vaultId,p.csym,p.col,p.bsym,p.debt,+p.acc.hf.toFixed(3)])));
const u="6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj",bal=await C.getBalance(new W.PublicKey(u));console.log("SOLBAL",bal/1e9);
await sim(u,1,0,20000000,1100000,"new 0.02 SOL + 1.1 USDC");
if(P[0]){const p=P[0];await sim(u,p.vaultId,p.id,0,1000000,"borrow more 1");await sim(u,p.vaultId,p.id,0,-1000000,"repay 1");await sim(u,p.vaultId,p.id,10000000,0,"add col");await sim(u,p.vaultId,p.id,0,B.JMAX,"repay max");await sim(u,p.vaultId,p.id,-10000000,0,"withdraw col 0.01")}
