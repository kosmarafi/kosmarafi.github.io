const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const k of ["address","addresses","walletAddress","wallets","account","positionAuthority","authority","owners","user","id","q"]){
 const p="/v2/solana/positions/closed?wallet=true&"+k+"="+W;const r=await fetch("https://api.orca.so"+p,{headers:H});const t=await r.text();console.log("TRY",k,r.status,t.length,t.slice(0,300))}
