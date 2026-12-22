import crypto from "crypto";
const S="https://solana-rpc.publicnode.com",DL="LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo";
const A="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";const b58=u=>{let n=0n;for(const x of u)n=n*256n+BigInt(x);let s="";while(n>0n){s=A[Number(n%58n)]+s;n/=58n}for(const x of u){if(x===0)s="1"+s;else break}return s};
const b58d=s=>{let n=0n;for(const c of s)n=n*58n+BigInt(A.indexOf(c));const o=[];while(n>0n){o.unshift(Number(n&255n));n>>=8n}for(const c of s){if(c==="1")o.unshift(0);else break}return Buffer.from(o)};
const rpc=async(m,p)=>{const r=await fetch(S,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});const j=await r.json();if(j.error)console.log("err",m,j.error.message);return j.result};
const P=(1n<<255n)-19n;function mp(b,e,m){let r=1n;b%=m;while(e>0n){if(e&1n)r=r*b%m;b=b*b%m;e>>=1n}return r}const D=((P-121665n)*mp(121666n,P-2n,P))%P;
const onC=h=>{let y=0n;for(let i=31;i>=0;i--)y=(y<<8n)|BigInt(i===31?h[i]&127:h[i]);y%=P;const y2=y*y%P,u=(y2-1n+P)%P,v=(D*y2+1n)%P,uv=u*v%P;return uv===0n||mp(uv,(P-1n)/2n,P)===1n};
const pda=(seeds,prog)=>{for(let b=255;b>=0;b--){const h=crypto.createHash("sha256").update(Buffer.concat([...seeds,Buffer.from([b]),b58d(prog),Buffer.from("ProgramDerivedAddress")])).digest();if(!onC(h))return b58(h)}};
const PAIR="5rCf1DM8LjKTw4YqhnoLcngyZYeNnQqztScTogYHAS6";
const pa=Buffer.from((await rpc("getAccountInfo",[PAIR,{encoding:"base64"}])).value.data[0],"base64");const act=pa.readInt32LE(76),step=pa.readUInt16LE(80);
const idx=Math.floor(act/70);const ib=Buffer.alloc(8);ib.writeBigInt64LE(BigInt(idx));
const ba=pda([Buffer.from("bin_array"),b58d(PAIR),ib],DL);console.log("active",act,"idx",idx,"binArray",ba);
const bd=Buffer.from((await rpc("getAccountInfo",[ba,{encoding:"base64"}])).value.data[0],"base64");console.log("len",bd.length,"index",bd.readBigInt64LE(8),"pair ok",b58(bd.slice(24,56))===PAIR);
const lo=idx*70;for(const k of [act-lo-1,act-lo,act-lo+1]){const o=56+k*144;console.log("bin",lo+k,"X",bd.readBigUInt64LE(o),"Y",bd.readBigUInt64LE(o+8),"supply",bd.readBigUInt64LE(o+32)+(bd.readBigUInt64LE(o+40)<<64n))}
// find a position from recent txs of the pair
const sg=await rpc("getSignaturesForAddress",[PAIR,{limit:40}]);let found=0;
for(const s of sg){if(found>1)break;const tx=await rpc("getTransaction",[s.signature,{encoding:"json",maxSupportedTransactionVersion:0}]);if(!tx)continue;const keys=tx.transaction.message.accountKeys.concat((tx.meta.loadedAddresses||{}).writable||[]);
 const ai={value:[]};for(let c=0;c<Math.min(keys.length,60);c+=10){const r=await rpc("getMultipleAccounts",[keys.slice(c,c+10),{encoding:"base64",dataSlice:{offset:0,length:0}}]);ai.value=ai.value.concat(r?r.value:keys.slice(c,c+10).map(()=>null))}
 for(let i=0;i<keys.length&&i<60;i++){const a=ai.value[i];if(!a||a.owner!==DL||a.space<8000||a.space>9000)continue;
  const d=Buffer.from((await rpc("getAccountInfo",[keys[i],{encoding:"base64"}])).value.data[0],"base64");
  console.log("pos",keys[i],"len",d.length,"pair",b58(d.slice(8,40))===PAIR,"owner",b58(d.slice(40,72)),"lower",d.readInt32LE(7912),"upper",d.readInt32LE(7916),"nz shares",[...Array(70).keys()].filter(j=>d.readBigUInt64LE(72+j*16)>0n).length);found++;break}}
