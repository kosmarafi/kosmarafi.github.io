V=0x6c10bf4e658c1e247f84d2190ee59f26e9723919
U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
R=fb6db00f8dc3909c11ae836e7d8d249869d4a154
A=$(printf '%064x' 5000000)
AP=0x095ea7b3000000000000000000000000${V:2}$A
D=0x6e553f65${A}000000000000000000000000$R
J='node -e let_d'
show(){ node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{try{const j=JSON.parse(d);if(j.message)console.log("ERR",j.message,j.errorCode||"");const s=j.steps||[];console.log("steps",s.map(x=>x.id+":"+x.kind+":"+(x.items||[]).length).join(" "));s.forEach(x=>(x.items||[]).forEach(i=>console.log(" item",Object.keys(i.data||{}).join(","),JSON.stringify(i.data||{}).slice(0,300))));const d2=j.details||{};console.log("in",d2.currencyIn&&d2.currencyIn.amount,"out",d2.currencyOut&&d2.currencyOut.amount,"fees",JSON.stringify(j.fees&&Object.fromEntries(Object.entries(j.fees).map(([k,v])=>[k,v&&v.amountUsd]))),"time",d2.timeEstimate)}catch(e){console.log("raw",d.slice(0,600))}})'; }
echo "== relay sol exact_output + txs"
curl -s -X POST https://api.relay.link/quote -H 'content-type: application/json' -d '{"user":"6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]}' | show
echo "== relay sol exact_input no txs"
curl -s -X POST https://api.relay.link/quote -H 'content-type: application/json' -d '{"user":"6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"50000000","tradeType":"EXACT_INPUT","recipient":"0x'$R'"}' | show
echo "== relay sol usdc exact_output + txs"
curl -s -X POST https://api.relay.link/quote -H 'content-type: application/json' -d '{"user":"6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj","originChainId":792703809,"destinationChainId":8453,"originCurrency":"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]}' | show
