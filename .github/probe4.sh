#!/bin/bash
curl -s -D - -o /dev/null -H "Origin: https://cristiancgrd13-cpu.github.io" "https://kosmara-points.kosmarafi.workers.dev/top" | grep -i "access-control-allow-origin"
curl -s "https://base-rpc.publicnode.com" -H "content-type: application/json" -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"eth_call\",\"params\":[{\"to\":\"0x6C10bf4e658C1e247f84d2190Ee59f26e9723919\",\"data\":\"0x70a08231000000000000000000000000FB6db00f8Dc3909C11aE836e7D8d249869d4a154\"},\"latest\"]}"
