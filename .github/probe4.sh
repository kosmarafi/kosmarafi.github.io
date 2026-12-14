mkdir -p /tmp/j && cd /tmp/j && npm init -y >/dev/null && npm i @jup-ag/lend >/dev/null 2>&1
D=node_modules/@jup-ag/lend/dist
F=$(grep -l "OperateParams" $D/shared/*.d.mts | head -3); for f in $F; do echo "=== $f"; grep -v "^\s*\*" $f | grep -v "^\s*/\*\*" | head -120; done
echo "=== API"; grep -v "^\s*\*" $D/api/index.d.mts | grep -v "^\s*/\*\*" | head -150
echo "=== INDEX"; cat $D/index.d.mts | head -40
grep -rn "getUserPositions\|getAllUserPositions\|positionsByUser\|getUserPosition" $D/*.d.mts $D/*/*.d.mts | head
ls $D/borrow; wc -c $D/borrow/index.mjs $D/shared/*.mjs | tail -3
