const H={"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36"};
const t=await (await fetch("https://www.orca.so/portfolio",{headers:H})).text();
let S=[...new Set([...t.matchAll(/(\/_next\/static\/[^"'\\]+?\.js)/g)].map(m=>m[1]))];const seen=new Set();let i=0;
while(i<S.length&&i<400){const s=S[i++];if(seen.has(s))continue;seen.add(s);try{const x=await (await fetch("https://www.orca.so"+s,{headers:H})).text();
 for(const m of x.matchAll(/static\/chunks\/[^"'\\]+?\.js/g)){const u="/_next/"+m[0];if(!seen.has(u))S.push(u)}
 if(/closed/i.test(x)){for(const m of x.matchAll(/.{0,220}(?:\/closed|closed["'`]?\s*[:,]\s*!?[0-9a-z"]|positions\/|wallet:\s*!0|"wallet"|wallet=).{0,220}/g)){const v=m[0];if(/fetch|url|api|get\(|\$\{|query|params/i.test(v))console.log("SNIP",s.slice(-30),v.replace(/\s+/g," "))}}}catch(e){}}
