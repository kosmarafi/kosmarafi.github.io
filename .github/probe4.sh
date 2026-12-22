set +e
curl -s -m 40 https://yields.llama.fi/pools -o /tmp/pools.json
jq -c '.data[0]|keys' /tmp/pools.json
jq -c '.data[]|select(.symbol=="STEAKUSDC" and .chain=="Base")' /tmp/pools.json | head -3
curl -s -m 20 -I https://yields.llama.fi/chart/ba68527f-8ec2-4c55-827a-8f4673ae047c -H 'Origin: https://example.org' | grep -i "access-control\|HTTP/"
