T1=1765000000; T2=1755000000
C=$(node -e 'console.log(encodeURIComponent(JSON.stringify({"coingecko:solana":['$T1','$T2'],"solana:EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v":['$T1'],"ethereum:0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48":['$T1'],"coingecko:ethereum":['$T1'],"solana:JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN":['$T1']})))')
echo "== llama batch"; curl -s -D /tmp/h1 "https://coins.llama.fi/batchHistorical?coins=$C&searchWidth=600" | head -c 900; echo; grep -i "access-control-allow-origin" /tmp/h1
echo "== frankfurter"; curl -s -D /tmp/h2 "https://api.frankfurter.app/2025-08-10..2025-08-14?from=USD&to=EUR" | head -c 400; echo; grep -i "access-control-allow-origin" /tmp/h2
echo "== frankfurter dev"; curl -s "https://api.frankfurter.dev/v1/2025-08-10..2025-08-14?base=USD&symbols=EUR" | head -c 300; echo
