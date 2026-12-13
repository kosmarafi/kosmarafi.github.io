const q=async(query)=>{const r=await fetch("https://blue-api.morpho.org/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query})});return (await r.text()).slice(0,3000)};
console.log("T1",await q('{__type(name:"Market"){fields{name}}}'));
console.log("T2",await q('{__type(name:"MarketFilters"){inputFields{name}}}'));
console.log("T3",await q('{__type(name:"MarketState"){fields{name}}}'));
