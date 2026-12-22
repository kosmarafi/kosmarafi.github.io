#!/bin/bash
for u in "https://li.quest/v1/integrators/kosmara-defi" "https://api.relay.link/app-fees/0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154/balances"; do
 echo "== $u"; curl -s -D /tmp/h -H "Origin: https://cristiancgrd13-cpu.github.io" "$u" | head -c 1500; echo; grep -i "access-control-allow-origin\|^HTTP" /tmp/h
done
echo "== kzUSDC"
curl -s "https://base.blockscout.com/api/v2/addresses/0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154/token-balances" | python3 -c "import sys,json;[print(x['token'].get('symbol'),x['token'].get('address_hash') or x['token'].get('address'),x['value'],x['token'].get('exchange_rate')) for x in json.load(sys.stdin)]" | head -20
