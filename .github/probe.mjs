const E="https://api.v4.aave.com/graphql";
const q=async(query,variables)=>{const r=await fetch(E,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const T=async n=>{const j=await q(`{__type(name:"${n}"){fields{name type{name kind ofType{name}}}}}`);console.log("T",n,JSON.stringify((j.data.__type||{}).fields||[]).slice(0,600))};
for(const n of ["ExchangeAmountWithChange","HealthFactorWithChange","UserPositionId"]) await T(n);
const u="0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147";
console.log("P",JSON.stringify(await q(`query($r:UserPositionsRequest!){userPositions(request:$r){id spoke{displayName chain{chainId}} netBalance{current{value}} totalSupplied{current{value}} totalDebt{current{value}} netApy{normalized} pnl{value} netAccruedInterest{value} healthFactor{current}}}`,{r:{user:u,filter:{chainIds:[1]}}})).slice(0,1200));
console.log("I",JSON.stringify(await q(`query($r:UserBorrowsRequest!){userBorrows(request:$r){interest{amount{value} exchange{value}} principal{amount{value}}}}`,{r:{query:{userChains:{user:u,chainIds:[1]}}}})).slice(0,600));
for(const url of ["https://api.merkl.xyz/v4/users/"+u+"/rewards?chainId=1","https://api.merkl.xyz/v4/users/"+u+"/rewards?chainId=1&breakdownPage=0"]){const r=await fetch(url);console.log("M",r.status,(await r.text()).slice(0,1500))}
