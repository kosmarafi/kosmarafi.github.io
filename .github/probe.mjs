const W="8AMfcuNiwoQH8xKiytkujH5JVjiskER8eRTK7XAfhQ21";
const H={"user-agent":"Mozilla/5.0","origin":"https://www.orca.so","referer":"https://www.orca.so/"};
for(const k of ["owner","owners","address","addresses","wallets","walletAddress","walletAddresses","user","positionOwner","authority"]){
 const p="/v2/solana/positions/closed?"+k+"="+W;const r=await fetch("https://api.orca.so"+p,{headers:H});console.log("TRY",k,r.status,(await r.text()).slice(0,1500))}
