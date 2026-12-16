for n in mainnet base arbitrum optimism; do
 curl -s https://raw.githubusercontent.com/balancer/balancer-deployments/master/addresses/$n.json > /tmp/$n.json
 node -e '
 const j=require("/tmp/'$n'.json");const out=[];
 for(const [task,v] of Object.entries(j)){ if(v.status!=="ACTIVE")continue; for(const c of (v.contracts||[])){ if(/^(Router|Vault|BalancerQueries|BatchRouter|CompositeLiquidityRouter|BufferRouter)$/.test(c.name)) out.push(c.name+"="+c.address+" ("+task+")") } }
 console.log("BAL '$n'", out.join(" | "))'
done
