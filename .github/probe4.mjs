import fs from "fs";import * as W from "@solana/web3.js";
globalThis.window=globalThis;globalThis.btoa=globalThis.btoa||(s=>Buffer.from(s,"binary").toString("base64"));
eval(fs.readFileSync("borrow.js","utf8"));const B=globalThis.kzBorrow;
const C=new W.Connection("https://api.mainnet-beta.solana.com","confirmed");
const V=await B.jupLend();const sl=50;
const quote=async(i,o,a)=>{await new Promise(z=>setTimeout(z,1500));const r=await fetch(`https://lite-api.jup.ag/swap/v1/quote?inputMint=${i}&outputMint=${o}&amount=${a}&slippageBps=${sl}&maxAccounts=20`);const j=await r.json();if(!j.outAmount)throw new Error("quote "+JSON.stringify(j).slice(0,200));return j};
let SIG="";
const swapIxs=async q=>{await new Promise(z=>setTimeout(z,1500));const r=await fetch("https://lite-api.jup.ag/swap/v1/swap-instructions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({quoteResponse:q,userPublicKey:SIG,wrapAndUnwrapSol:false,dynamicComputeUnitLimit:false})});const j=await r.json();if(!j.swapInstruction)throw new Error("si "+JSON.stringify(j).slice(0,200));return{ixs:[].concat(j.setupInstructions||[],[j.swapInstruction],j.cleanupInstruction?[j.cleanupInstruction]:[],j.otherInstructions||[]),alts:j.addressLookupTableAddresses||[]}};
const progOf=async m=>(await C.getAccountInfo(new W.PublicKey(m))).owner.toBase58();
async function sim(o,lbl){try{SIG=o.signer;const t=await B.loopTx(Object.assign({W,slipBps:sl,quote,swapIxs,progOf},o));
 const ix=t.ixs.map(i=>new W.TransactionInstruction({programId:new W.PublicKey(i.programId),keys:i.accounts.map(a=>({pubkey:new W.PublicKey(a.pubkey),isSigner:a.isSigner,isWritable:a.isWritable})),data:Buffer.from(i.data,"base64")}));
 const alts=[];for(const a of [...new Set(t.alts)]){const r=await C.getAddressLookupTable(new W.PublicKey(a));if(r.value)alts.push(r.value)}
 const bh=(await C.getLatestBlockhash()).blockhash;let tx,size;
 try{tx=new W.VersionedTransaction(new W.TransactionMessage({payerKey:new W.PublicKey(o.signer),recentBlockhash:bh,instructions:[W.ComputeBudgetProgram.setComputeUnitLimit({units:1400000}),...ix]}).compileToV0Message(alts));size=tx.serialize().length}catch(e){console.log("SIM",lbl,"SIZE-EXC",e.message);return}
 const s=await C.simulateTransaction(tx,{sigVerify:false,replaceRecentBlockhash:true});
 console.log("SIM",lbl,"nix",ix.length,"alts",alts.length,"size",size,"debt",t.debt+"","col",t.col+"","err",JSON.stringify(s.value.err),"cu",s.value.unitsConsumed,(s.value.logs||[]).filter(l=>/rror|fail|insufficient/i.test(l)).slice(-3).join(" | "))}catch(e){console.log("SIM",lbl,"EXC",e.message)}}
for(const L of [2,3]){for(const id of [4,5]){const v=V.find(x=>x.id===id);console.log("APY",v.col,v.bor,L,B.loopApy(v,L).toFixed(2),"max",B.loopMaxL(v),"stk",v.stk,"b",v.bApy);
 await sim({signer:"5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9",v,pay:"debt",pRaw:1000000000n,L},"open "+v.col+" x"+L)}}
const v7=V.find(x=>x.id===7);console.log("APY syrup",B.loopApy(v7,3).toFixed(2),B.loopApy(v7,5).toFixed(2));
// close: a real position (6nvz.. SOL/USDC is not a loop); find a JupSOL position holder via positions API not possible; skip
