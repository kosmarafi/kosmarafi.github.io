set +e
Q(){ curl -s -m 25 -X POST https://api.v3.aave.com/graphql -H 'content-type: application/json' -d "$1" | head -c ${2:-4000}; echo; echo ----; }
for T in Market EmodeMarketCategory EmodeMarketReserveInfo Reserve ReserveSupplyInfo ReserveBorrowInfo UserSetEmodeRequest; do
Q "{\"query\":\"{__type(name:\\\"$T\\\"){fields{name type{name kind ofType{name kind ofType{name}}}} inputFields{name type{name kind ofType{name}}}}}\"}" 3000; done
