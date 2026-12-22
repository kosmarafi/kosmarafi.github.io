set +e
curl -s -m 20 "https://api.relay.link/requests/v2?limit=1" | head -c 3000; echo
echo ==
RID=$(curl -s -m 20 "https://api.relay.link/requests/v2?limit=1" | jq -r '.requests[0].id')
curl -s -m 20 "https://api.relay.link/requests/v2?id=$RID" | jq -c '.requests[0]|{id,status,user,recipient,keys:keys,data:(.data|keys),meta:(.data.metadata|keys),appFees:.data.appFees,cin:.data.metadata.currencyIn,fees:.data.fees}' | head -c 2500; echo
echo == app fees recipient filter
curl -s -m 20 "https://api.relay.link/requests/v2?limit=2&referrer=0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154" | jq -c '.requests|length'
