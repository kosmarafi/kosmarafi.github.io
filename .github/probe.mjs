const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const q of ["open=false","active=false","isOpen=false","onlyClosed=true","closedOnly=true","type=closed","filter=closed","closed=1","history=true","includeHistory=true","positionStatus=closed","status=CLOSED","state=CLOSED"]){
 const p="/v2/solana/positions/"+W+"?wallet=true&"+q;const r=await fetch("https://api.orca.so"+p,{headers:H});const t=await r.text();console.log("TRY",q,r.status,t.length,t.slice(0,160))}
for(const p of ["/v2/solana/history/"+W,"/v2/solana/positions/history/"+W,"/v2/solana/closed-positions/"+W,"/v2/solana/portfolio/"+W,"/v2/solana/users/"+W+"/positions","/v1/positions/closed?wallet="+W,"/v2/solana/position-history?wallet="+W]){const r=await fetch("https://api.orca.so"+p,{headers:H});console.log("PATH",p.replace(W,"W"),r.status,(await r.text()).slice(0,160))}
