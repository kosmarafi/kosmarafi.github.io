U=0x833589fcd6edb6e08f4c7c32d4f71b54bda02913
q(){ echo '{"user":"'$1'","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"'$U'","amount":"20000000","tradeType":"EXACT_INPUT","recipient":"0xfb6db00f8dc3909c11ae836e7d8d249869d4a154"}'; }
W=https://kosmara-points.kosmarafi.workers.dev/relay/quote
echo "== misma wallet x12"
for i in $(seq 1 12); do curl -s -o /tmp/o -w "%{http_code} " -X POST $W -H 'content-type: application/json' -d "$(q 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM)"; grep -o '"message":"[^"]*"' /tmp/o | head -c 250; echo; done
echo "== wallets distintas x8"
for a in 5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9 2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S H8sMJSCQxfKiFTCfDR3DUMLPwcRbM61LGFJ8N4dK3WjS AC5RDfQFmDS1deWZos921JfqscXdByf8BKHs5ACWjtW2 CuieVDEDtLo7FypA9SbLM9saXFdb1dsshEkyErMqkRQq 3yFwqXBfZY4jBVUafQ1YEXw189y2dN3V5KQq9uzBDy1E GJRs4FwHtemZ5ZE9x3FNvJ8TMwitKTh21yxdRPqn7npE HVh6wHNBAsG3pq1Bj5oCzRjoWKVogEDHwUHkRz3ekFgt; do curl -s -o /tmp/o -w "%{http_code} " -X POST $W -H 'content-type: application/json' -d "$(q $a)"; grep -o '"message":"[^"]*"' /tmp/o | head -c 250; echo; done
