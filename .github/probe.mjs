const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"};
const t=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
let S=[...new Set([...t.matchAll(/(\/_next\/static\/[^"'\\]+?\.js)/g)].map(m=>m[1]))];console.log("SCRIPTS",S.length);
const seen=new Set(),hits=new Set();let i=0;
while(i<S.length&&i<400){const s=S[i++];if(seen.has(s))continue;seen.add(s);try{const x=await (await fetch("https://www.orca.so"+s,{headers:H})).text();
 for(const m of x.matchAll(/["'`](\/v[12]\/[a-z0-9_\-\/{}$.]*)/gi))hits.add(m[1]);
 for(const m of x.matchAll(/[a-zA-Z_]*[Cc]losed[A-Za-z_]*/g))if(/position/i.test(m[0]))hits.add("ID:"+m[0]);
 for(const m of x.matchAll(/static\/chunks\/[^"'\\]+?\.js/g)){const u="/_next/"+m[0];if(!seen.has(u))S.push(u)}}catch(e){}}
console.log("FETCHED",i);[...hits].sort().forEach(h=>console.log("HIT",h));
