R=https://api.mainnet-beta.solana.com
S=$(curl -s $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getSignaturesForAddress","params":["jupr81YtYssSyPt8jbnGuiWon5f6x9TcDEFxYe3Bdzi",{"limit":15}]}' | python3 -c "import json,sys;print(' '.join(x['signature'] for x in json.load(sys.stdin)['result'] if not x['err']))")
U=""
for s in $S; do u=$(curl -s $R -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getTransaction","params":["'$s'",{"encoding":"json","maxSupportedTransactionVersion":0}]}' | python3 -c "import json,sys;t=json.load(sys.stdin)['result'];print(t['transaction']['message']['accountKeys'][0])" 2>/dev/null); U="$U $u"; sleep 0.3; done
echo USERS $U
for u in $(echo $U | tr ' ' '\n' | sort -u | head -6); do echo "== $u"; curl -s "https://lite-api.jup.ag/lend/v1/borrow/positions?users=$u" | head -c 700; echo; done
