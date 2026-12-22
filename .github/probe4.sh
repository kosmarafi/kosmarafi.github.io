set +e
Q(){ curl -s -m 25 -X POST https://api.v3.aave.com/graphql -H 'content-type: application/json' -d "$1" | head -c ${2:-2500}; echo; echo ----; }
Q '{"query":"{a:__type(name:\"UserTransactionHistoryRequestFilter\"){inputFields{name type{name kind ofType{name kind}}}} e:__type(name:\"UserTransactionType\"){enumValues{name}} o:__type(name:\"UserTransactionHistoryRequestOrderBy\"){inputFields{name type{name kind ofType{name}}}} t:__type(name:\"UserTransactionItem\"){kind possibleTypes{name}} s:__type(name:\"UserSupplyTransaction\"){fields{name type{name kind ofType{name}}}} p:__type(name:\"PaginatedUserTransactionHistoryResult\"){fields{name}}}"}' 4000
# Aave Base market, find a recent supplier via Supply event logs (topic0 Supply on Pool)
POOL=0xA238Dd80C259a72e81d7e4664a9801593F98d1c5
B=$(curl -s -X POST https://mainnet.base.org -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}'|jq -r .result)
F=$(printf '0x%x' $((B-2000)))
U=$(curl -s -X POST https://mainnet.base.org -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"address\":\"$POOL\",\"fromBlock\":\"$F\",\"toBlock\":\"latest\",\"topics\":[\"0x2b627736bca15cd5381dcf80b0bf11fd197d01a037c52b927a881a10fb73ba61\"]}]}" | jq -r '.result[0].topics[2]' | sed 's/0x000000000000000000000000/0x/')
echo "user $U"
Q "{\"query\":\"{userTransactionHistory(request:{market:\\\"$POOL\\\",chainId:8453,user:\\\"$U\\\",filter:[SUPPLY,WITHDRAW],orderBy:{date:DESC},pageSize:FIFTY}){items{__typename ... on UserSupplyTransaction{amount{amount{value}} reserve{underlyingToken{address symbol}} timestamp} ... on UserWithdrawTransaction{amount{amount{value}} reserve{underlyingToken{address symbol}} timestamp}} pageInfo{next}}}\"}" 2500
echo "== blockscout etherscan-like getLogs (Kosmara vault deposits)"
curl -s -m 25 "https://base.blockscout.com/api?module=logs&action=getLogs&fromBlock=0&toBlock=latest&address=0x6C10bf4e658C1e247f84d2190Ee59f26e9723919&topic0=0xdcbc1c05240f31ff3ad067ef1ee35ce4997762752e3a095284754544f4c709d7" | head -c 800; echo
echo "== RPC getLogs full range with topics (Kosmara vault deposits)"
for R in https://mainnet.base.org https://base-rpc.publicnode.com https://base.drpc.org https://1rpc.io/base; do echo "$R: $(curl -s -m 25 -X POST $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"eth_getLogs","params":[{"address":"0x6C10bf4e658C1e247f84d2190Ee59f26e9723919","fromBlock":"0x2000000","toBlock":"latest","topics":["0xdcbc1c05240f31ff3ad067ef1ee35ce4997762752e3a095284754544f4c709d7"]}]}' | head -c 600)"; done
echo "== Steakhouse depositor logs range test publicnode 1M blocks"
curl -s -m 25 -X POST https://base-rpc.publicnode.com -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_getLogs\",\"params\":[{\"address\":\"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9\",\"fromBlock\":\"$(printf '0x%x' $((B-1000000)))\",\"toBlock\":\"latest\",\"topics\":[\"0xdcbc1c05240f31ff3ad067ef1ee35ce4997762752e3a095284754544f4c709d7\",null,\"0x000000000000000000000000$(echo $U|cut -c3-)\"]}]}" | head -c 400; echo
