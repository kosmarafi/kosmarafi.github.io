W=https://kosmara-points.kosmarafi.workers.dev
echo "== doc sin firma"; curl -s -X POST $W/alerts/doc -H 'content-type: application/json' -d '{"w":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","msg":"x","sig":"y","data":"QQ=="}'; echo
echo "== me"; curl -s "$W/alerts/me?w=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"; echo
echo "== relay sigue"; curl -s -o /dev/null -w "%{http_code}\n" -X POST $W/relay/quote -H 'content-type: application/json' -d '{"user":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM","originChainId":792703809,"destinationChainId":8453,"originCurrency":"11111111111111111111111111111111","destinationCurrency":"0x833589fcd6edb6e08f4c7c32d4f71b54bda02913","amount":"20000000","tradeType":"EXACT_INPUT","recipient":"0xfb6db00f8dc3909c11ae836e7d8d249869d4a154"}'
