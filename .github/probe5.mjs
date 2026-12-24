const j=async(u)=>{const r=await fetch(u);return{s:r.status,h:r.headers.get("access-control-allow-origin"),b:await r.json().catch(()=>null)}};
const V=(await j("https://lite-api.jup.ag/lend/v1/borrow/vaults")).b;const m={};
(V||[]).forEach(v=>{const s=v.supplyToken||{};if(+s.stakingApr>0)m[s.address]=[s.uiSymbol||s.symbol,s.stakingApr,s.price]});console.log("JUPLST",JSON.stringify(m));
const s1=await j("https://extra-api.sanctum.so/v1/apy/latest?lst=jitoSOL&lst=mSOL&lst=jupSOL&lst=bSOL&lst=INF");console.log("SANCTUM",s1.s,s1.h,JSON.stringify(s1.b).slice(0,400));
