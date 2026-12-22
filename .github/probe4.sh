set +e
curl -s -m 40 https://yields.llama.fi/pools -o /tmp/pools.json
for P in aero-slipstream aerodrome-slipstream velodrome-v3 aerodrome-v1; do echo "== $P"; jq -c --arg p $P '[.data[]|select(.project==$p)]|sort_by(-.tvlUsd)|.[:4][]|{pool,chain,symbol,tvlUsd,apyBase,apyReward,rewardTokens,poolMeta}' /tmp/pools.json; done
R=https://base-rpc.publicnode.com
B=$(curl -s -X POST $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'|jq -r .result)
# Top emitters of NFT Transfer (ERC721 with 4 topics) in last 45000 blocks: which contracts mint LP NFTs most
curl -s -X POST $R -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"fromBlock\":\"$(printf '0x%x' $((B-3000)))\",\"toBlock\":\"latest\",\"topics\":[\"0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef\",\"0x0000000000000000000000000000000000000000000000000000000000000000\"]}]}" | jq -c '[.result[]?|select(.topics|length==4)|.address]|group_by(.)|map({a:.[0],n:length})|sort_by(-.n)|.[:10]'
