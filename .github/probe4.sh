V=0x6c10bf4e658c1e247f84d2190ee59f26e9723919
U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
R=fb6db00f8dc3909c11ae836e7d8d249869d4a154
A=$(printf '%064x' 5000000)
AP=0x095ea7b3000000000000000000000000${V:2}$A
D=0x6e553f65${A}000000000000000000000000$R
BODY='{"user":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]}'
show(){ node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{try{const j=JSON.parse(d);if(j.message)console.log("MSG",j.message);console.log("steps",(j.steps||[]).length,"in",j.details&&j.details.currencyIn.amount,"fees",JSON.stringify(j.fees&&Object.fromEntries(Object.entries(j.fees).map(([k,v])=>[k,v&&v.amountUsd]))))}catch(e){console.log("raw",d.slice(0,300))}})'; }
echo "== worker"; curl -s -X POST https://kosmara-points.kosmarafi.workers.dev/relay/quote -H 'content-type: application/json' -H 'Origin: https://kosmarafi.github.io' -D /tmp/h -d "$BODY" | show; grep -i "access-control-allow-origin" /tmp/h
echo "== direct sin clave"; curl -s -X POST https://api.relay.link/quote/v2 -H 'content-type: application/json' -d "$BODY" | show
