mkdir -p /tmp/j && cd /tmp/j && npm init -y >/dev/null && npm i @jup-ag/lend >/dev/null 2>&1
D=node_modules/@jup-ag/lend/dist
grep -o '"/[a-z/_-]*"\|`/[a-z/_${}.-]*`\|baseURL[^,;]*' $D/api/index.mjs | sort -u | head -40
grep -n "operate\|positions" $D/api/index.mjs | head -30
echo; curl -s "https://lite-api.jup.ag/lend/v1/borrow/positions?users=B4cK1vB2rFH7JGFoZEo2M1NfQK2Hi3iqhKy6eR5jYSAd" | head -c 400; echo
curl -s -X POST "https://lite-api.jup.ag/lend/v1/borrow/operate-instructions" -H 'content-type: application/json' -d '{"signer":"B4cK1vB2rFH7JGFoZEo2M1NfQK2Hi3iqhKy6eR5jYSAd","vaultId":1,"positionId":0,"colAmount":"100000000","debtAmount":"1000000"}' | head -c 600; echo
curl -s "https://lite-api.jup.ag/lend/v1/borrow/vaults" | python3 -c "import json,sys;v=json.load(sys.stdin);print(len(v));print(json.dumps({k:v[0][k] for k in v[0] if k not in ('oracleSources','liquiditySupplyData','liquidityBorrowData')})[:1500])"
