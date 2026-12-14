mkdir -p /tmp/j && cd /tmp/j && npm init -y >/dev/null && npm i @jup-ag/lend 2>&1 | tail -3
cat node_modules/@jup-ag/lend/package.json | head -60
find node_modules/@jup-ag/lend -name "*.d.ts" | head -30
for f in $(find node_modules/@jup-ag/lend -name "*.d.ts" | grep -i -E "borrow|vault|index" | head -6); do echo "=== $f"; grep -n -E "export|function|getOperate|positionId|colAmount|debtAmount" $f | head -80; done
curl -s "https://lite-api.jup.ag/lend/v1/borrow/vaults" | head -c 1500; echo
curl -s "https://lite-api.jup.ag/lend/v1/borrow/positions?users=7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" | head -c 600; echo
