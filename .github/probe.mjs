import fs from "fs";
import { chromium } from "playwright";
const log = (...a) => console.log(...a);
const shot = async (pg, tag) => { const b = (await pg.screenshot({ fullPage: false })).toString("base64"); for (let i = 0; i * 60000 < b.length; i++) log("IMG", tag, i, b.slice(i * 60000, (i + 1) * 60000)); };
eval(fs.readFileSync("borrow.js", "utf8")); const B = globalThis.kzBorrow;
/* 1) Datos del comparador */
try { const M = await B.markets(); log("AAVE", M.length, M.map(m => m.chain + ":" + m.name).join(" | "));
  const e = M.find(m => m.chain === 1 && m.name === "Aave v3"); log("CORE", e && e.pool, JSON.stringify(e && e.R.filter(r => /^(WETH|USDC|WBTC)$/.test(r.sym)).map(r => ({ s: r.sym, b: r.bApy, ltv: r.ltv, lt: r.lt, liq: r.liq, nat: r.nat, cc: r.canCol, cb: r.canBor, px: r.px })))); } catch (e) { log("AAVE ERR", e.message); }
try { const K = await B.kamino(); log("KAMINO", K.length, JSON.stringify(K.slice(0, 3))); } catch (e) { log("KAMINO ERR", e.message); }
try { const r = await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/vaults")).json(); log("JUPRAW", JSON.stringify(r[0]).slice(0, 2500)); const J = await B.jupLend(); log("JUP", J.length, JSON.stringify(J.slice(0, 3))); } catch (e) { log("JUP ERR", e.message); }
/* 2) Fork de Ethereum */
const AN = "http://127.0.0.1:8545";
const rpc = async (m, p) => { const r = await fetch(AN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params: p }) }); const j = await r.json(); if (j.error) throw new Error(m + ": " + JSON.stringify(j.error)); return j.result; };
const W = "0x1111111111111111111111111111111111111234";
await rpc("anvil_impersonateAccount", [W]); await rpc("anvil_setBalance", [W, "0x56BC75E2D63100000"]);
/* V4 en el fork */
try { const M4 = (await B.markets()).filter(m => m.v4); log("V4M", M4.length, M4.map(m => m.chain + ":" + m.name + " R" + m.R.length).join(" | "));
  B.CHX[1].rpc = [AN]; const mm = M4.find(m => m.chain === 1 && /Main/.test(m.name)); const we = mm.R.find(r => r.sym === "WETH"), us = mm.R.find(r => r.sym === "USDC"); log("V4RES", JSON.stringify({ we, us, pool: mm.pool }));
  const send = async t => { const h = await rpc("eth_sendTransaction", [{ from: W, to: t.to, data: t.data, value: t.value || "0x0", gas: "0x2DC6C0" }]); const r = await rpc("eth_getTransactionReceipt", [h]); return r && r.status; };
  const E18 = 10n ** 18n; log("V4 wrap", await send(B.wrapTx(we.asset, E18)), "appr", await send(B.approveTx(we.asset, mm.pool, E18)), "supply", await send(B.supply4(mm.pool, we.rid, E18, W)), "col", await send(B.setCol4(mm.pool, we.rid, W)));
  log("V4 borrow", await send(B.borrow4(mm.pool, us.rid, 100000000n, W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 col again", await send(B.setCol4(mm.pool, we.rid, W)));
  log("V4 appr", await send(B.approveTx(us.asset, mm.pool, 101000000n)), "repay", await send(B.repay4(mm.pool, us.rid, "max", W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 withdraw", await send(B.withdraw4(mm.pool, we.rid, "max", W)), "weth", String(await B.balance(1, we.asset, W)));
  B.CHX[1].rpc = ["https://ethereum-rpc.publicnode.com"];
} catch (e) { log("V4 ERR", e.message); }
/* 3) Interfaz */
let s = fs.readFileSync("index.html", "utf8");
s = s.replace('else if(v==="borrow")rBr()};', 'else if(v==="borrow")rBr()};window._br={get BR(){return BR},brOpen:brOpen,rBr:rBr,rBm:rBm,bmGo:bmGo,get BM(){return BM},setEv:function(p,a){S.ev=p;S.eaddr=a;S.wch.e=a},setHD:function(L){HD.evm=L;HD.key=(S.pk||"")+"|"+S.eaddr;HD.at=Date.now();HD.ld=2}};');
fs.writeFileSync("_t.html", s);
const br = await chromium.launch();
for (const [W0, H, tag] of [[390, 844, "m"], [1280, 900, "d"]]) {
  const pg = await br.newPage({ viewport: { width: W0, height: H } });
  pg.on("pageerror", e => log("PAGEERR", tag, e.message)); pg.on("console", m => { if (m.type() === "error") log("CONSOLE", tag, m.text().slice(0, 300)); });
  await pg.goto("http://127.0.0.1:8080/_t.html#borrow"); await pg.waitForTimeout(9000);
  await shot(pg, tag + "1");
  log("CMP", tag, (await pg.locator("#brCmp").innerText()).slice(0, 900).replace(/\n/g, " | "));
  if (tag === "m") {
    await pg.click('[data-brw="USDT"]'); await pg.click('[data-brc="SOL"]'); await pg.waitForTimeout(600);
    log("CMP2", (await pg.locator("#brCmp").innerText()).slice(0, 700).replace(/\n/g, " | ")); await shot(pg, "m2");
    await pg.click('[data-brw="USDC"]'); await pg.click('[data-brc="ETH"]'); await pg.waitForTimeout(400);
    /* wallet falsa contra el fork */
    await pg.evaluate(({ AN, W }) => { kzBorrow.CHX[1].rpc = [AN];
      const fw = async (method, params) => { const r = await fetch(AN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }); const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result; };
      const p = { request: async ({ method, params }) => { if (method === "eth_chainId") return "0x1"; if (method === "eth_requestAccounts" || method === "eth_accounts") return [W]; if (method === "wallet_switchEthereumChain") return null; if (method.startsWith("wallet_")) throw new Error("no"); if (method === "eth_sendTransaction") params[0].from = W; return fw(method, params || []); } };
      window._br.setEv(p, W); window._br.setHD([{c:1,m:"0x0000000000000000000000000000000000000000",s:"ETH",d:18,a:100,px:2000,v:200000,ok:true},{c:1,m:"0xdAC17F958D2ee523a2206206994597C13D831ec7",s:"USDT",d:6,a:1000,px:1,v:1000,ok:true}]); }, { AN, W });
    /* pulsar la fila de Aave Ethereum */
    await pg.evaluate(() => { window._br.BR.lim = 99; window._br.rBr(); }); const idx = await pg.evaluate(() => (window._br.BR.vis || []).findIndex(r => r.go && r.net === "Ethereum" && r.pr === "Aave" && !r.sub));
    log("IDX", idx);
    await pg.click('[data-brgo="' + idx + '"]'); await pg.waitForTimeout(3500);
    await pg.fill("#bmca", "1"); await pg.waitForTimeout(300); await pg.click('[data-br="bmax"]'); await pg.waitForTimeout(300);
    log("MODAL", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 900)); await shot(pg, "m3");
    await pg.fill("#bmba", "500"); await pg.waitForTimeout(300);
    await pg.click('[data-br="go"]'); await pg.waitForTimeout(25000);
    log("DONE", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 600)); await shot(pg, "m4");
    await pg.waitForFunction(() => !window._br.BR.posBusy, null, { timeout: 60000 }); await pg.waitForTimeout(500);
    const acc = await pg.evaluate(async W => { const M = await kzBorrow.markets(); const m = M.find(x => x.chain === 1 && x.name === "Aave v3"); const a = await kzBorrow.account(1, m.pool, W); const u = m.R.find(r => r.sym === "USDC"), e = m.R.find(r => r.sym === "WETH");
      window._g = { chain: 1, pool: m.pool, name: m.name, cn: m.cn, col: [{ sym: "WETH", asset: e.asset, dec: 18, amt: 1, usd: a.col, isCol: true }], debt: [{ sym: "USDC", asset: u.asset, dec: 6, amt: 500.001, usd: 500, apy: u.bApy }], acc: a };
      window._br.BR.pos = { aave: [window._g], v4: [], kam: [{ name: "Main Market", dep: 1250, bor: 300, ltv: 24 }] }; window._br.BR.posKey = W + "|"; window._br.BR.posAt = Date.now(); window._br.rBr(); return a; }, W);
    log("ACC", JSON.stringify(acc));
    await pg.click('[data-act="closeps"]'); await pg.waitForTimeout(500); await pg.evaluate(() => scrollTo(0, 0)); await shot(pg, "m5");
    log("PANEL", (await pg.locator("#brMain").innerText()).replace(/\n/g, " | ").slice(0, 900));
    /* devolver todo: dar USDC extra para intereses */
    const usdcSlot = (await import("child_process")).execSync("cast index address " + W + " 9").toString().trim();
    await rpc("anvil_setStorageAt", ["0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", usdcSlot, "0x" + (600000000n).toString(16).padStart(64, "0")]);
    await pg.click('[data-bra="repay"][data-bri="0"]'); await pg.waitForTimeout(2500); await pg.click('[data-br="bmax"]'); await pg.waitForTimeout(300); await shot(pg, "m6");
    await pg.click('[data-br="go"]'); await pg.waitForTimeout(20000); log("REPAY", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 400));
    const a2 = await pg.evaluate(async W => kzBorrow.account(1, window._g.pool, W), W); log("ACC2", JSON.stringify(a2));
    await pg.evaluate(() => { window._g.debt = []; window._br.BR.pos.aave = [window._g]; });
    await pg.evaluate(() => document.querySelector('[data-act="closeps"]').click());
    await pg.evaluate(() => window._br.brOpen("withdraw", null, window._g)); await pg.waitForTimeout(2500); await pg.click('[data-br="cmax"]'); await pg.waitForTimeout(300); await shot(pg, "m7");
    await pg.click('[data-br="go"]'); await pg.waitForTimeout(20000); log("WD", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 400));
    const a3 = await pg.evaluate(async W => kzBorrow.account(1, window._g.pool, W), W); log("ACC3", JSON.stringify(a3));
    await rpc("anvil_setStorageAt", ["0xdAC17F958D2ee523a2206206994597C13D831ec7", (await import("child_process")).execSync("cast index address " + W + " 2").toString().trim(), "0x" + (1000000000n).toString(16).padStart(64, "0")]);
    await pg.evaluate(() => document.querySelector('[data-act="closeps"]') && document.querySelector('[data-act="closeps"]').click());
    await pg.evaluate(async () => { const M = await kzBorrow.markets(); const m = M.find(x => x.chain === 1 && x.name === "Aave v3"); const e = m.R.find(r => r.sym === "WETH"), u = m.R.find(r => r.sym === "USDC"); await window._br.brOpen("new", m, null, { c: e.asset, b: u.asset }); });
    await pg.waitForTimeout(2500); await pg.click("[data-bpk]"); await pg.waitForTimeout(700); await shot(pg, "m8");
    const ui = await pg.evaluate(() => [...document.querySelectorAll("[data-bpi]")].findIndex(b => /USDT/.test(b.textContent))); log("USDTIDX", ui);
    await pg.click('[data-bpi="' + ui + '"]'); await pg.waitForTimeout(600); await pg.fill("#bmca", "500"); await pg.fill("#bmba", "100"); await pg.waitForTimeout(400); await shot(pg, "m9");
    log("MODAL2", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 700));
    await pg.click('[data-br="go"]'); await pg.waitForTimeout(40000); log("SWAPDONE", (await pg.locator("#ps").innerText()).replace(/\n/g, " | ").slice(0, 500));
    const a4 = await pg.evaluate(async W => kzBorrow.account(1, window._g.pool, W), W); log("ACC4", JSON.stringify(a4));
    log("ETH", BigInt(await rpc("eth_getBalance", [W, "latest"])).toString(), "WETH", BigInt(await rpc("eth_call", [{ to: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", data: "0x70a08231" + W.slice(2).padStart(64, "0") }, "latest"])).toString());
  } else {
    await pg.evaluate(() => { const A="0x2222222222222222222222222222222222222222";window._br.setEv({request:async()=>null},A); window._br.BR.pos = { aave: [{ chain: 8453, pool: "0xA238Dd80C259a72e81d7e4664a9801593F98d1c5", name: "Aave v3", cn: "Base", col: [{ sym: "WETH", amt: 0.5, usd: 1700, isCol: true }], debt: [{ sym: "USDC", amt: 600, usd: 600, apy: 5.2 }], acc: { col: 1700, debt: 600, avail: 760, lt: .83, ltv: .8, hf: 2.35 } }], v4: [], kam: [] }; window._br.BR.posKey = A+"|"; window._br.BR.posAt=Date.now(); window._br.rBr(); });
    await pg.waitForTimeout(500); await shot(pg, "d2");
  }
  await pg.close();
}
await br.close();
