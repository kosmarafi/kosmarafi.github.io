set +e
M(){ echo "## $1"; curl -s -m 25 "https://api.morpho.org$1" | head -c ${2:-700}; echo; }
V=8453:0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9
for l in one_day three_days fourteen_days one_year all_time; do M "/v1/vaults-v2/$V/apy-averages?lookback=$l" 300; done
for p in "/v0/vaults-v2/$V/transactions" "/v1/vaults-v2/$V/transactions" "/v0/vaults-v2/$V/history" "/v1/vaults-v2/$V/share-price-history" "/v1/vaults-v2/$V/share-prices" "/v1/vaults-v2/$V/apy-averages" "/v0/users/0x0000000000000000000000000000000000000001/transactions" "/v0/vaults-v2/users/0x0000000000000000000000000000000000000001/transactions" "/v0/vaults-v2/$V/users" "/v1/vaults-v2/$V/state-history" "/v1/vaults-v2/$V/snapshots" "/v1/vaults-v2/$V/timeseries" "/v1/vaults-v2/$V/state?block=70000000" "/v1/vaults-v2/$V/state?timestamp=1795000000"; do M "$p" 400; done
curl -s -m 40 https://yields.llama.fi/pools -o /tmp/pools.json
jq -c '.data[]|select(.pool|test("beef0e08|bEEf0e08";"i"))|{pool,project,symbol,poolMeta,tvlUsd,apy}' /tmp/pools.json | head
jq -c '.data[]|select(.project=="morpho-v1" or .project=="morpho-blue" or .project=="morpho-v2")|select(.chain=="Base" and .tvlUsd>50000000)|{pool,project,symbol,poolMeta,tvlUsd,apy}' /tmp/pools.json | head
jq -r '[.data[].project]|unique|map(select(test("morpho|aero|velo|kamino|jupiter")))|.[]' /tmp/pools.json
echo "== historical eth_call share price"
for R in https://mainnet.base.org https://base.llamarpc.com https://base-rpc.publicnode.com https://base.drpc.org https://1rpc.io/base; do
 B=$(curl -s -m 15 -X POST $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' | jq -r .result); 
 O=$(printf '0x%x' $(( B - 43200*30 )))
 echo "$R $B -> $(curl -s -m 15 -X POST $R -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_call\",\"params\":[{\"to\":\"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9\",\"data\":\"0x07a2d13a0000000000000000000000000000000000000000000000000de0b6b3a7640000\"},\"$O\"]}" | head -c 200)"
done
