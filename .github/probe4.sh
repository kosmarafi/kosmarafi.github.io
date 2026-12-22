set +e
S=https://solana-rpc.publicnode.com
r(){ curl -s -m 30 -X POST $S -H 'content-type: application/json' -d "$1"; }
echo "== Raydium SOL/USDC CLMM pool layout"
r '{"jsonrpc":"2.0","id":1,"method":"getAccountInfo","params":["3ucNos4NbumPLZNWztqGHNFFgkHeRMBQAVemeeomsUxv",{"encoding":"base64"}]}' | jq -r '.result.value.data[0]' | base64 -d > /tmp/ray.bin; node -e '
const b=require("fs").readFileSync("/tmp/ray.bin");const bs=require("crypto");const A="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58=u=>{let n=BigInt("0x"+Buffer.from(u).toString("hex"));let s="";while(n>0n){s=A[Number(n%58n)]+s;n/=58n}for(const x of u){if(x===0)s="1"+s;else break}return s};
console.log("len",b.length,"mintA",b58(b.slice(73,105)),"mintB",b58(b.slice(105,137)),"decA",b[233],"decB",b[234],"ts",b.readUInt16LE(235),"tick",b.readInt32LE(269))'
echo "== Meteora SOL/USDC DLMM pair layout"
for P in 5rCf1DM8LjKTw4YqhnoLcngyZYeNnQqztScTogYHAS6 BGm1tav58oGcsQJehL9WXBFXF7D27vZsKefj4xJKD5Y; do
r "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"getAccountInfo\",\"params\":[\"$P\",{\"encoding\":\"base64\"}]}" | jq -r '.result.value.data[0]' | base64 -d > /tmp/met.bin; node -e '
const b=require("fs").readFileSync("/tmp/met.bin");const A="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const b58=u=>{let n=BigInt("0x"+Buffer.from(u).toString("hex"));let s="";while(n>0n){s=A[Number(n%58n)]+s;n/=58n}return s};
console.log("len",b.length,"active",b.readInt32LE(76),"binStep",b.readUInt16LE(80),"X",b58(b.slice(88,120)),"Y",b58(b.slice(120,152)))'; done
echo "== Meteora positions of pair (gPA by lb_pair, owner slice)"
PAIR=5rCf1DM8LjKTw4YqhnoLcngyZYeNnQqztScTogYHAS6
r "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"getProgramAccounts\",\"params\":[\"LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo\",{\"encoding\":\"base64\",\"dataSlice\":{\"offset\":40,\"length\":32},\"filters\":[{\"memcmp\":{\"offset\":8,\"bytes\":\"$PAIR\"}}]}]}" | head -c 600; echo
echo "== Jupiter Lend positions (sample user from vault?)"
curl -s -m 20 "https://lite-api.jup.ag/lend/v1/borrow/vaults" | jq -c '.[0]|keys' 
curl -s -m 20 "https://lite-api.jup.ag/lend/v1/earn/tokens" | jq -c '.[0]|{symbol,assetAddress,totalRate,supplyRate,rewardsRate,keys:keys}' | head -c 900; echo
curl -s -m 20 "https://lite-api.jup.ag/lend/v1/earn/positions?users=8AMfcuQj8vqZq3dg3XPNzVxL9cwNfCGkJgWTqtqohQ21" | head -c 600; echo
echo "== Morpho blue userByAddress"
curl -s -m 20 -X POST https://blue-api.morpho.org/graphql -H 'content-type: application/json' -d '{"query":"{marketPositions(first:2,orderBy:BorrowShares,orderDirection:Desc,where:{chainId_in:[8453]}){items{user{address} healthFactor market{uniqueKey}}}}"}' | head -c 600; echo
U=$(curl -s -m 20 -X POST https://blue-api.morpho.org/graphql -H 'content-type: application/json' -d '{"query":"{marketPositions(first:1,orderBy:BorrowShares,orderDirection:Desc,where:{chainId_in:[8453]}){items{user{address}}}}"}' | jq -r '.data.marketPositions.items[0].user.address')
curl -s -m 20 -X POST https://blue-api.morpho.org/graphql -H 'content-type: application/json' -d "{\"query\":\"{a:userByAddress(address:\\\"$U\\\",chainId:8453){marketPositions{healthFactor state{borrowAssetsUsd} market{uniqueKey loanAsset{symbol} collateralAsset{symbol}}}} b:userByAddress(address:\\\"$U\\\",chainId:1){address}}\"}" | head -c 900; echo
echo "== Kamino obligations sample (unknown user -> shape)"
curl -s -m 20 "https://api.kamino.finance/kamino-market/7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF/users/8AMfcuQj8vqZq3dg3XPNzVxL9cwNfCGkJgWTqtqohQ21/obligations" | head -c 400; echo
echo "== Spark getUserAccountData"
curl -s -m 20 -X POST https://ethereum-rpc.publicnode.com -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{"to":"0xC13e21B648A5Ee794902342038FF3aDAB66BE987","data":"0xbf92857c0000000000000000000000001111111111111111111111111111111111111111"},"latest"]}' | head -c 300; echo
