const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"};
const t=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
let S=[...new Set([...t.matchAll(/(\/_next\/static\/[^"'\\]+?\.js)/g)].map(m=>m[1]))];const seen=new Set();let i=0;
while(i<S.length&&i<400){const s=S[i++];if(seen.has(s))continue;seen.add(s);try{const x=await (await fetch("https://www.orca.so"+s,{headers:H})).text();
 for(const m of x.matchAll(/static\/chunks\/[^"'\\]+?\.js/g)){const u="/_next/"+m[0];if(!seen.has(u))S.push(u)}
 if(/closedPositions|ClosedPositions/.test(x)){console.log("CHUNK",s,x.length);
  for(const m of x.matchAll(/.{0,300}(?:closedPositions|ClosedPositions|"closed"|\/closed).{0,300}/g)){const v=m[0];if(/queryKey|fetch|\.get\(|url|\/v2|api|path|endpoint/i.test(v))console.log("SNIP",v.replace(/\s+/g," "))}}}catch(e){}}
