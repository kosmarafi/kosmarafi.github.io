cat > /tmp/p.mjs <<'JS'
const W="6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj";
const j=await (await fetch(`https://stats-api.mainnet.orca.so/api/pnl/history?wallet=${W}&action_type=close_position&limit=100`)).json();
const L=j.data.filter(x=>x.total_fees_collected.usd_value>0.5).sort((a,b)=>b.total_fees_collected.usd_value-a.total_fees_collected.usd_value).slice(0,3);
for(const x of L){
  console.log("POS",JSON.stringify({sig:x.transaction_signature,a:x.token_a,b:x.token_b,pnl:x.realized_pnl,fees:x.total_fees_collected,dep:x.total_deposits_usd}));
  const r=await (await fetch("https://api.mainnet-beta.solana.com",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"getTransaction",params:[x.transaction_signature,{maxSupportedTransactionVersion:0,encoding:"jsonParsed"}]})})).json();
  const m=r.result&&r.result.meta;if(!m){console.log("NOTX",JSON.stringify(r).slice(0,300));continue}
  const pre={},post={};
  m.preTokenBalances.filter(t=>t.owner===W).forEach(t=>pre[t.mint]=t.uiTokenAmount);
  m.postTokenBalances.filter(t=>t.owner===W).forEach(t=>post[t.mint]=t.uiTokenAmount);
  const keys=r.result.transaction.message.accountKeys.map(k=>k.pubkey||k);const wi=keys.indexOf(W);
  console.log("SOLDELTA",(m.postBalances[wi]-m.preBalances[wi])/1e9);
  for(const k of new Set([...Object.keys(pre),...Object.keys(post)]))console.log("TOK",k,(pre[k]||{}).amount,(post[k]||{}).amount,(post[k]||pre[k]).decimals);
  const logs=(m.logMessages||[]).filter(l=>/Instruction:/.test(l));console.log("IX",logs.join(" | ").slice(0,600));
  await new Promise(r=>setTimeout(r,1500));
}
JS
node /tmp/p.mjs
