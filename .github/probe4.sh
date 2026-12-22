#!/bin/bash
D=$(( $(date +%s)+3600 ))
for c in 8453 1; do
 if [ $c = 1 ]; then s=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48; b=0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2; else s=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913; b=0x4200000000000000000000000000000000000006; fi
 echo "== $c"
 curl -s "https://kosmara-points.kosmarafi.workers.dev/zx/quote?chainId=$c&sellToken=$s&buyToken=$b&buyAmount=10000000000000000&txOrigin=0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154&slippagePpm=5000&deadline=$D" | python3 -c "import sys,json;d=json.load(sys.stdin);print({k:d.get(k) for k in ['liquidityAvailable','mode','buyAmount','maxSellAmount','message','fees']});print('to',(d.get('transaction')or{}).get('to'))"
done
