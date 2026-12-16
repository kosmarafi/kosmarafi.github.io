for u in https://cdn.jsdelivr.net/npm/@solana/web3.js@1.98.0/lib/index.iife.min.js https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js; do
 h=$(curl -sL "$u" | openssl dgst -sha384 -binary | openssl base64 -A); h2=$(curl -sL "$u" | openssl dgst -sha384 -binary | openssl base64 -A); echo "SRI $u sha384-$h same=$([ "$h" = "$h2" ] && echo y)"; done
curl -sI https://cdn.jsdelivr.net/npm/@solana/web3.js@1.98.0/lib/index.iife.min.js | grep -i 'access-control-allow-origin'
