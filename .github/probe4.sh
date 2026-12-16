V=0x6C10bf4e658C1e247f84d2190Ee59f26e9723919
U=0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
R=FB6db00f8Dc3909C11aE836e7D8d249869d4a154
D=0x6e553f65$(printf '%064x' 5000000)000000000000000000000000$(echo $R|tr A-F a-f)
for FROM in "1151111081099710 11111111111111111111111111111111 6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj" "42161 0x0000000000000000000000000000000000000000 0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154"; do set -- $FROM
B='{"fromChain":"'$1'","fromToken":"'$2'","fromAddress":"'$3'","toChain":8453,"toToken":"'$U'","toAmount":"5000000","integrator":"kosmara-defi","toFallbackAddress":"0x'$R'","contractCalls":[{"fromAmount":"5000000","fromTokenAddress":"'$U'","toContractAddress":"'$V'","toContractCallData":"'$D'","toContractGasLimit":"400000","toApprovalAddress":"'$V'","contractOutputsToken":"'$V'"}]}'
echo "== from $1"; curl -s -X POST https://li.quest/v1/quote/contractCalls -H 'content-type: application/json' -d "$B" | node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{try{const j=JSON.parse(d);console.log(j.message||"",j.code||"",j.tool,j.action&&j.action.fromAmount,j.estimate&&j.estimate.toAmount,!!(j.transactionRequest&&j.transactionRequest.data),JSON.stringify(j.includedSteps&&j.includedSteps.map(s=>s.type+":"+s.tool)), JSON.stringify(j.errors||"").slice(0,800))}catch(e){console.log("raw",d.slice(0,600))}})'
done
echo "== tools"; curl -s "https://li.quest/v1/tools" | node -e 'let d="";process.stdin.on("data",x=>d+=x).on("end",()=>{const j=JSON.parse(d);console.log(j.bridges.filter(b=>(b.supportedChains||[]).some(c=>String(c.fromChainId)==="1151111081099710")).map(b=>b.key).join(","))})'
