const K="https://api.kamino.finance";
const j=async(u,o)=>{const r=await fetch(u,o);const t=await r.text();let b;try{b=JSON.parse(t)}catch{b=t.slice(0,200)}return{s:r.status,b}};
const V=(await j(K+"/kvaults/vaults")).b;console.log("N",V.length);console.log("V0",JSON.stringify(V[0]).slice(0,1500));
const keys=new Set();V.forEach(v=>Object.keys(v.state||{}).forEach(k=>keys.add(k)));console.log("SKEYS",[...keys].join(","));
for(const u of ["/kvaults/metrics","/v2/kvaults/metrics","/kvaults/vaults/metrics","/kvaults/"+V[0].address+"/metrics"]){const r=await j(K+u);console.log("M",u,r.s,JSON.stringify(r.b).slice(0,700))}
const big=V.filter(v=>v.state&&v.state.name).slice(0,3).map(v=>v.address);
const w="9Z6qhmZ2AHWMSBSM4LmA1WrCAefs2dkr1pHnkW3vmg8z";
for(const ep of ["deposit","withdraw"]){const r=await j(K+"/ktx/kvault/"+ep,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({wallet:w,kvault:V[0].address,amount:"1"})});console.log("KTX",ep,r.s,JSON.stringify(r.b).slice(0,250))}
const p=(await j(K+"/kvaults/users/"+w+"/positions")).b;console.log("POS",JSON.stringify(p).slice(0,600));
