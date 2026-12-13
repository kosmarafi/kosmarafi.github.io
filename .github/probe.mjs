import fs from "fs";
const log = (...a) => console.log(...a);
eval(fs.readFileSync("borrow.js", "utf8")); const B = globalThis.kzBorrow;
const AN = "http://127.0.0.1:8545";
const rpc = async (m, p) => { const r = await fetch(AN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: m, params: p }) }); const j = await r.json(); if (j.error) throw new Error(m + ": " + JSON.stringify(j.error)); return j.result; };
const W = "0x1111111111111111111111111111111111111234";
await rpc("anvil_impersonateAccount", [W]); await rpc("anvil_setBalance", [W, "0x56BC75E2D63100000"]);
/* V4 en el fork */
try { const M4 = (await B.markets()).filter(m => m.v4); log("V4M", M4.length, M4.map(m => m.chain + ":" + m.name + " R" + m.R.length).join(" | "));
  B.CHX[1].rpc = [AN]; const mm = M4.find(m => m.chain === 1 && /Main/.test(m.name)); const we = mm.R.find(r => r.sym === "WETH"), us = mm.R.find(r => r.sym === "USDC"); log("V4RES", JSON.stringify({ we, us, pool: mm.pool }));
  const send = async t => { const h = await rpc("eth_sendTransaction", [{ from: W, to: t.to, data: t.data, value: t.value || "0x0", gas: "0x2DC6C0" }]); let r = null; for (let k = 0; k < 40 && !r; k++) { r = await rpc("eth_getTransactionReceipt", [h]); if (!r) await new Promise(z => setTimeout(z, 500)); } return r && r.status; };
  const E18 = 10n ** 18n; log("V4 wrap", await send(B.wrapTx(we.asset, E18)), "appr", await send(B.approveTx(we.asset, mm.pool, E18)), "supply", await send(B.supply4(mm.pool, we.rid, E18, W)), "col", await send(B.setCol4(mm.pool, we.rid, W)));
  log("V4 borrow", await send(B.borrow4(mm.pool, us.rid, 100000000n, W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 col again", await send(B.setCol4(mm.pool, we.rid, W)));
  const slot = (await import("child_process")).execSync("cast index address " + W + " 9").toString().trim(); await rpc("anvil_setStorageAt", ["0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", slot, "0x" + (200000000n).toString(16).padStart(64, "0")]);
  log("V4 appr", await send(B.approveTx(us.asset, mm.pool, 300000000n)));
    const w = x => BigInt(x).toString(16).padStart(64, "0");
  log("V4 repayFFFF", await send({ to: mm.pool, data: "0xb1e8f8ef" + w(us.rid) + "f".repeat(64) + w(W) }), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 repay50", await send(B.repay4(mm.pool, us.rid, 50000000n, W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 repay7f", await send(B.repay4(mm.pool, us.rid, "max", W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 repay60", await send(B.repay4(mm.pool, us.rid, 60000000n, W)), "usdc", String(await B.balance(1, us.asset, W)));
  log("V4 withdraw", await send(B.withdraw4(mm.pool, we.rid, "max", W)), "weth", String(await B.balance(1, we.asset, W)));
  log("V4 withdrawFF", await send({ to: mm.pool, data: "0x0ad58d2f" + BigInt(we.rid).toString(16).padStart(64,"0") + "f".repeat(64) + BigInt(W).toString(16).padStart(64,"0") }), "weth", String(await B.balance(1, we.asset, W)));
  B.CHX[1].rpc = ["https://ethereum-rpc.publicnode.com"];
} catch (e) { log("V4 ERR", e.message); }
