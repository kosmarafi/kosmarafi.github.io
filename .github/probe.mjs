const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21",now=Math.floor(Date.now()/1e3);
for(const q of ["&from="+(now-7*86400),"&from="+(now-7*86400)*1000,"&from="+new Date((now-7*86400)*1e3).toISOString(),"&from_timestamp="+(now-7*86400),"&start="+(now-7*86400)]){
 const r=await fetch("https://stats-api.mainnet.orca.so/api/pnl/history?wallet="+W+"&action_type=close_position&limit=5"+q);const t=await r.text();console.log("Q",q,r.status,t.slice(0,300))}
