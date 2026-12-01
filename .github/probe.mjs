const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const p of ["/v2/solana/positions?wallet="+W,"/v2/solana/positions?wallet="+W+"&closed=true","/v2/solana/positions?owner="+W+"&closed=true","/v2/solana/positions?wallet="+W+"&isClosed=true","/v2/solana/positions?wallet="+W+"&includeClosed=true","/v2/solana/positions/closed","/v2/solana/positions/closed?closed=true","/v2/solana/positions?wallet="+W+"&status=closed","/v2/solana/wallet/"+W,"/v2/solana/wallets/"+W+"/positions","/v2/solana/positions/history?wallet="+W]){
 const r=await fetch("https://api.orca.so"+p,{headers:H});console.log("TRY",p.replace(W,"W"),r.status,(await r.text()).slice(0,400))}
