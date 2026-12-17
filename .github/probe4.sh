V=0x6c10bf4e658c1e247f84d2190ee59f26e9723919
U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
R=fb6db00f8dc3909c11ae836e7d8d249869d4a154
A=$(printf '%064x' 5000000)
AP=0x095ea7b3000000000000000000000000${V:2}$A
D=0x6e553f65${A}000000000000000000000000$R
W=https://kosmara-points.kosmarafi.workers.dev/relay/quote
TX='[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]'
show(){ node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{const j=JSON.parse(d);if(j.message)console.log("MSG",j.message,j.errorCode);console.log("rid",j.requestId,"in",j.details&&j.details.currencyIn.amount,"out",j.details&&j.details.currencyOut.amount);(j.steps||[]).forEach(s=>{const x=s.data||{};console.log(" step",s.id,s.kind,"to",x.to,"val",x.value,"sel",String(x.data||"").slice(0,10),"len",String(x.data||"").length,"chain",x.chainId,"gas",x.gas,"keys",Object.keys(x).join(","));if(String(x.data||"").startsWith("0x095ea7b3"))console.log("   spender 0x"+x.data.slice(34,74))});if(j.fees)console.log(" app",j.fees.app&&j.fees.app.usd)})'; }
echo "== ARB ETH nativo -> vault Base"
curl -s -X POST $W -H 'content-type: application/json' -d '{"user":"0x'$R'","originChainId":42161,"destinationChainId":8453,"originCurrency":"0x0000000000000000000000000000000000000000","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":'$TX'}' | show
echo "== ARB USDC -> vault Base (whale user)"
curl -s -X POST $W -H 'content-type: application/json' -d '{"user":"0x47c031236e19d024b42f8ae6780e44a573170703","originChainId":42161,"destinationChainId":8453,"originCurrency":"0xaf88d065e77c8cc2239327c5edb3a432268e5831","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":'$TX'}' | show
echo "== BSC USDT -> vault Base"
curl -s -X POST $W -H 'content-type: application/json' -d '{"user":"0x'$R'","originChainId":56,"destinationChainId":8453,"originCurrency":"0x55d398326f99059ff775485246999027b3197955","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":'$TX'}' | show
echo "== topupGas sol -> base USDC (sin txs)"
curl -s -X POST $W -H 'content-type: application/json' -d '{"user":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","topupGas":true,"topupGasAmount":"500000","txs":'$TX'}' | show
echo "== chains contracts 42161"
curl -s https://api.relay.link/chains | node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{const j=JSON.parse(d);const c=j.chains.find(x=>x.id===42161);console.log(Object.keys(c).join(","));console.log(JSON.stringify(c.contracts));console.log("solver",JSON.stringify(c.solverAddresses||c.solverAddress||""));const b=j.chains.find(x=>x.id===56);console.log("bsc",JSON.stringify(b.contracts), b.vmType)})'
