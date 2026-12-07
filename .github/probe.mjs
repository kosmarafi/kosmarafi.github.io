for(const o of ["https://kosmarafi.github.io","http://127.0.0.1:8080","https://app.aave.com"]){
 const r=await fetch("https://api.merkl.xyz/v4/users/0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147/rewards?chainId=1",{headers:{Origin:o}});
 const p=await fetch("https://api.merkl.xyz/v4/users/0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147/rewards?chainId=1",{method:"OPTIONS",headers:{Origin:o,"Access-Control-Request-Method":"GET"}});
 console.log("MK",o,r.status,r.headers.get("access-control-allow-origin"),"pre",p.status,p.headers.get("access-control-allow-origin"));}
