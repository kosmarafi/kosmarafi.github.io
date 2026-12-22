set +e
R=https://base-rpc.publicnode.com
c(){ curl -s -m 15 -X POST $R -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_call\",\"params\":[{\"to\":\"$1\",\"data\":\"$2\"},\"latest\"]}" | head -c 200; echo; }
U=0000000000000000000000001111111111111111111111111111111111111111
for G in 0xf33a96b5932d9e9b9a0eda447abd8c9d48d2e0c8 0x655d019a5899c6f1a3b2770cabf91f4b3517c6be; do echo "== $G"
 echo -n "rewardToken "; c $G 0xf7c618c1
 echo -n "nft "; c $G 0x47ccca02
 echo -n "rewardRate "; c $G 0x7b0a47ee
 echo -n "periodFinish "; c $G 0xebe2b12b
 echo -n "stakedLength "; c $G 0xae775c32$U
 echo -n "stakedContains "; c $G 0xc69deec5${U}0000000000000000000000000000000000000000000000000000000000000001
 echo -n "stakedValues "; c $G 0x4b937763$U
 echo -n "earned "; c $G 0x3e491d47${U}0000000000000000000000000000000000000000000000000000000000000001
 echo -n "pool "; c $G 0x16f0115b
 echo -n "isPool "; c $G 0xe5e31b13
done
# get code size of gauge + recent logs of any event on gauge
for G in 0xf33a96b5932d9e9b9a0eda447abd8c9d48d2e0c8 0x655d019a5899c6f1a3b2770cabf91f4b3517c6be; do
B=$(curl -s -X POST $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'|jq -r .result)
curl -s -X POST $R -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"address\":\"$G\",\"fromBlock\":\"$(printf '0x%x' $((B-45000)))\",\"toBlock\":\"latest\"}]}" | jq -c '[.result[]?|.topics[0]]|group_by(.)|map({t:.[0],n:length})' | head -c 800; echo
done
