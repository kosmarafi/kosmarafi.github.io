const E="https://api.v4.aave.com/graphql";
const q=async(query,variables)=>{const r=await fetch(E,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const RW=`rewards{__typename ... on MerklBorrowReward{discountApy{normalized} userEffectiveDiscountApy{normalized} userEligible endDate} ... on MerklSupplyReward{extraApy{normalized} userEffectiveExtraApy{normalized} userEligible endDate}}`;
const u="0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147",rq={r:{query:{userChains:{user:u,chainIds:[1]}}}};
console.log("B",JSON.stringify(await q(`query($r:UserBorrowsRequest!){userBorrows(request:$r){reserve{id summary{borrowApy{normalized} ${RW}}} debt{token{info{symbol}}}}}`,rq)).slice(0,1500));
console.log("S",JSON.stringify(await q(`query($r:UserSuppliesRequest!){userSupplies(request:$r){reserve{id summary{supplyApy{normalized} ${RW}}} balance{token{info{symbol}}}}}`,rq)).slice(0,1500));
console.log("P",JSON.stringify(await q(`query($r:UserPositionsRequest!){userPositions(request:$r){id spoke{displayName} netBorrowApy{current{normalized}} netSupplyApy{current{normalized}} netApyBreakdown{base{normalized} rewards{normalized} total{normalized}} riskPremium{current{normalized}}}}`,{r:{user:u,filter:{chainIds:[1]}}})).slice(0,1500));
