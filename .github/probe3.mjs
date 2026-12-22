const rpc=async(u,m,p)=>{const r=await fetch(u,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:m,params:p})});return (await r.json())};
const R="https://base-rpc.publicnode.com",TR="0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const B=parseInt((await rpc(R,"eth_blockNumber",[])).result,16);
for(const npm of ["0xa990c6a764b73bf43cee5bb40339c3322fb9d55f","0x827922686190790b37229fd06084350e74485b72"]){
 const j=await rpc(R,"eth_getLogs",[{address:npm,fromBlock:"0x"+(B-40000).toString(16),toBlock:"latest",topics:[TR]}]);const L=j.result||[];console.log(npm,"logs",L.length,j.error&&j.error.message);
 const tos={};L.forEach(l=>{if(l.topics.length<4)return;const f="0x"+l.topics[1].slice(26),t="0x"+l.topics[2].slice(26);if(/^0x0+$/.test(f)||/^0x0+$/.test(t))return;tos[t]=(tos[t]||0)+1});console.log("top to",Object.entries(tos).sort((a,b)=>b[1]-a[1]).slice(0,5));
 const l=L.find(l=>l.topics.length==4&&!/^0x0+$/.test("0x"+l.topics[1].slice(26))&&!/^0x0+$/.test("0x"+l.topics[2].slice(26)));
 if(l){const f="0x"+l.topics[1].slice(26),t="0x"+l.topics[2].slice(26),id=BigInt(l.topics[3]);
  for(const [n,d] of [["stakedContains",`0xc69deec5${f.slice(2).padStart(64,"0")}${id.toString(16).padStart(64,"0")}`],["stakedLength","0xae775c32"+f.slice(2).padStart(64,"0")],["rewardToken","0xf7c618c1"],["nft","0x47ccca02"],["owner of id","x"]]){
   const r=n==="owner of id"?await rpc(R,"eth_call",[{to:npm,data:"0x6352211e"+id.toString(16).padStart(64,"0")},"latest"]):await rpc(R,"eth_call",[{to:t,data:d},"latest"]);console.log(n,t,JSON.stringify(r.result||r.error).slice(0,140))}}
}
// Historical RPC depth test with real timestamps
const tests={8453:["https://mainnet.base.org","https://base.drpc.org","https://base-rpc.publicnode.com","https://base.meowrpc.com","https://base-mainnet.public.blastapi.io","https://base.gateway.tenderly.co","https://developer-access-mainnet.base.org","https://1rpc.io/base"],
 1:["https://eth.drpc.org","https://1rpc.io/eth","https://eth.meowrpc.com","https://eth-mainnet.public.blastapi.io","https://mainnet.gateway.tenderly.co","https://rpc.mevblocker.io"],
 10:["https://mainnet.optimism.io","https://optimism.drpc.org","https://optimism.gateway.tenderly.co","https://optimism-mainnet.public.blastapi.io"],
 42161:["https://arb1.arbitrum.io/rpc","https://arbitrum.drpc.org","https://arbitrum.gateway.tenderly.co","https://arbitrum-one.public.blastapi.io"]};
const V={8453:"0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9",1:"0xbeef088055857739C12CD3765F20b7679Def0f51",10:"0x3d63934715b6D4c4DFbBC1a00Fe2A2145079DD76",42161:"0x7c574174DA4b2be3f705c6244B4BfA0815a8B3Ed"};
for(const c of Object.keys(tests)){const U=tests[c];
 let bt=null,B0=null,T0=null;for(const u of U){try{const a=(await rpc(u,"eth_getBlockByNumber",["latest",false])).result;B0=parseInt(a.number,16);T0=parseInt(a.timestamp,16);const b=(await rpc(u,"eth_getBlockByNumber",["0x"+(B0-100000).toString(16),false])).result;bt=(T0-parseInt(b.timestamp,16))/100000;break}catch(e){}}
 console.log("chain",c,"bt",bt);
 for(const u of U){const out=[];for(const d of [7,30,60,92]){const blk="0x"+Math.round(B0-d*86400/bt).toString(16);try{const r=await rpc(u,"eth_call",[{to:V[c],data:"0x07a2d13a0000000000000000000000000000000000000000000000000de0b6b3a7640000"},blk]);out.push(d+":"+(r.result?"ok":String((r.error||{}).message).slice(0,40)))}catch(e){out.push(d+":X")}}console.log(" ",u,out.join(" | "))}}
