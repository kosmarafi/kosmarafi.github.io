const now=Math.floor(Date.now()/1e3);
for(const u of ["https://api.geckoterminal.com/api/v2/networks/base/pools/0x6c561b446416e1a00e8e93e221854d6ea4171372/ohlcv/minute?aggregate=15&limit=1&currency=token&token=0x4200000000000000000000000000000000000006&before_timestamp="+(now-3600),
"https://api.geckoterminal.com/api/v2/networks/base/pools/0x6c561b446416e1a00e8e93e221854d6ea4171372/ohlcv/minute?aggregate=15&limit=1&currency=token&token=base&before_timestamp="+(now-3600),
"https://api.geckoterminal.com/api/v2/networks/base/pools/0x6c561b446416e1a00e8e93e221854d6ea4171372/ohlcv/minute?aggregate=15&limit=1&before_timestamp="+(now-3600)]){
 const r=await fetch(u,{headers:{Origin:"https://kosmarafi.github.io"}});console.log("GT",r.status,r.headers.get("access-control-allow-origin"),(await r.text()).slice(0,300));}
