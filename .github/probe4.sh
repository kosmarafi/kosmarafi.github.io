B='{"user":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"0x833589fcd6edb6e08f4c7c32d4f71b54bda02913","recipient":"0xfb6db00f8dc3909c11ae836e7d8d249869d4a154","amount":"200000000","tradeType":"EXACT_INPUT"'
for V in "" "/v2"; do
echo "== $V plain"; curl -s -o /dev/null -w "%{http_code}\n" -X POST https://api.relay.link/quote$V -H 'content-type: application/json' -d "$B}"
echo "== $V referrer"; curl -s -X POST https://api.relay.link/quote$V -H 'content-type: application/json' -d "$B,\"referrer\":\"kosmara\"}" | head -c 150; echo
echo "== $V origin"; curl -s -X POST https://api.relay.link/quote$V -H 'content-type: application/json' -H 'Origin: http://127.0.0.1:8080' -d "$B}" | head -c 150; echo
done
