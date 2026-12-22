set +e
t(){ R=$1; BT=$2; V=$3; D=$4
 B=$(curl -s -m 15 -X POST $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' | jq -r .result 2>/dev/null)
 [ -z "$B" -o "$B" = null ] && { echo "$R noblock"; return; }
 O=$(printf '0x%x' $(( B - 86400*D/BT )))
 echo "$R d=$D -> $(curl -s -m 15 -X POST $R -H 'content-type: application/json' -d "[{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_call\",\"params\":[{\"to\":\"$V\",\"data\":\"0x07a2d13a0000000000000000000000000000000000000000000000000de0b6b3a7640000\"},\"$O\"]},{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"eth_getBlockByNumber\",\"params\":[\"$O\",false]}]" | jq -c '[.[0].result // .[0].error.message, (.[1].result.timestamp // "x")]' 2>/dev/null)"; }
for D in 7 30 95; do
 for R in https://base-rpc.publicnode.com https://mainnet.base.org https://base.drpc.org https://1rpc.io/base; do t $R 2 0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9 $D; done
 for R in https://ethereum-rpc.publicnode.com https://eth.drpc.org https://1rpc.io/eth https://eth.llamarpc.com; do t $R 12 0xbeef088055857739C12CD3765F20b7679Def0f51 $D; done
 for R in https://arbitrum-one-rpc.publicnode.com https://arb1.arbitrum.io/rpc https://arbitrum.drpc.org; do t $R 0.25 0x7c574174DA4b2be3f705c6244B4BfA0815a8B3Ed $D; done
 for R in https://optimism-rpc.publicnode.com https://mainnet.optimism.io https://optimism.drpc.org; do t $R 2 0x3d63934715b6D4c4DFbBC1a00Fe2A2145079DD76 $D; done
done
echo "batch size test mainnet.base.org 32 calls"
B=$(curl -s -X POST https://mainnet.base.org -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' | jq -r .result)
BODY="["; for i in $(seq 0 31); do O=$(printf '0x%x' $((B-43200*i*3))); BODY="$BODY{\"jsonrpc\":\"2.0\",\"id\":$i,\"method\":\"eth_call\",\"params\":[{\"to\":\"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9\",\"data\":\"0x07a2d13a0000000000000000000000000000000000000000000000000de0b6b3a7640000\"},\"$O\"]}"; [ $i -lt 31 ] && BODY="$BODY,"; done; BODY="$BODY]"
curl -s -m 25 -X POST https://mainnet.base.org -H 'content-type: application/json' -d "$BODY" | jq -c '[.[]|(.result//.error.message)]' | head -c 1500; echo
