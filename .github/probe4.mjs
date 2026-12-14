import * as W from "@solana/web3.js";
import BN from "bn.js";
const {getFlashloanIx}=await import("@jup-ag/lend/flashloan");
const C=new W.Connection("https://api.mainnet-beta.solana.com","confirmed");
const u=new W.PublicKey("5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9");
const V=await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/vaults")).json();
const A={};V.forEach(v=>{A[v.borrowToken.address]=v.borrowToken.uiSymbol||v.borrowToken.symbol});
const out={};
for(const m of Object.keys(A)){try{await new Promise(z=>setTimeout(z,700));const r=await getFlashloanIx({connection:C,signer:u,amount:new BN(1000),asset:new W.PublicKey(m)});
 const f=ix=>({p:ix.programId.toBase58(),k:ix.keys.map(k=>[k.pubkey.equals(u)?"$S":k.pubkey.toBase58(),k.isSigner?1:0,k.isWritable?1:0]),d:Buffer.from(ix.data).toString("hex")});
 out[m]={s:A[m],b:f(r.borrowIx),r:f(r.paybackIx),fee:r.feeAmount.toString(),su:r.setupIxs.length,cl:r.cleanupIxs.length}}catch(e){out[m]={err:e.message}}}
console.log("FLT "+JSON.stringify(out));
