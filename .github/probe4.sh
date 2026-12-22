#!/bin/bash
for c in 1 8453 42161 137 10 56; do echo "== $c"; curl -s "https://api.fluid.instadapp.io/v2/lending/$c/tokens" | python3 -c "
import sys,json
try:
 d=json.load(sys.stdin)
except Exception as e:
 print('bad',e);sys.exit()
d=d.get('data',d) if isinstance(d,dict) else d
for t in d[:12]:
  a=t.get('asset',{})
  print(t.get('address'),t.get('symbol'),t.get('decimals'),'asset',a.get('symbol'),a.get('address'),'price',a.get('price'),'supplyRate',t.get('supplyRate'),'rewardsRate',t.get('rewardsRate'),'totalAssets',t.get('totalAssets'))
print('keys',list(d[0].keys())[:40] if d else None)
"; done
