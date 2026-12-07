const q=async(query,variables)=>{const r=await fetch("https://api.v3.aave.com/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables})});return r.json()};
const mk=[{address:"0x87870Bca3F3fD6335C3F4ce8392D69350B4fA4E2",chainId:1},{address:"0x4e033931ad43597d96D6bcc25c280717730B58B1",chainId:1},{address:"0x0AA97c284e98396202b6A04024F5E2c65026F3c0",chainId:1}];
for(const u of ["0x176F3DAb24a159341c0509bB36B833E7fdd0a132","0x3DdfA8eC3052539b6C9549F12cEA2C295cfF5296","0x9026A229b535ecF0162Dfe48fDeb3c75f7b2A7AE","0x2fb6ac2bA1FB5B8f6c4BD0fE6fE7a2c1d71Fa6D1","0x197F0a20c1d96f7dffd5c7B5453544947e717d66"]){
 const j=await q("query($r:UserBorrowsRequest!){userBorrows(request:$r){market{address chain{chainId}} currency{symbol address decimals imageUrl} debt{amount{value} usd} apy{value}}}",{r:{markets:mk,user:u}});
 console.log("B",u,JSON.stringify(j).slice(0,500));}
