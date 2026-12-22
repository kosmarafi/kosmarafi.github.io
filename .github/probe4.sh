set +e
Q(){ curl -s -m 25 -X POST https://api.v3.aave.com/graphql -H 'content-type: application/json' -d "$1" | head -c ${2:-4000}; echo; echo ----; }
for T in LeverageQuoteRequest LeverageQuoteResult PrepareOrderRequest TokenSwapQuoteRequest SupplySwapQuoteRequest; do
Q "{\"query\":\"{__type(name:\\\"$T\\\"){kind inputFields{name type{name kind ofType{name kind ofType{name}}}} fields{name type{name kind ofType{name kind}}} possibleTypes{name}}}\"}" 2500; done
Q '{"query":"{__schema{types{name}}}"}' 100000 | tr ',' '\n' | grep -i "leverage\|swap\|order" | head -60
