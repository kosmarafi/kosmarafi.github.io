V=0x6c10bf4e658c1e247f84d2190ee59f26e9723919
U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
R=fb6db00f8dc3909c11ae836e7d8d249869d4a154
A=$(printf '%064x' 1000000)
AP=0x095ea7b3000000000000000000000000${V:2}$A
D=0x6e553f65${A}000000000000000000000000$R
curl -s -X POST https://api.relay.link/quote -H 'content-type: application/json' -d '{"user":"6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"1000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]}' > q.json
node -e 'const j=require("./q.json");const s=j.steps[0];console.log(JSON.stringify(Object.assign({},s,{items:undefined})));const it=s.items[0];console.log("itemkeys",Object.keys(it),JSON.stringify(it.check));const ix=it.data.instructions;console.log("nix",ix.length,ix.map(i=>i.programId+":"+i.data.slice(0,20)+"("+i.data.length+")").join(" | "));console.log("luts",it.data.addressLookupTableAddresses);console.log("in",j.details.currencyIn.amount)'
cd /tmp && npm i -s @solana/web3.js@1.98.0 >/dev/null 2>&1; cd - >/dev/null
cat > sim.cjs <<'JS'
const W=require("/tmp/node_modules/@solana/web3.js");const j=require("./q.json");const it=j.steps[0].items[0].data;
const RPC="https://api.mainnet-beta.solana.com";
const rc=async(m,p)=>{const r=await fetch(RPC,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const x=await r.json();if(x.error)throw new Error(JSON.stringify(x.error));return x.result};
(async()=>{const hexOrB64=d=>/^[0-9a-f]*$/i.test(d)?Uint8Array.from(Buffer.from(d,"hex")):Uint8Array.from(Buffer.from(d,"base64"));
const ixs=it.instructions.map(i=>new W.TransactionInstruction({programId:new W.PublicKey(i.programId),keys:i.keys.map(k=>({pubkey:new W.PublicKey(k.pubkey),isSigner:k.isSigner,isWritable:k.isWritable})),data:hexOrB64(i.data)}));
const alts=[];for(const a of it.addressLookupTableAddresses||[]){const ai=await rc("getAccountInfo",[a,{encoding:"base64"}]);const raw=Buffer.from(ai.value.data[0],"base64");const ad=[];for(let o=56;o+32<=raw.length;o+=32)ad.push(new W.PublicKey(raw.slice(o,o+32)));alts.push(new W.AddressLookupTableAccount({key:new W.PublicKey(a),state:{deactivationSlot:BigInt("18446744073709551615"),lastExtendedSlot:0,lastExtendedSlotStartIndex:0,authority:undefined,addresses:ad}}))}
const bh=await rc("getLatestBlockhash",[{commitment:"confirmed"}]);
const tx=new W.VersionedTransaction(new W.TransactionMessage({payerKey:new W.PublicKey("6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj"),recentBlockhash:bh.value.blockhash,instructions:ixs}).compileToV0Message(alts));
console.log("size",tx.serialize().length);
const bal=await rc("getBalance",["6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj"]);console.log("bal",bal.value);
const s=await rc("simulateTransaction",[Buffer.from(tx.serialize()).toString("base64"),{encoding:"base64",sigVerify:false,replaceRecentBlockhash:true,commitment:"confirmed"}]);console.log("sim err",JSON.stringify(s.value.err),(s.value.logs||[]).slice(-4).join(" || "))})().catch(e=>console.log("E",e.message))
JS
node sim.cjs
RID=$(node -e 'console.log(require("./q.json").steps[0].requestId)'); curl -s "https://api.relay.link/intents/status/v2?requestId=$RID"; echo
