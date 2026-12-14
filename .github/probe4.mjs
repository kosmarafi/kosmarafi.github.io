import * as W from "@solana/web3.js";
const V=await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/vaults")).json();
const fam=s=>/SOL$/i.test(s)?"SOL":/USD/i.test(s)?"USD":s;
for(const v of V){const s=v.supplyToken,b=v.borrowToken;if(fam(s.uiSymbol||s.symbol)===fam(b.uiSymbol||b.symbol)&&(s.address!==b.address))console.log("LP",v.id,s.uiSymbol||s.symbol,"->",b.uiSymbol||b.symbol,"cf",v.collateralFactor,"lt",v.liquidationThreshold,"sr",v.supplyRate,"br",v.borrowRate,"stk",s.stakingApr,"borrowable",v.borrowable,"type",v.type)}
const {getFlashloanIx}=await import("@jup-ag/lend/flashloan");
const C=new W.Connection("https://api.mainnet-beta.solana.com","confirmed");
const u=new W.PublicKey("5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9");
try{const BN=(await import("bn.js")).default;const r=await getFlashloanIx({connection:C,signer:u,amount:new BN(1000000000),asset:new W.PublicKey("So11111111111111111111111111111111111111112")});
console.log("FL keys",Object.keys(r),JSON.stringify(Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Array.isArray(v)?v.length:typeof v]))));
for(const k of Object.keys(r)){const x=r[k];const L=Array.isArray(x)?x:[x];L.forEach((ix,i)=>ix&&ix.programId&&console.log("IX",k,i,ix.programId.toBase58(),ix.keys.length,ix.data.length))}}catch(e){console.log("FLERR",e.message)}
