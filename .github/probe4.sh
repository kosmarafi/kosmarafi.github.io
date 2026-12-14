npm i @solana/web3.js@1 @jup-ag/lend bn.js >/dev/null 2>&1
D=node_modules/@jup-ag/lend/dist
grep -v "^\s*\*" $D/flashloan/index.d.mts | grep -v "^\s*/\*\*" | head -70
node .github/probe4.mjs
