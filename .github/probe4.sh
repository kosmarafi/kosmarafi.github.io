mkdir -p /tmp/j && cd /tmp/j && npm init -y >/dev/null && npm i @jup-ag/lend >/dev/null 2>&1
D=node_modules/@jup-ag/lend/dist
sed -n 1,120p $D/api/index.mjs
grep -o 'MAX_REPAY_AMOUNT[^;]*;\|MIN_I128[^;]*;\|MAX_WITHDRAW_AMOUNT[^;]*;' -r $D/shared/*.mjs | head
grep -o 'const [a-zA-Z_]* = new BN("-[0-9]*")' -r $D/shared/*.mjs | head
grep -n 'nftsByOwner\|getAllPositions\|positionsByOwner\|getUserPositions' -r $D | head
