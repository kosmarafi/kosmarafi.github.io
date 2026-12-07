const E="https://api.v4.aave.com/graphql";
const q=async(query,variables)=>{const r=await fetch(E,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const T=async n=>{const j=await q(`{__type(name:"${n}"){name kind fields{name args{name} type{name kind ofType{name kind ofType{name kind ofType{name}}}}} possibleTypes{name}}}`);const t=j.data&&j.data.__type;if(!t){console.log("T",n,"null");return}
 const ty=x=>x.type?(x.type.name||(x.type.ofType&&(x.type.ofType.name||(x.type.ofType.ofType&&(x.type.ofType.ofType.name||x.type.ofType.ofType.ofType&&x.type.ofType.ofType.ofType.name))))):"";
 console.log("T",n,t.kind,"F:",(t.fields||[]).map(f=>f.name+":"+ty(f)+(f.args&&f.args.length?"("+f.args.map(a=>a.name).join(",")+")":"")).join(" "),"P:",(t.possibleTypes||[]).map(e=>e.name).join(","))};
for(const n of ["Reward","MerklBorrowReward","MerklSupplyReward","PointsBorrowReward","PercentNumberWithChange","UserPositionRiskPremium","NetApyBreakdown"]) await T(n);
const j=await q(`{__type(name:"Reward"){possibleTypes{name fields{name}}}}`);console.log("RT",JSON.stringify(j).slice(0,1500));
