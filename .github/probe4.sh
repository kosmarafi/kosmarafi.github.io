V=0x6c10bf4e658c1e247f84d2190ee59f26e9723919
U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
R=fb6db00f8dc3909c11ae836e7d8d249869d4a154
A=$(printf '%064x' 5000000)
AP=0x095ea7b3000000000000000000000000${V:2}$A
D=0x6e553f65${A}000000000000000000000000$R
W=https://kosmara-points.kosmarafi.workers.dev/relay/quote
q(){ echo '{"user":"'$1'","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"20000000","tradeType":"EXACT_INPUT","recipient":"0x'$R'"}'; }
echo "== full v3 exact_output+txs"
curl -s -X POST $W -H 'content-type: application/json' -d '{"user":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"5000000","tradeType":"EXACT_OUTPUT","recipient":"0x'$R'","txs":[{"to":"'$U'","value":"0","data":"'$AP'"},{"to":"'$V'","value":"0","data":"'$D'"}]}' > q.json
node -e 'const j=require("./q.json");console.log("keys",Object.keys(j).join(","),"msg",j.message||"",j.errorCode||"");console.log("requestId",j.requestId);(j.steps||[]).forEach(s=>console.log("step",s.id,s.kind,"keys",Object.keys(s).join(","),"datakeys",s.data&&Object.keys(s.data).join(","),"nix",s.data&&s.data.instructions&&s.data.instructions.length,"items",!!s.items));const d=j.details||{};console.log("in",d.currencyIn&&d.currencyIn.amount,"out",d.currencyOut&&d.currencyOut.amount);console.log("fees",JSON.stringify(j.fees).slice(0,500))'
echo "== rafaga misma wallet x15"
for i in $(seq 1 15); do curl -s -o /tmp/o -w "%{http_code} " -X POST $W -H 'content-type: application/json' -d "$(q 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM)"; grep -o '"message":"[^"]\{0,120\}' /tmp/o | head -c 150; done; echo
echo "== status v3"; RID=$(node -e 'console.log(require("./q.json").requestId||"")'); curl -s "https://api.relay.link/intents/status/v3?requestId=$RID" | head -c 300; echo
# 1797483965
