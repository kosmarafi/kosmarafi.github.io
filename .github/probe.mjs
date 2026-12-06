for (const q of ["ANTHROPIC","ANT"]) {
  const j=await (await fetch("https://api.orca.so/v2/solana/pools/search?q="+q+"&limit=8")).json();
  for (const p of (j.data||[])) console.log("Q",q,p.address,p.tokenA.symbol,p.tokenA.address,p.tokenB.symbol,Math.round(p.tvlUsdc),Math.round((p.stats?.["24h"]?.volume)||0),p.feeRate);
}
