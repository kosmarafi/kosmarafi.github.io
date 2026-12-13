import fs from "fs";
const en = JSON.parse(fs.readFileSync("i18n/en.json", "utf8"));
const ALL = "it af sq am ar hy az eu be bn bs bg ca ceb ny zh-TW co hr cs da nl eo et tl fi fy gl ka el gu ht ha haw iw hi hmn hu is ig id ga jw kn kk km rw ku ky lo la lv lt lb mk mg ms ml mt mi mr mn my ne no or ps fa pl pa ro sm gd sr st sn sd si sk sl so su sw sv tg ta tt te th tk uk ur ug uz vi cy xh yi yo zu".split(" ");
const SH = +process.env.SHARD || 0, NS = +process.env.NSH || 1;
const GTL = ALL.filter((_, i) => i % NS === SH);
const KEEP = /^(Pools?|pools?|Swaps?|Vaults?|Borrow|APR|APY|TVL|Cross-chain|Autoswap|DeFi|KYC|White paper|Kosmara|Max LTV|LTV|Aave( v3| V4)?|Kamino|Jupiter|Morpho|Orca|Raydium|Meteora)$/;
const K1 = Object.keys(en.t), V = K1.map(k => String(en.t[k]).replace(/\s*\n\s*/g, " ")).concat((en.p || []).map(x => String(x[1])));
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function tr(c, txt) {
  for (let a = 0; a < 6; a++) {
    try {
      const r = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=" + encodeURIComponent(c) + "&dt=t", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: "q=" + encodeURIComponent(txt) });
      if (r.status === 429 || r.status >= 500) { await sleep(3000 * (a + 1)); continue; }
      if (!r.ok) { console.log("HTTP", c, r.status); return null; }
      const j = await r.json(); return (j[0] || []).map(x => x[0] || "").join("");
    } catch (e) { await sleep(2000 * (a + 1)); }
  }
  return null;
}
fs.mkdirSync("out/auto", { recursive: true });
let tot = 0;
for (const c of GTL) {
  const out = new Array(V.length), G = []; let g = [], len = 0;
  V.forEach((v, i) => { if (KEEP.test(v)) { out[i] = v; return; } const l = v.length + 1; if (len + l > 4000 && g.length) { G.push(g); g = []; len = 0; } g.push(i); len += l; });
  if (g.length) G.push(g);
  for (let a = 0; a < G.length; a += 4) await Promise.all(G.slice(a, a + 4).map(async ix => {
    const t = await tr(c, ix.map(i => V[i]).join("\n")); if (!t) return; const L = t.split("\n");
    if (L.length === ix.length) ix.forEach((i, k) => out[i] = L[k].trim());
    else for (const i of ix) { const t1 = await tr(c, V[i]); if (t1) out[i] = t1.trim(); }
  }));
  const d = { t: {}, p: [] }; let n = 0;
  K1.forEach((k, i) => { if (out[i]) { d.t[k] = out[i]; n++; } });
  (en.p || []).forEach((x, i) => { const v = out[K1.length + i]; if (v) d.p.push([x[0], v + (x[1].match(/\s*$/)[0])]); });
  fs.writeFileSync("out/auto/" + c + ".json", JSON.stringify(d));
  console.log("LANG", c, n, "/", K1.length); tot++;
  await sleep(300);
}
console.log("DONE", tot);
// merge
