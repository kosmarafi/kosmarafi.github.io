chk(){ rpc=$1; pm=$2; sv=$3; name=$4
 a=$(curl -s -X POST $rpc -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{"to":"'$pm'","data":"0xdc4c90d3"},"latest"]}')
 b=$(curl -s -X POST $rpc -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{"to":"'$sv'","data":"0xdc4c90d3"},"latest"]}')
 n=$(curl -s -X POST $rpc -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{"to":"'$pm'","data":"0x75794a3c"},"latest"]}')
 echo "V4 $name PM=$a SV=$b NEXT=$n"; }
chk https://ethereum-rpc.publicnode.com 0xbd216513d74c8cf14cf4747e6aaa6420ff64ee9e 0x7ffe42c4a5deea5b0fec41c94c136cf115597227 ETH
chk https://base-rpc.publicnode.com 0x7c5f5a4bbd8fd63184577525326123b519429bdc 0xa3c0c9b65bad0b08107aa264b0f3db444b867a71 BASE
chk https://arbitrum-one-rpc.publicnode.com 0xd88f38f930b7952f2db2432cb002e7abbf3dd869 0x76fd297e2d437cd7f76d50f01afe6160f86e9990 ARB
chk https://optimism-rpc.publicnode.com 0x3c3ea4b57a46241e54610e5f022e5c45859a1017 0xc18a3169788f4f75a170290584eca6395c75ecdb OP
chk https://bsc-rpc.publicnode.com 0x7a4a5c919ae2541aed11041a1aeee68f1287f95b 0xd13dd3d6e93f276fafc9db9e6bb47c1180aee0c4 BSC
# a v4 pool from GT on eth for poolKeys test
curl -s "https://api.geckoterminal.com/api/v2/networks/eth/dexes/uniswap-v4-ethereum/pools?sort=h24_volume_usd_desc" | head -c 600; echo
curl -s "https://api.geckoterminal.com/api/v2/networks/base/dexes" | grep -o '"id":"[a-z0-9_-]*v4[a-z0-9_-]*"' | head; 
curl -s "https://eth.blockscout.com/api/v2/addresses/0x000000000000000000000000000000000000dead/nft?type=ERC-721" | head -c 200; echo
