set +e
c(){ curl -s -m 15 -X POST $1 -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_call\",\"params\":[{\"to\":\"$2\",\"data\":\"$3\"},\"latest\"]}" | head -c 300; echo; }
B=https://base-rpc.publicnode.com
for T in 0x3f5bf3edac59d650d8fdf9657a71f2f904a3a4ee 0x6CdDa0E730744DC6fF67654B35350Adad05EceE7 0x940181a94A35A4569E4529A3CDfB74e38FD98631; do echo "== $T"; c $B $T 0x95d89b41; c $B $T 0x18160ddd; c $B $T 0x70a08231000000000000000000000000f134bb6b38b4be525a160a7c2a5e4127a6d61cec; done
echo "== emissions handler code"; curl -s -X POST $B -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_getCode","params":["0x8C37F30F3c8fd48bEddb14086fa5148291D422C3","latest"]}' | head -c 100; echo
# recent EmissionsClaimed-like logs on a live gauge: list topics
G=0x2e45bbaeebd8e00bbb838bc885e5332cd8829d4f
BN=$(curl -s -X POST $B -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'|jq -r .result)
for G in 0x2e45bbaeebd8e00bbb838bc885e5332cd8829d4f 0xdef20c7f935b5baab283302eb248d023575c1862 0x79fc4cbd860e3528f092bd7d9261e0cd141a4803; do
curl -s -X POST $B -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"address\":\"$G\",\"fromBlock\":\"$(printf '0x%x' $((BN-45000)))\",\"toBlock\":\"latest\"}]}" | jq -c '[.result[]?|{t:.topics[0],tx:.transactionHash}]|.[-3:]' ; done
TX=$(curl -s -X POST $B -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"address\":\"0xdef20c7f935b5baab283302eb248d023575c1862\",\"fromBlock\":\"$(printf '0x%x' $((BN-45000)))\",\"toBlock\":\"latest\"}]}" | jq -r '.result[-1].transactionHash')
echo "tx $TX"; curl -s -X POST $B -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getTransactionReceipt\",\"params\":[\"$TX\"]}" | jq -c '[.result.logs[]|select(.topics[0]=="0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef")|{a:.address,from:.topics[1],to:.topics[2]}]'
