const E="https://api.v4.aave.com/graphql";
const q=async(query,variables)=>{const r=await fetch(E,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const T=async n=>{const j=await q(`{__type(name:"${n}"){name kind fields{name args{name type{name kind ofType{name kind ofType{name}}}} type{name kind ofType{name kind ofType{name kind ofType{name}}}}} inputFields{name type{name kind ofType{name kind ofType{name}}}} enumValues{name} possibleTypes{name}}}`);const t=j.data&&j.data.__type;if(!t){console.log("T",n,JSON.stringify(j).slice(0,300));return}
 const ty=x=>x.type?(x.type.name||(x.type.ofType&&(x.type.ofType.name||(x.type.ofType.ofType&&(x.type.ofType.ofType.name||x.type.ofType.ofType.ofType&&x.type.ofType.ofType.ofType.name))))):"";
 console.log("T",n,t.kind,"F:",(t.fields||[]).map(f=>f.name+":"+ty(f)+(f.args&&f.args.length?"("+f.args.map(a=>a.name+":"+ty(a)).join(",")+")":"")).join(" "),"I:",(t.inputFields||[]).map(f=>f.name+":"+ty(f)).join(" "),"E:",(t.enumValues||[]).map(e=>e.name).join(","),"P:",(t.possibleTypes||[]).map(e=>e.name).join(","))};
await T("PageSize");
const Rs=await q(`{reserves(request:{query:{chainIds:[1]}}){id spoke{name displayName} summary{supplied{amount{value} token{info{symbol}}}}}}`);console.log("RS",JSON.stringify(Rs).slice(0,700));
const L=(Rs.data&&Rs.data.reserves)||[];const r0=L.find(r=>/USDC|WETH/.test(JSON.stringify(r)))||L[0];
let u=null;for(const r of L.slice(0,25)){const H=await q(`query($r:PaginatedReserveHoldersRequest!){reserveHolders(request:$r){items{address amount{amount{value}}}}}`,{r:{reserve:{reserveId:r.id},pageSize:"TEN"}});const it=H.data&&H.data.reserveHolders&&H.data.reserveHolders.items||[];if(!H.data)console.log("HERR",JSON.stringify(H).slice(0,300));if(it.length){u=it[it.length-1].address;console.log("HOLDER",u,JSON.stringify(it[it.length-1]));break}}
const SQ=`query($r:UserSuppliesRequest!){userSupplies(request:$r){reserve{chain{chainId name} spoke{name displayName} summary{supplyApy{normalized value}}} balance{amount{value} exchange{value} token{address info{symbol decimals}}} isCollateral}}`;
const BQ=`query($r:UserBorrowsRequest!){userBorrows(request:$r){reserve{chain{chainId name} spoke{name displayName} summary{borrowApy{normalized value}}} debt{amount{value} exchange{value} token{address info{symbol decimals}}}}}`;
for(const a of [u,"0x176F3DAb24a159341c0509bB36B833E7fdd0a132"]){if(!a)continue;
 console.log("SU",a,JSON.stringify(await q(SQ,{r:{query:{userChains:{user:a,chainIds:[1,8453,43114,5042]}}}})).slice(0,900));
 console.log("BO",a,JSON.stringify(await q(BQ,{r:{query:{userChains:{user:a,chainIds:[1,8453,43114,5042]}}}})).slice(0,900));}
