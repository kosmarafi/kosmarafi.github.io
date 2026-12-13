const q=async(query,variables)=>{const r=await fetch("https://api.v4.aave.com/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return (await r.text()).slice(0,4000)};
for(const t of ["Reserve","ReserveSummary","ReserveSettings","BorrowRequest","RepayRequest","WithdrawRequest","SupplyRequest","ReservesRequest","ReservesRequestQuery","Spoke","ReserveStatus"])console.log("T",t,await q('{__type(name:"'+t+'"){fields{name type{name kind ofType{name kind}}} inputFields{name type{name kind ofType{name kind}}}}}'));
console.log("Q",await q('{__schema{queryType{fields{name}}}}'));
console.log("C",await q('{chains{chainId name}}'));
