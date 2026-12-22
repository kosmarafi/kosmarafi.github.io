set +e
Q(){ curl -s -m 25 -X POST https://api.v3.aave.com/graphql -H 'content-type: application/json' -d "$1" | head -c ${2:-1500}; echo; echo ----; }
echo "== Aave introspect Query fields"
Q '{"query":"{__schema{queryType{fields{name args{name type{name kind ofType{name}}}}}}}"}' 6000
echo "== Aave introspect SupplyAPYHistoryRequest / TimeWindow"
Q '{"query":"{a:__type(name:\"SupplyAPYHistoryRequest\"){inputFields{name type{name kind ofType{name}}}} b:__type(name:\"TimeWindow\"){enumValues{name}} c:__type(name:\"UserTransactionHistoryRequest\"){inputFields{name type{name kind ofType{name}}}}}"}' 3000
echo "== Aave history try"
Q '{"query":"{supplyAPYHistory(request:{chainId:8453,market:\"0xA238Dd80C259a72e81d7e4664a9801593F98d1c5\",underlyingToken:\"0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913\",window:LAST_MONTH}){date avgRate{value}}}"}' 1500
M(){ echo "## $1"; curl -s -m 25 "https://api.morpho.org$1" | head -c ${2:-1500}; echo; echo ----; }
V=8453:0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9
M "/v1/vaults-v2/$V/apy-averages?lookback=thirty_days"
M "/v1/vaults-v2/$V/apy-averages?lookback=ninety_days"
M "/v1/vaults-v2/$V/apy-history"
M "/v1/vaults-v2/$V/historical-apy"
M "/v1/vaults-v2/$V/state"
M "/v1/vaults-v2/$V"
M "/openapi.json" 200
curl -s -m 25 https://api.morpho.org/openapi.json -o /tmp/oa.json; jq -r '.paths|keys[]' /tmp/oa.json | head -120
curl -s -m 25 https://api.morpho.org/docs/openapi.json -o /tmp/oa2.json; jq -r '.paths|keys[]' /tmp/oa2.json 2>/dev/null| head -120
curl -s -m 25 https://api.morpho.org/ | head -c 600; echo
echo "== Morpho user positions sample (Gauntlet/Steakhouse depositor)"
M "/v0/vaults-v2/users/0x0000000000000000000000000000000000000001/positions?limit=2"
echo "== Llama yields chart"
curl -s -m 40 https://yields.llama.fi/pools -o /tmp/pools.json; ls -la /tmp/pools.json
jq -c '.data[]|select((.project|test("morpho|aave-v3"))and .chain=="Base" and .symbol=="USDC")|{pool,project,symbol,poolMeta,underlyingTokens,tvlUsd,apy}' /tmp/pools.json | head -20
P=$(jq -r '.data[]|select(.project=="aave-v3" and .chain=="Base" and .symbol=="USDC")|.pool' /tmp/pools.json|head -1)
curl -s -m 25 https://yields.llama.fi/chart/$P | jq -c '.data[-3:]'
echo "== Blockscout erc721 transfers format"
curl -s -m 25 "https://base.blockscout.com/api/v2/tokens/0x827922686190790b37229fd06084350e74485b72/transfers" | head -c 1200; echo
