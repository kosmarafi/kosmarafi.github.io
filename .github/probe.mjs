import { chromium } from "playwright";
const b=await chromium.launch();const pg=await (await b.newContext()).newPage();
await pg.goto("http://127.0.0.1:8080/",{waitUntil:"domcontentloaded"});
for(const u of ["https://api.merkl.xyz/v4/users/0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147/rewards?chainId=1","https://api.merkl.xyz/v4/users/0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147/rewards?chainId=1,8453","https://api.merkl.xyz/v4/users/0xc91FC9Dd7f1Bb6Ec429edDB577b9Ace6236B2147/rewards?chainId=1&chainId=8453"])
 console.log("MK",u.slice(-30),await pg.evaluate(async u=>{try{const r=await fetch(u);return r.status+" "+(await r.text()).slice(0,120)}catch(e){return "ERR "+e}},u));
await b.close();
