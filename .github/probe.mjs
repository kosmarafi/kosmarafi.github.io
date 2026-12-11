const E="https://api.v4.aave.com/graphql";
const q=async(query,variables)=>{const r=await fetch(E,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const ty=x=>x&&(x.name||(x.ofType&&ty(x.ofType)));
const T=async n=>{const j=await q(`{__type(name:"${n}"){name kind fields{name args{name type{name kind ofType{name kind ofType{name}}}} type{name kind ofType{name kind ofType{name kind ofType{name}}}}} inputFields{name type{name kind ofType{name kind ofType{name}}}} enumValues{name} possibleTypes{name}}}`);const t=j.data&&j.data.__type;if(!t){console.log("T",n,"null");return}
 console.log("T",n,t.kind,"F:",(t.fields||[]).map(f=>f.name+":"+ty(f.type)+(f.args&&f.args.length?"("+f.args.map(a=>a.name+":"+ty(a.type)).join(",")+")":"")).join(" "),"I:",(t.inputFields||[]).map(f=>f.name+":"+ty(f.type)).join(" "),"E:",(t.enumValues||[]).map(e=>e.name).join(","),"P:",(t.possibleTypes||[]).map(e=>e.name).join(","))};
const Q=await q(`{__schema{queryType{fields{name args{name type{name kind ofType{name kind ofType{name}}}} type{name kind ofType{name kind ofType{name}}}}} mutationType{fields{name}}}}`);
console.log("Q",Q.data.__schema.queryType.fields.map(f=>f.name+"("+f.args.map(a=>a.name+":"+ty(a.type)).join(",")+"):"+ty(f.type)).join("  "));
console.log("MUT",JSON.stringify(Q.data.__schema.mutationType));
for(const n of ["SupplyRequest","WithdrawRequest","ExecutionPlan","TransactionRequest","ApprovalRequired","Erc20ApprovalRequired","InsufficientBalanceError","Reserve","ReserveSummary","Spoke","ReserveInfo","Erc20Token","Erc20Amount","AmountInput","SupplyAmountInput","WithdrawAmountInput","ReservesRequestQuery","ReserveInput","Erc20AmountInput","NativeAmountInput","ReserveSettings","ReserveStatus"]) await T(n);
