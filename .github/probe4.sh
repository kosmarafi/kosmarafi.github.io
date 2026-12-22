set +e
for p in "/requests/v3?limit=1" "/requests?limit=1" "/requests/v1?limit=1"; do echo "## $p"; curl -s -m 20 "https://api.relay.link$p" | head -c 1500; echo; done
