curl -s "https://stats-api.mainnet.orca.so/api/pnl/history?wallet=6nvzvcSRsQg6NaxwXGErdwmTLTL1jk5T7TssVNDxzqzj&action_type=close_position&limit=4" > /tmp/o.json
node -e '
const j=JSON.parse(require("fs").readFileSync("/tmp/o.json","utf8"));const L=j.data||j.items||j.positions||j;
console.log("TOP",Object.keys(j));const a=Array.isArray(L)?L:(L.data||[]);
a.slice(0,4).forEach(x=>console.log("ITEM",JSON.stringify(x).slice(0,2500)));'
