const B="https://gateway.liquify.com/chain/thorchain_api/thorchain";
const P=await (await fetch(B+"/pools")).json();const I=await (await fetch(B+"/inbound_addresses")).json();
const by={};P.forEach(p=>{const c=p.asset.split(".")[0];(by[c]=by[c]||[]).push(p.asset.split("-")[0]+"("+p.status+(p.trading_halted?",H":"")+")")});
for(const c in by)console.log("C",c,by[c].length,by[c].join(" "));
console.log("IN",I.map(c=>c.chain+(c.halted?":halted":"")+(c.chain_trading_paused?":tpause":"")+(c.global_trading_paused?":gpause":"")).join(" "));
