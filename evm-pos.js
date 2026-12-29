/* Posiciones de liquidez EVM (Uniswap v3 y PancakeSwap v3) en Ethereum y BNB Chain.
   Lee los NFT de posición con nodos públicos y prepara las transacciones (cobrar, retirar, cerrar, depositar)
   para que las firme la wallet del usuario. Sin librerías: llamadas JSON-RPC y codificación ABI a mano. */
(function (G) {
  "use strict";
  var CH = {
    ETH: { name: "Ethereum", id: 1, rpc: ["https://ethereum-rpc.publicnode.com", "https://eth.drpc.org"], llama: "ethereum", tx: "https://etherscan.io/tx/", nft: "https://etherscan.io/token/", acct: "https://etherscan.io/address/", native: "ETH", gas: 0.0012 },
    BSC: { name: "BNB Chain", id: 56, rpc: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"], llama: "bsc", tx: "https://bscscan.com/tx/", nft: "https://bscscan.com/token/", acct: "https://bscscan.com/address/", native: "BNB", gas: 0.002 },
    BASE: { name: "Base", id: 8453, rpc: ["https://base-rpc.publicnode.com", "https://mainnet.base.org"], llama: "base", tx: "https://basescan.org/tx/", nft: "https://basescan.org/token/", acct: "https://basescan.org/address/", native: "ETH", gas: 0.0004 },
    ARB: { name: "Arbitrum", id: 42161, rpc: ["https://arbitrum-one-rpc.publicnode.com", "https://arb1.arbitrum.io/rpc"], llama: "arbitrum", tx: "https://arbiscan.io/tx/", nft: "https://arbiscan.io/token/", acct: "https://arbiscan.io/address/", native: "ETH", gas: 0.0004 },
    POL: { name: "Polygon", id: 137, rpc: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"], llama: "polygon", tx: "https://polygonscan.com/tx/", nft: "https://polygonscan.com/token/", acct: "https://polygonscan.com/address/", native: "POL", gas: 0.1 },
    PLASMA: { name: "Plasma", id: 9745, rpc: ["https://rpc.plasma.to"], llama: "plasma", tx: "https://plasmascan.to/tx/", nft: "https://plasmascan.to/token/", acct: "https://plasmascan.to/address/", native: "XPL", gas: 0.1 },
    AVAX: { name: "Avalanche", id: 43114, rpc: ["https://avalanche-c-chain-rpc.publicnode.com", "https://api.avax.network/ext/bc/C/rpc"], llama: "avax", tx: "https://snowtrace.io/tx/", nft: "https://snowtrace.io/token/", acct: "https://snowtrace.io/address/", native: "AVAX", gas: 0.05 },
    GNO: { name: "Gnosis", id: 100, rpc: ["https://gnosis-rpc.publicnode.com", "https://rpc.gnosischain.com"], llama: "xdai", tx: "https://gnosisscan.io/tx/", nft: "https://gnosisscan.io/token/", acct: "https://gnosisscan.io/address/", native: "XDAI", gas: 0.05 },
    LINEA: { name: "Linea", id: 59144, rpc: ["https://linea-rpc.publicnode.com", "https://rpc.linea.build"], llama: "linea", tx: "https://lineascan.build/tx/", nft: "https://lineascan.build/token/", acct: "https://lineascan.build/address/", native: "ETH", gas: 0.0005 },
    SCROLL: { name: "Scroll", id: 534352, rpc: ["https://scroll-rpc.publicnode.com", "https://rpc.scroll.io"], llama: "scroll", tx: "https://scrollscan.com/tx/", nft: "https://scrollscan.com/token/", acct: "https://scrollscan.com/address/", native: "ETH", gas: 0.0005 },
    SONIC: { name: "Sonic", id: 146, rpc: ["https://sonic-rpc.publicnode.com", "https://rpc.soniclabs.com"], llama: "sonic", tx: "https://sonicscan.org/tx/", nft: "https://sonicscan.org/token/", acct: "https://sonicscan.org/address/", native: "S", gas: 0.5 },
    ZKSYNC: { name: "zkSync Era", id: 324, rpc: ["https://mainnet.era.zksync.io"], llama: "era", tx: "https://explorer.zksync.io/tx/", nft: "https://explorer.zksync.io/address/", acct: "https://explorer.zksync.io/address/", native: "ETH", gas: 0.0005 },
    INK: { name: "Ink", id: 57073, rpc: ["https://ink-rpc.publicnode.com", "https://rpc-gel.inkonchain.com"], llama: "ink", tx: "https://explorer.inkonchain.com/tx/", nft: "https://explorer.inkonchain.com/token/", acct: "https://explorer.inkonchain.com/address/", native: "ETH", gas: 0.0003 },
    MANTLE: { name: "Mantle", id: 5000, rpc: ["https://mantle-rpc.publicnode.com", "https://rpc.mantle.xyz"], llama: "mantle", tx: "https://mantlescan.xyz/tx/", nft: "https://mantlescan.xyz/token/", acct: "https://mantlescan.xyz/address/", native: "MNT", gas: 0.5 },
    SONEIUM: { name: "Soneium", id: 1868, rpc: ["https://soneium-rpc.publicnode.com", "https://rpc.soneium.org"], llama: "soneium", tx: "https://soneium.blockscout.com/tx/", nft: "https://soneium.blockscout.com/token/", acct: "https://soneium.blockscout.com/address/", native: "ETH", gas: 0.0003 },
    MONAD: { name: "Monad", id: 143, rpc: ["https://rpc.monad.xyz"], llama: "monad", tx: "https://monadscan.com/tx/", nft: "https://monadscan.com/token/", acct: "https://monadscan.com/address/", native: "MON", gas: 0.5 },
    CELO: { name: "Celo", id: 42220, rpc: ["https://celo-rpc.publicnode.com", "https://forno.celo.org"], llama: "celo", tx: "https://celoscan.io/tx/", nft: "https://celoscan.io/token/", acct: "https://celoscan.io/address/", native: "CELO", gas: 0.05, noWrap: "0x471ece3750da237f93b8e339c536989b8978a438" },
    METIS: { name: "Metis", id: 1088, rpc: ["https://metis-rpc.publicnode.com", "https://andromeda.metis.io/?owner=1088"], llama: "metis", tx: "https://andromeda-explorer.metis.io/tx/", nft: "https://andromeda-explorer.metis.io/token/", acct: "https://andromeda-explorer.metis.io/address/", native: "METIS", gas: 0.01 },
    XLAYER: { name: "X Layer", id: 196, rpc: ["https://rpc.xlayer.tech"], llama: "xlayer", tx: "https://www.oklink.com/xlayer/tx/", nft: "https://www.oklink.com/xlayer/token/", acct: "https://www.oklink.com/xlayer/address/", native: "OKB", gas: 0.005 },
    UNICHAIN: { name: "Unichain", id: 130, rpc: ["https://unichain-rpc.publicnode.com", "https://mainnet.unichain.org"], llama: "unichain", tx: "https://uniscan.xyz/tx/", nft: "https://uniscan.xyz/token/", acct: "https://uniscan.xyz/address/", native: "ETH", gas: 0.0003 },
    OP: { name: "Optimism", id: 10, rpc: ["https://optimism-rpc.publicnode.com", "https://mainnet.optimism.io"], llama: "optimism", tx: "https://optimistic.etherscan.io/tx/", nft: "https://optimistic.etherscan.io/token/", acct: "https://optimistic.etherscan.io/address/", native: "ETH", gas: 0.0004 },
  };
  // Gestores de posiciones verificados en la blockchain (nombre del NFT, fábrica y WETH9). slip: Aerodrome/Velodrome (Slipstream).
  var DEX = [
    { k: "uni", name: "Uniswap v3", chain: "ETH", npm: "0xc36442b4a4522e871399cd717abdd847ab11fe88" },
    { k: "pcs", name: "PancakeSwap v3", chain: "ETH", npm: "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364" },
    { k: "sushi", name: "Sushi v3", chain: "ETH", npm: "0x2214a42d8e2a1d20635c2cb0664422c528b6a432" },
    { k: "uni", name: "Uniswap v3", chain: "BSC", npm: "0x7b8a01b39d58278b5de7e48c8449c9f4f5170613" },
    { k: "pcs", name: "PancakeSwap v3", chain: "BSC", npm: "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364" },
    { k: "sushi", name: "Sushi v3", chain: "BSC", npm: "0xf70c086618dcf2b1a461311275e00d6b722ef914" },
    { k: "uni", name: "Uniswap v3", chain: "BASE", npm: "0x03a520b32c04bf3beef7beb72e919cf822ed34f1" },
    { k: "pcs", name: "PancakeSwap v3", chain: "BASE", npm: "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364" },
    { k: "sushi", name: "Sushi v3", chain: "BASE", npm: "0x80c7dd17b01855a6d2347444a0fcc36136a314de" },
    { k: "aero", name: "Aerodrome", chain: "BASE", npm: "0x827922686190790b37229fd06084350e74485b72", slip: true },
    { k: "aero2", name: "Aerodrome", chain: "BASE", npm: "0xa990c6a764b73bf43cee5bb40339c3322fb9d55f", slip: true },
    { k: "aero3", name: "Aero", chain: "BASE", npm: "0x4857db576ee0e45f10525ec59527bfd10beec60b", slip: true, aero: true },
    { k: "uni", name: "Uniswap v3", chain: "ARB", npm: "0xc36442b4a4522e871399cd717abdd847ab11fe88" },
    { k: "pcs", name: "PancakeSwap v3", chain: "ARB", npm: "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364" },
    { k: "sushi", name: "Sushi v3", chain: "ARB", npm: "0xf0cbce1942a68beb3d1b73f0dd86c8dcc363ef49" },
    { k: "uni", name: "Uniswap v3", chain: "OP", npm: "0xc36442b4a4522e871399cd717abdd847ab11fe88" },
    { k: "uni", name: "Uniswap v3", chain: "POL", npm: "0xc36442b4a4522e871399cd717abdd847ab11fe88" },
    { k: "uni", name: "Uniswap v3", chain: "CELO", npm: "0x3d79edaabc0eab6f08ed885c05fc0b014290d95a" },
    { k: "uni", name: "Uniswap v3", chain: "UNICHAIN", npm: "0x943e6e07a7e8e791dafc44083e54041d743c46e9" },
    { k: "uni", name: "Uniswap v3", chain: "MONAD", npm: "0x7197e214c0b767cfb76fb734ab638e2c192f4e53" },
    { k: "pcs", name: "PancakeSwap v3", chain: "LINEA", npm: "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364" },
    { k: "sushi", name: "Sushi v3", chain: "OP", npm: "0x1af415a1eba07a4986a52b6f2e7de7003d82231e" },
    { k: "velo", name: "Velodrome", chain: "OP", npm: "0x416b433906b1b72fa758e166e239c43d68dc6f29", slip: true },
    { k: "aero3", name: "Aero", chain: "OP", npm: "0x4857db576ee0e45f10525ec59527bfd10beec60b", slip: true, aero: true },
    { k: "aero3", name: "Aero", chain: "ETH", npm: "0x4857db576ee0e45f10525ec59527bfd10beec60b", slip: true, aero: true },
    { k: "aero3", name: "Aero", chain: "ARB", npm: "0x4857db576ee0e45f10525ec59527bfd10beec60b", slip: true, aero: true },
  ];
  var STABLE = /^(USDC|USDT|DAI|BUSD|FDUSD|USD1|USDE|PYUSD|TUSD|USDS|LUSD|FRAX|USDC\.E|BSC-USD)$/i;
  var MAX128 = (1n << 128n) - 1n;
  var Q96 = 2 ** 96;

  /* ---------- JSON-RPC ---------- */
  var rid = 1;
  async function rpcBatch(chain, calls) {
    var urls = CH[chain].rpc, last;
    for (var u = 0; u < urls.length; u++) {
      for (var t = 0; t < 3; t++) {
        try {
          var body = calls.map(function (c) { return { jsonrpc: "2.0", id: rid++, method: c[0], params: c[1] }; });
          var r = await fetch(urls[u], { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          if (r.status === 429 || r.status >= 500) { last = new Error("HTTP " + r.status); await sleep(600 * (t + 1)); continue; }
          var j = await r.json();
          if (!Array.isArray(j)) throw new Error((j && j.error && j.error.message) || "Respuesta no válida del nodo");
          var byId = {};
          j.forEach(function (x) { byId[x.id] = x; });
          return body.map(function (b) { var x = byId[b.id]; return x && !x.error ? x.result : null; });
        } catch (e) { last = e; await sleep(400 * (t + 1)); }
      }
    }
    throw last || new Error("No se pudo leer " + CH[chain].name);
  }
  async function calls(chain, list) { // list: [[to,data,from?]] -> results (hex) en trozos de 40
    var out = [];
    for (var i = 0; i < list.length; i += 40) {
      var part = list.slice(i, i + 40).map(function (c) { var o = { to: c[0], data: c[1] }; if (c[2]) o.from = c[2]; return ["eth_call", [o, "latest"]]; });
      out = out.concat(await rpcBatch(chain, part));
    }
    return out;
  }
  function sleep(ms) { return new Promise(function (z) { setTimeout(z, ms); }); }

  /* ---------- ABI ---------- */
  function w(x) { // palabra de 32 bytes: bigint, número o dirección
    if (typeof x === "string") return x.replace(/^0x/i, "").toLowerCase().padStart(64, "0");
    var b = BigInt(x);
    if (b < 0n) b = (1n << 256n) + b;
    return b.toString(16).padStart(64, "0");
  }
  function words(hex) { hex = (hex || "0x").replace(/^0x/, ""); var o = []; for (var i = 0; i + 64 <= hex.length; i += 64) o.push(hex.slice(i, i + 64)); return o; }
  function U(word) { return BigInt("0x" + (word || "0")); }
  function I(word, bits) { var v = U(word) & ((1n << BigInt(bits)) - 1n); return v >= 1n << BigInt(bits - 1) ? v - (1n << BigInt(bits)) : v; }
  function A(word) { return "0x" + (word || "").slice(24); }
  function str(hex) { // string ABI o bytes32
    var ws = words(hex);
    if (!ws.length) return "";
    try {
      if (ws.length >= 3 && U(ws[0]) === 32n) {
        var n = Number(U(ws[1])), h = ws.slice(2).join("").slice(0, n * 2);
        return new TextDecoder().decode(Uint8Array.from(h.match(/../g) || [], function (b) { return parseInt(b, 16); }));
      }
      return new TextDecoder().decode(Uint8Array.from(ws[0].match(/../g), function (b) { return parseInt(b, 16); })).replace(/\0+$/, "");
    } catch (e) { return ""; }
  }
  function multicall(datas) { // multicall(bytes[])
    var n = datas.length, head = w(32) + w(n), offs = "", tail = "", pos = n * 32;
    datas.forEach(function (d) {
      var h = d.replace(/^0x/, ""), len = h.length / 2, padded = h.padEnd(Math.ceil(len / 32) * 64, "0");
      offs += w(pos);
      tail += w(len) + padded;
      pos += 32 + padded.length / 2;
    });
    return "0xac9650d8" + head + offs + tail;
  }
  var SEL = {
    balanceOf: "0x70a08231", tokenOfOwnerByIndex: "0x2f745c59", positions: "0x99fbab88", factory: "0xc45a0155", getPool: "0x1698ee82",
    slot0: "0x3850c7bd", decimals: "0x313ce567", symbol: "0x95d89b41", collect: "0xfc6f7865", decrease: "0x0c49ccbe", increase: "0x219f5d17",
    burn: "0x42966c68", getPoolTs: "0x28af8d0b", fee: "0xddca3f43", tickSpacing: "0xd0c93a7c", token0: "0x0dfe1681", token1: "0xd21220a7",
    mint: "0x88316456", mintSlip: "0xb5007d1f", unwrap: "0x49404b7c", sweep: "0xdf2ab5bb", weth: "0x4aa4a4fc", refund: "0x12210e8a", allowance: "0xdd62ed3e", approve: "0x095ea7b3",
  };

  /* ---------- matemáticas de liquidez ---------- */
  function sqrtAt(tick) { return Math.pow(1.0001, tick / 2); }
  function amounts(L, sp, tl, tu) { // cantidades brutas (float) de token0 y token1
    var sa = sqrtAt(tl), sb = sqrtAt(tu), l = Number(L);
    if (sp <= sa) return [l * (sb - sa) / (sa * sb), 0];
    if (sp >= sb) return [0, l * (sb - sa)];
    return [l * (sb - sp) / (sp * sb), l * (sp - sa)];
  }
  function rank(sym, addr, wnat) { return STABLE.test(sym) ? 2 : addr === wnat ? 1 : 0; }

  /* ---------- caché de datos que no cambian ---------- */
  var TOK = {}, POOL = {}, FACT = {}, WN = {};
  async function prices(keys) { // keys: ["ethereum:0x.."] -> { key: usd }
    var out = {};
    for (var i = 0; i < keys.length; i += 60) {
      try {
        var r = await fetch("https://coins.llama.fi/prices/current/" + keys.slice(i, i + 60).join(","));
        if (r.ok) { var c = (await r.json()).coins || {}; Object.keys(c).forEach(function (k) { out[k.toLowerCase()] = +c[k].price || 0; }); }
      } catch (e) {}
    }
    return out;
  }

  /* ---------- Curve y Balancer: tokens LP (sin rango ni NFT), solo lectura ---------- */
  var CRV = { ETH: "ethereum", ARB: "arbitrum", BASE: "base" }, CRVP = {};
  var BALCH = { MAINNET: "ETH", ARBITRUM: "ARB", BASE: "BASE", OPTIMISM: "OP" };
  async function curvePools(chain) {
    if (CRVP[chain] && Date.now() - CRVP[chain].at < 600000) return CRVP[chain].L;
    var r = await fetch("https://api.curve.finance/v1/getPools/all/" + CRV[chain]), j = await r.json();
    var ALL = ((j.data && j.data.poolData) || []).filter(function (p) { return p.lpTokenAddress && +p.totalSupply > 0; });
    var L = ALL.filter(function (p) { return +p.usdTotal >= 500000; });
    CRVP[chain] = { L: L, ALL: ALL, at: Date.now() };
    return L;
  }
  /* ---------- Curve: depositar y retirar desde Kosmara (sin rango: se recibe el token LP de la pool) ---------- */
  var EEE = "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";
  async function curveInfo(chain, pool) {
    pool = String(pool).toLowerCase();
    await curvePools(chain);
    var m = (CRVP[chain].ALL || []).filter(function (p) { return String(p.address).toLowerCase() === pool; })[0];
    if (!m) return null;
    var coins = (m.coins || []).map(function (c) { return { a: String(c.address).toLowerCase(), dec: +c.decimals || 18, sym: c.symbol, px: +c.usdPrice || 0 }; }), n = coins.length;
    if (n < 2 || n > 4) return null;
    var one = coins.map(function (c, i) { return i === 0 ? BigInt(10) ** BigInt(Math.max(0, c.dec - 2)) : 0n; });
    var fx = one.map(function (v) { return w(v); }).join(""), dy = w(64) + w(1) + w(n) + fx;
    var sel2 = { 2: "0xed8e84f3", 3: "0x3883e119", 4: "0xcf701ff7" }[n], sel1 = { 2: "0x8d8ea727", 3: "0x5b6f1b5a" }[n];
    var q = [[pool, "0x3db06dd8" + dy], [pool, sel2 + fx + w(1)], [pool, sel1 ? sel1 + fx : "0x"], [pool, "0xcc2b27d7" + w(10n ** 15n) + w(0)], [pool, "0x4fb08c5e" + w(10n ** 15n) + w(0)]];
    var r = await calls(chain, q), ok = function (x) { return x && x !== "0x" && words(x).length; };
    var kind = ok(r[0]) ? "ng" : ok(r[1]) ? "fx" : sel1 && ok(r[2]) ? "fx0" : null;
    if (!kind) return null;
    return { crv: true, chain: chain, pool: pool, name: m.name, coins: coins, n: n, kind: kind, i128: !!ok(r[3]) || !ok(r[4]), lp: String(m.lpTokenAddress).toLowerCase(), gauge: m.gaugeAddress ? String(m.gaugeAddress).toLowerCase() : "",
      usdTotal: +m.usdTotal || 0, supply: BigInt(m.totalSupply), apy: m.gaugeCrvApy || null };
  }
  function crvArr(info, amts) { return amts.map(function (v) { return w(v); }).join(""); }
  async function curveQuoteIn(info, amts) {
    var n = info.n, d = info.kind === "ng" ? "0x3db06dd8" + w(64) + w(1) + w(n) + crvArr(info, amts) : info.kind === "fx" ? { 2: "0xed8e84f3", 3: "0x3883e119", 4: "0xcf701ff7" }[n] + crvArr(info, amts) + w(1) : { 2: "0x8d8ea727", 3: "0x5b6f1b5a" }[n] + crvArr(info, amts);
    var r = await calls(info.chain, [[info.pool, d]]);
    return r[0] && words(r[0]).length ? U(words(r[0])[0]) : 0n;
  }
  function txCurveAdd(info, amts, minLp) {
    var n = info.n, data = info.kind === "ng" ? "0xb72df5de" + w(64) + w(minLp) + w(n) + crvArr(info, amts) : { 2: "0x0b4c7e4d", 3: "0x4515cef3", 4: "0x029b2f34" }[n] + crvArr(info, amts) + w(minLp), val = 0n;
    info.coins.forEach(function (c, i) { if (c.a === EEE) val += amts[i]; });
    return { to: info.pool, data: data, value: "0x" + val.toString(16), need: info.coins.map(function (c, i) { return { t: c.a, amt: amts[i] }; }).filter(function (x) { return x.t !== EEE && x.amt > 0n; }) };
  }
  async function curveQuoteOut(info, burn, i) {
    var r = await calls(info.chain, [[info.pool, (info.i128 ? "0xcc2b27d7" : "0x4fb08c5e") + w(burn) + w(i)]]);
    return r[0] && words(r[0]).length ? U(words(r[0])[0]) : 0n;
  }
  function txCurveRemove(info, burn, i, min) { return { to: info.pool, data: (info.i128 ? "0x1a4d01d2" : "0xf1dc3cc9") + w(burn) + w(i) + w(min), value: "0x0" }; }
  function txGaugeOut(info, amt) { return { to: info.gauge, data: "0x2e1a7d4d" + w(amt), value: "0x0" }; }
  async function curveUser(info, owner) {
    var q = [[info.lp, SEL.balanceOf + w(owner)]];
    if (info.gauge) q.push([info.gauge, SEL.balanceOf + w(owner)]);
    var r = await calls(info.chain, q), lp = U(words(r[0])[0]), st = info.gauge && r[1] ? U(words(r[1])[0]) : 0n;
    return { lp: lp, staked: st, usd: Number(lp + st) / Number(info.supply || 1n) * info.usdTotal };
  }
  async function curvePositions(chain, owner) {
    var L = await curvePools(chain), q = [];
    L.forEach(function (p) { q.push([p.lpTokenAddress, SEL.balanceOf + w(owner)]); q.push([p.gaugeAddress || p.lpTokenAddress, SEL.balanceOf + w(owner)]); });
    if (!q.length) return [];
    var r = await calls(chain, q), out = [];
    L.forEach(function (p, i) {
      var lp = U(words(r[2 * i])[0]), g = p.gaugeAddress ? U(words(r[2 * i + 1])[0]) : 0n;
      if (lp + g === 0n) return;
      var share = Number(lp + g) / Number(BigInt(p.totalSupply)), usd = share * +p.usdTotal;
      if (usd < 0.01) return;
      out.push({ evm: true, lp: true, crvPool: String(p.address).toLowerCase(), chain: chain, chainName: CH[chain].name, dex: "Curve", owner: owner, mint: "lp_crv_" + chain + "_" + String(p.address).toLowerCase(),
        pair: (p.coins || []).map(function (c) { return c.symbol; }).join("/") || p.name, usd: usd, stakedUsd: Number(g) / Number(BigInt(p.totalSupply)) * +p.usdTotal,
        url: "https://www.curve.finance/dex/" + CRV[chain] + "/pools?search=" + p.address, pend: 0 });
    });
    return out;
  }
  async function balancerPositions(owner) {
    var q = '{poolGetPools(where:{userAddress:"' + owner + '",chainIn:[MAINNET,ARBITRUM,BASE,OPTIMISM]}){id address name chain protocolVersion poolTokens{symbol} userBalance{totalBalanceUsd stakedBalances{balanceUsd}}}}';
    var r = await fetch("https://api-v3.balancer.fi/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) }), j = await r.json();
    return ((j.data && j.data.poolGetPools) || []).filter(function (p) { return BALCH[p.chain] && p.userBalance && +p.userBalance.totalBalanceUsd >= 0.01; }).map(function (p) {
      var chain = BALCH[p.chain];
      return { evm: true, lp: true, balPool: String(p.id).toLowerCase(), chain: chain, chainName: CH[chain].name, dex: "Balancer", owner: owner, mint: "lp_bal_" + chain + "_" + String(p.address).toLowerCase(),
        pair: (p.poolTokens || []).map(function (t) { return t.symbol; }).join("/") || p.name, usd: +p.userBalance.totalBalanceUsd,
        stakedUsd: (p.userBalance.stakedBalances || []).reduce(function (a, x) { return a + (+x.balanceUsd || 0); }, 0),
        url: "https://balancer.fi/pools/" + String(p.chain).toLowerCase() + "/v" + (p.protocolVersion || 2) + "/" + p.id, pend: 0 };
    });
  }

  /** Posiciones de una dirección EVM: liquidez concentrada (Uniswap v3 y copias) y tokens LP de Curve y Balancer. */
  async function positions(owner, opts) {
    owner = String(owner || "").toLowerCase();
    if (!/^0x[0-9a-f]{40}$/.test(owner)) return [];
    opts = opts || {};
    var out = [], errs = [];
    await Promise.all(Object.keys(CH).map(async function (chain) {
      try { out = out.concat(await chainPositions(chain, owner, opts)); } catch (e) { errs.push(CH[chain].name); }
      try { out = out.concat(await v4Positions(chain, owner, opts)); } catch (e) {}
      try { out = out.concat(await fdxPositions(chain, owner)); } catch (e) {}
    }).concat(Object.keys(CRV).map(async function (chain) {
      try { out = out.concat(await curvePositions(chain, owner)); } catch (e) {}
    })).concat([(async function () { try { out = out.concat(await balancerPositions(owner)); } catch (e) {} })()]));
    out.sort(function (a, b) { return b.usd - a.usd; });
    if (errs.length) out.errors = errs;
    return out;
  }

  async function chainPositions(chain, owner, opts) {
    var dexes = DEX.filter(function (d) { return d.chain === chain; });
    if (!dexes.length) return [];
    // 1) cuántas posiciones tiene en cada gestor, fábrica y token nativo envuelto
    var head = [];
    dexes.forEach(function (d) {
      head.push([d.npm, SEL.balanceOf + w(owner)]);
      if (!FACT[chain + d.npm]) head.push([d.npm, SEL.factory]);
      if (!WN[chain + d.npm]) head.push([d.npm, SEL.weth]);
    });
    var hr = await calls(chain, head), k = 0, ids = [];
    dexes.forEach(function (d) {
      d.n = Number(U(words(hr[k++])[0]));
      if (!FACT[chain + d.npm]) FACT[chain + d.npm] = A(words(hr[k++])[0]);
      if (!WN[chain + d.npm]) { var wv = A(words(hr[k++])[0]); WN[chain + d.npm] = CH[chain].noWrap ? ZERO : wv; }
    });
    // 2) ids de los NFT
    var q = [];
    dexes.forEach(function (d) { for (var i = 0; i < Math.min(d.n, 100); i++) q.push([d, [d.npm, SEL.tokenOfOwnerByIndex + w(owner) + w(i)]]); });
    var ir = q.length ? await calls(chain, q.map(function (x) { return x[1]; })) : [];
    q.forEach(function (x, i) { if (ir[i]) ids.push({ d: x[0], id: U(words(ir[i])[0]) }); });
    try { (await slipStaked(chain, owner, dexes)).forEach(function (x) { if (!ids.some(function (y) { return y.d === x.d && y.id === x.id; })) ids.push(x); }); } catch (e) {}
    // 3) datos de cada posición y rendimiento pendiente (simulando collect desde el dueño)
    if (!ids.length) return [];
    var pr = await calls(chain, ids.map(function (x) { return [x.d.npm, SEL.positions + w(x.id)]; }));
    var cr = await calls(chain, ids.map(function (x) { return [x.d.npm, SEL.collect + w(x.id) + w(owner) + w(MAX128) + w(MAX128), owner]; }));
    var list = [];
    ids.forEach(function (x, i) {
      var p = words(pr[i]);
      if (p.length < 12) return;
      var liq = U(p[7]), c = words(cr[i]), f0 = c.length >= 2 ? U(c[0]) : U(p[10]), f1 = c.length >= 2 ? U(c[1]) : U(p[11]);
      if (liq === 0n && f0 === 0n && f1 === 0n && !opts.all) return; // cerrada y vacía
      var f4 = Number(I(p[4], 24));
      list.push({ stk: x.gauge || "", d: x.d, id: x.id, t0: A(p[2]), t1: A(p[3]), fee: x.d.slip ? null : f4, ts: x.d.slip ? f4 : null, tl: Number(I(p[5], 24)), tu: Number(I(p[6], 24)), liq: liq, f0: f0, f1: f1 });
    });
    if (!list.length) return [];
    // 4) tokens y pools (con caché)
    var need = [];
    list.forEach(function (x) {
      [x.t0, x.t1].forEach(function (t) { if (!TOK[chain + t] && need.indexOf(t) < 0) need.push(t); });
    });
    if (need.length) {
      var tr = await calls(chain, need.map(function (t) { return [t, SEL.decimals]; }).concat(need.map(function (t) { return [t, SEL.symbol]; })));
      need.forEach(function (t, i) { TOK[chain + t] = { dec: Number(U(words(tr[i])[0] || "12")), sym: str(tr[need.length + i]) || t.slice(0, 6) }; });
    }
    var pk = [];
    list.forEach(function (x) { x.pkey = chain + x.d.npm + x.t0 + x.t1 + (x.d.slip ? "s" + x.ts : x.fee); if (!POOL[x.pkey] && pk.indexOf(x) < 0) pk.push(x); });
    if (pk.length) {
      var gr = await calls(chain, pk.map(function (x) { return [FACT[chain + x.d.npm], (x.d.slip ? SEL.getPoolTs : SEL.getPool) + w(x.t0) + w(x.t1) + w(x.d.slip ? x.ts : x.fee)]; }));
      pk.forEach(function (x, i) { POOL[x.pkey] = A(words(gr[i])[0]); });
    }
    var pools = [];
    list.forEach(function (x) { if (pools.indexOf(POOL[x.pkey]) < 0) pools.push(POOL[x.pkey]); });
    var sr = await calls(chain, pools.map(function (a) { return [a, SEL.slot0]; }).concat(pools.map(function (a) { return [a, SEL.fee]; }))), SP = {}, PF = {};
    pools.forEach(function (a, i) { var s = words(sr[i]); SP[a] = s.length ? Number(U(s[0])) / Q96 : 0; PF[a] = Number(U(words(sr[pools.length + i])[0] || "0")); });
    list.forEach(function (x) { if (x.fee == null) x.fee = PF[POOL[x.pkey]] || 0; });
    // 5) precios en dólares
    var keys = [];
    list.forEach(function (x) { [x.t0, x.t1].forEach(function (t) { var kk = CH[chain].llama + ":" + t; if (keys.indexOf(kk) < 0) keys.push(kk); }); });
    var PX = await prices(keys);
    var out = list.map(function (x) { return build(chain, x, SP[POOL[x.pkey]], POOL[x.pkey], PX, owner); });
    try { await slipGauges(chain, owner, list, out); } catch (e) {}
    return out;
  }

  /* ---------- Aerodrome / Velodrome (Slipstream): staking en gauge ----------
     Una posición en staking es propiedad del gauge (no aparece con balanceOf): se buscan los NFT que salieron de tu wallet
     (Blockscout, y los que pusiste en staking desde Kosmara) y se confirma en el gauge con stakedContains. */
  var SG = { gauge: "0xa6f19c84", deposit: "0xb6b55f25", withdraw: "0x2e1a7d4d", getReward: "0x1c4b774b", earned: "0x3e491d47", rewardToken: "0xf7c618c1", rewardRate: "0x7b0a47ee",
    stakedContains: "0xc69deec5", stakedLiquidity: "0x3ab04b20", ownerOf: "0x6352211e", periodFinish: "0xebe2b12b" };
  SG.earnedA = "0xd942be03"; SG.claimA = "0x09902477";
  /* Aero (Aerodrome + Velodrome unidos, oct. 2026): token de recompensas por red */
  var AEROT = { BASE: "0x3f5bf3edac59d650d8fdf9657a71f2f904a3a4ee", ETH: "0x9e148c5716b5aadcfd3b71ceae9ee7a9e22c29e2", ARB: "0x436a085b2751cb87db270ffa66f8d698f87bec82", OP: "0xbdeaea5205d16f34cb40038052d91235d87b4c54" };
  var SGC = {}, GA = {};
  function stkLocal() { try { return JSON.parse(localStorage.getItem("kz_stk") || "[]"); } catch (e) { return []; } }
  function stkRemember(p) { try { var L = stkLocal(), k = p.chain + ":" + p.npm + ":" + p.tokenId; if (L.indexOf(k) < 0) { L.push(k); localStorage.setItem("kz_stk", JSON.stringify(L.slice(-60))); } } catch (e) {} SGC = {}; }
  async function slipStaked(chain, owner, dexes) {
    var sd = dexes.filter(function (d) { return d.slip; }); if (!sd.length) return [];
    var ck = chain + owner, cand = {}, Z = ZERO;
    if (!SGC[ck] || Date.now() - SGC[ck].t > 300000) {
      var got = [];
      if (V4[chain] && V4[chain].bs) await Promise.all(sd.map(async function (d) {
        try { var j = await (await fetch(V4[chain].bs + "/api/v2/addresses/" + owner + "/token-transfers?type=ERC-721&token=" + d.npm, { headers: { accept: "application/json" } })).json();
          (j.items || []).forEach(function (x) { var f = String((x.from || {}).hash).toLowerCase(), to = String((x.to || {}).hash).toLowerCase(), id = (x.total || {}).token_id;
            if (f === owner && to !== Z && id != null) got.push(d.npm + ":" + id); }); } catch (e) {}
      }));
      SGC[ck] = { t: Date.now(), L: got };
    }
    SGC[ck].L.concat(stkLocal().filter(function (k) { return k.indexOf(chain + ":") === 0; }).map(function (k) { return k.slice(chain.length + 1); })).forEach(function (k) {
      var a = k.split(":"), d = sd.filter(function (x) { return x.npm === a[0]; })[0]; if (d && !cand[k]) cand[k] = { d: d, id: BigInt(a[1]) }; });
    var C = Object.keys(cand).slice(0, 60).map(function (k) { return cand[k]; }); if (!C.length) return [];
    var ow = await calls(chain, C.map(function (x) { return [x.d.npm, SG.ownerOf + w(x.id)]; }));
    C.forEach(function (x, i) { x.gauge = ow[i] ? A(words(ow[i])[0]) : ""; });
    C = C.filter(function (x) { return x.gauge && x.gauge !== owner && x.gauge !== Z; }); if (!C.length) return [];
    var sc = await calls(chain, C.map(function (x) { return [x.gauge, SG.stakedContains + w(owner) + w(x.id)]; }));
    return C.filter(function (x, i) { return sc[i] && U(words(sc[i])[0]) === 1n; });
  }
  async function slipGauges(chain, owner, list, out) {
    var S0 = []; list.forEach(function (x, i) { if (x.d.slip) S0.push(i); }); if (!S0.length) return;
    var pools = []; S0.forEach(function (i) { var pl = out[i].pool; if (GA[chain + pl] == null && pools.indexOf(pl) < 0) pools.push(pl); });
    if (pools.length) { var gr = await calls(chain, pools.map(function (pl) { return [pl, SG.gauge]; })); pools.forEach(function (pl, i) { GA[chain + pl] = gr[i] ? A(words(gr[i])[0]) : ""; }); }
    var gs = []; S0.forEach(function (i) { var g = list[i].stk || GA[chain + out[i].pool]; if (g && g !== ZERO && gs.indexOf(g) < 0) gs.push(g); }); if (!gs.length) return;
    var q = []; gs.forEach(function (g) { q.push([g, SG.rewardToken], [g, SG.rewardRate], [g, SG.periodFinish]); });
    var pl2 = []; S0.forEach(function (i) { if (pl2.indexOf(out[i].pool) < 0) pl2.push(out[i].pool); }); pl2.forEach(function (pl) { q.push([pl, SG.stakedLiquidity]); });
    var st = S0.filter(function (i) { return list[i].stk; }); st.forEach(function (i) { var x = list[i]; q.push(x.d.aero ? [x.stk, SG.earnedA + w(owner) + w(64) + w(1) + w(x.id)] : [x.stk, SG.earned + w(owner) + w(x.id)]); });
    var r = await calls(chain, q), k = 0, GI = {}, PL = {};
    gs.forEach(function (g) { GI[g] = { tok: A(words(r[k++])[0]), rate: U(words(r[k++])[0]), end: Number(U(words(r[k++])[0])) }; if (GI[g].tok === "0x" || GI[g].tok === ZERO) { GI[g].tok = AEROT[chain] || ""; GI[g].aero = true; } });
    pl2.forEach(function (pl) { PL[pl] = U(words(r[k++])[0]); });
    var EA = {}; st.forEach(function (i) { EA[i] = U(words(r[k++])[0]); });
    var toks = []; gs.forEach(function (g) { var t = GI[g].tok; if (t && !TOK[chain + t] && toks.indexOf(t) < 0) toks.push(t); });
    if (toks.length) { var tr = await calls(chain, toks.map(function (t) { return [t, SEL.symbol]; })); toks.forEach(function (t, i) { TOK[chain + t] = { dec: 18, sym: str(tr[i]) || "AERO" }; }); }
    var PX = await prices(gs.map(function (g) { return CH[chain].llama + ":" + GI[g].tok; }));
    S0.forEach(function (i) {
      var x = list[i], p = out[i], g = x.stk || GA[chain + p.pool]; if (!g || g === ZERO || !GI[g]) return; var gi = GI[g], tk = TOK[chain + gi.tok] || { sym: "AERO", dec: 18 }, px = PX[(CH[chain].llama + ":" + gi.tok).toLowerCase()] || 0;
      if (!gi.tok) return;
      var inR = p.price >= p.lo && p.price <= p.hi, live = gi.aero ? true : gi.end * 1000 > Date.now() && gi.rate > 0n, sl = Number(PL[p.pool] || 0n), lq = Number(x.liq), share = x.stk ? (sl > 0 ? lq / sl : 0) : (lq / (sl + lq || 1));
      var yr = live && inR ? Number(gi.rate) / 1e18 * 31536000 * share * px : 0;
      p.gauge = g; p.aero = !!x.d.aero; p.rewTok = gi.tok; p.rewSym = tk.sym; p.rewPx = px; p.rewApr = p.usd > 0 ? yr / p.usd * 100 : 0; p.gaugeLive = live;
      if (x.stk) { p.staked = true; p.gauge = x.stk; p.rewAmt = Number(EA[i] || 0n) / 1e18; p.rewRaw = (EA[i] || 0n).toString(); p.rewUsd = p.rewAmt * px; p.pend = 0; p.pendA = 0; p.pendB = 0; }
    });
  }
  function txStake(p) { return [{ to: p.npm, data: "0x095ea7b3" + w(p.gauge) + w(BigInt(p.tokenId)), value: "0x0", lbl: "Permiso del NFT" }, { to: p.gauge, data: SG.deposit + w(BigInt(p.tokenId)), value: "0x0", lbl: "Poner en staking" }]; }
  function txUnstake(p) { return { to: p.gauge, data: SG.withdraw + w(BigInt(p.tokenId)), value: "0x0", lbl: "Sacar del staking" }; }
  function txClaim(p) { return { to: p.gauge, data: p.aero ? SG.claimA + w(p.owner) + w(p.owner) + w(96) + w(1) + w(BigInt(p.tokenId)) : SG.getReward + w(BigInt(p.tokenId)), value: "0x0", lbl: "Cobrar " + (p.rewSym || "AERO") }; }

  function build(chain, x, sp, pool, PX, owner) {
    var a = TOK[chain + x.t0], b = TOK[chain + x.t1], wn = WN[chain + x.d.npm];
    var raw = amounts(x.liq, sp, x.tl, x.tu);
    var am0 = raw[0] / Math.pow(10, a.dec), am1 = raw[1] / Math.pow(10, b.dec);
    var fe0 = Number(x.f0) / Math.pow(10, a.dec), fe1 = Number(x.f1) / Math.pow(10, b.dec);
    var k = Math.pow(10, a.dec - b.dec), p01 = sp * sp * k, lo01 = Math.pow(1.0001, x.tl) * k, hi01 = Math.pow(1.0001, x.tu) * k;
    var px0 = PX[(CH[chain].llama + ":" + x.t0).toLowerCase()] || 0, px1 = PX[(CH[chain].llama + ":" + x.t1).toLowerCase()] || 0;
    if (!px0 && px1 && p01 > 0) px0 = px1 * p01;
    if (!px1 && px0 && p01 > 0) px1 = px0 / p01;
    var inv = rank(a.sym, x.t0, wn) > rank(b.sym, x.t1, wn); // la moneda de referencia (estable o nativa) va a la derecha
    var A_ = inv ? { t: x.t1, s: b.sym, d: b.dec, am: am1, fe: fe1, px: px1 } : { t: x.t0, s: a.sym, d: a.dec, am: am0, fe: fe0, px: px0 };
    var B_ = inv ? { t: x.t0, s: a.sym, d: a.dec, am: am0, fe: fe0, px: px0 } : { t: x.t1, s: b.sym, d: b.dec, am: am1, fe: fe1, px: px1 };
    var price = inv ? (p01 > 0 ? 1 / p01 : 0) : p01, lo = inv ? 1 / hi01 : lo01, hi = inv ? 1 / lo01 : hi01;
    var nat = function (t, s) { return t === wn ? CH[chain].native : s; };
    return {
      evm: true, chain: chain, chainName: CH[chain].name, dex: x.d.name, dexKey: x.d.k, npm: x.d.npm, tokenId: x.id.toString(), owner: owner,
      mint: "e" + CH[chain].id + "_" + x.d.k + "_" + x.id.toString(), pool: pool, wnative: wn,
      pair: nat(A_.t, A_.s) + "/" + nat(B_.t, B_.s), fee: x.fee / 10000, inv: inv,
      t0: x.t0, t1: x.t1, dec0: a.dec, dec1: b.dec, tl: x.tl, tu: x.tu, liq: x.liq.toString(),
      raw0: raw[0], raw1: raw[1], owed0: x.f0.toString(), owed1: x.f1.toString(),
      mA: A_.t, mB: B_.t, symA: nat(A_.t, A_.s), symB: nat(B_.t, B_.s), decA: A_.d, decB: B_.d, amtA: A_.am, amtB: B_.am,
      pxA: A_.px, pxB: B_.px, price: price, lo: lo, hi: hi,
      usd: A_.am * A_.px + B_.am * B_.px, pendA: A_.fe, pendB: B_.fe, pend: A_.fe * A_.px + B_.fe * B_.px,
      pnl: null, harv: null, est: null, est24: null, entry: null, dur: null,
    };
  }


  /* ---------- Uniswap v4 (PositionManager + StateView + Permit2) ---------- */
var KM=(1n<<64n)-1n,KRC=[0x1n,0x8082n,0x800000000000808an,0x8000000080008000n,0x808bn,0x80000001n,0x8000000080008081n,0x8000000000008009n,0x8an,0x88n,0x80008009n,0x8000000an,0x8000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,0x8000000000008002n,0x8000000000000080n,0x800an,0x800000008000000an,0x8000000080008081n,0x8000000000008080n,0x80000001n,0x8000000080008008n],
KROT=[[0,36,3,41,18],[1,44,10,45,2],[62,6,43,15,61],[28,55,25,21,56],[27,20,39,8,14]];
function krol(v,n){return n?((v<<BigInt(n))|(v>>BigInt(64-n)))&KM:v}
function kf(s){var C=[],D=[],B=new Array(25),x,y,r;for(r=0;r<24;r++){for(x=0;x<5;x++)C[x]=s[x]^s[x+5]^s[x+10]^s[x+15]^s[x+20];for(x=0;x<5;x++)D[x]=C[(x+4)%5]^krol(C[(x+1)%5],1);for(x=0;x<25;x++)s[x]^=D[x%5];
 for(x=0;x<5;x++)for(y=0;y<5;y++)B[y+5*((2*x+3*y)%5)]=krol(s[x+5*y],KROT[x][y]);for(x=0;x<5;x++)for(y=0;y<5;y++)s[x+5*y]=B[x+5*y]^((~B[(x+1)%5+5*y]&KM)&B[(x+2)%5+5*y]);s[0]^=KRC[r]}}
function keccakHex(hex){hex=String(hex).replace(/^0x/,"");var b=[],i;for(i=0;i<hex.length;i+=2)b.push(parseInt(hex.substr(i,2),16));b.push(1);while(b.length%136)b.push(0);b[b.length-1]|=0x80;
 var s=new Array(25).fill(0n);for(var o=0;o<b.length;o+=136){for(i=0;i<17;i++){var v=0n;for(var k=7;k>=0;k--)v=(v<<8n)|BigInt(b[o+i*8+k]);s[i]^=v}kf(s)}
 var out="";for(i=0;i<4;i++){var l=s[i];for(var k=0;k<8;k++){out+=Number(l&0xffn).toString(16).padStart(2,"0");l>>=8n}}return "0x"+out}

  var V4 = {
    ETH: { pm: "0xbd216513d74c8cf14cf4747e6aaa6420ff64ee9e", sv: "0x7ffe42c4a5deea5b0fec41c94c136cf115597227", bs: "https://eth.blockscout.com" },
    BASE: { pm: "0x7c5f5a4bbd8fd63184577525326123b519429bdc", sv: "0xa3c0c9b65bad0b08107aa264b0f3db444b867a71", bs: "https://base.blockscout.com" },
    ARB: { pm: "0xd88f38f930b7952f2db2432cb002e7abbf3dd869", sv: "0x76fd297e2d437cd7f76d50f01afe6160f86e9990", bs: "https://arbitrum.blockscout.com" },
    OP: { pm: "0x3c3ea4b57a46241e54610e5f022e5c45859a1017", sv: "0xc18a3169788f4f75a170290584eca6395c75ecdb", bs: "https://optimism.blockscout.com" },
    BSC: { pm: "0x7a4a5c919ae2541aed11041a1aeee68f1287f95b", sv: "0xd13dd3d6e93f276fafc9db9e6bb47c1180aee0c4", bs: "" },
    UNICHAIN: { pm: "0x4529a01c7a0410167c5740c487a8de60232617bf", sv: "0x86e8631a016f9068c3f085faf484ee3f5fdee8f2", bs: "https://unichain.blockscout.com" },
    MONAD: { pm: "0x5b7ec4a94ff9bedb700fb82ab09d5846972f4016", sv: "0x77395f3b2e73ae90843717371294fa97cc419d64", bs: "" },
    AVAX: { pm: "0xb74b1f14d2754acfcbbe1a221023a5cf50ab8acd", sv: "0xc3c9e198c735a4b97e3e683f391ccbdd60b69286", bs: "" },
    POL: { pm: "0x1ec2ebf4f37e7363fdfe3551602425af0b3ceef9", sv: "0x5ea1bd7974c8a611cbab0bdcafcb1d9cc9b3ba5a", bs: "" },
    CELO: { pm: "0xf7965f3981e4d5bc383bfbcb61501763e9068ca9", sv: "0xbc21f8720babf4b20d195ee5c6e99c52b76f2bfb", bs: "" },
  };
  var P2 = "0x000000000022d473030f116ddee9f6b43ac78ba3", ZERO = "0x0000000000000000000000000000000000000000", MAX160 = (1n << 160n) - 1n;
  var NATPX = { UNICHAIN: "coingecko:ethereum", ETH: "coingecko:ethereum", BASE: "coingecko:ethereum", ARB: "coingecko:ethereum", OP: "coingecko:ethereum", BSC: "coingecko:binancecoin", POL: "coingecko:polygon-ecosystem-token", PLASMA: "coingecko:plasma", AVAX: "coingecko:avalanche-2", GNO: "coingecko:xdai", LINEA: "coingecko:ethereum", SCROLL: "coingecko:ethereum", SONIC: "coingecko:sonic-3", ZKSYNC: "coingecko:ethereum", INK: "coingecko:ethereum", MANTLE: "coingecko:mantle", SONEIUM: "coingecko:ethereum", MONAD: "coingecko:monad", CELO: "coingecko:celo", METIS: "coingecko:metis-token", XLAYER: "coingecko:okb" };
  function hexb(d) { var h = String(d || "").replace(/^0x/, ""); return w(h.length / 2) + h.padEnd(Math.ceil(h.length / 64) * 64, "0"); } // bytes dinámicos (longitud + datos)
  function encBytesArr(arr) { // bytes[]: longitud, offsets, elementos
    var n = arr.length, head = w(n), offs = "", tail = "", pos = n * 32;
    arr.forEach(function (d) { var e = hexb(d); offs += w(pos); tail += e; pos += e.length / 2; });
    return head + offs + tail;
  }
  function unlock(actions, params) { // abi.encode(bytes actions, bytes[] params)
    var a = hexb(actions.map(function (x) { return x.toString(16).padStart(2, "0"); }).join("")), off2 = 64 + a.length / 2;
    return w(64) + w(off2) + a + encBytesArr(params);
  }
  function modLiq(actions, params) { var u = unlock(actions, params); return "0xdd46508f" + w(64) + w(deadline()) + w(u.length / 2) + u; }
  function keyEnc(k) { return w(k.c0) + w(k.c1) + w(k.fee) + w(BigInt(k.ts)) + w(k.hooks); }
  function poolIdOf(k) { return keccakHex(keyEnc(k)); }
  async function v4Tok(chain, list) {
    list.forEach(function (t) { if (t === ZERO) TOK[chain + t] = { dec: 18, sym: CH[chain].native }; });
    var need = list.filter(function (t, i) { return list.indexOf(t) === i && !TOK[chain + t]; });
    if (need.length) {
      var tr = await calls(chain, need.map(function (t) { return [t, SEL.decimals]; }).concat(need.map(function (t) { return [t, SEL.symbol]; })));
      need.forEach(function (t, i) { TOK[chain + t] = { dec: Number(U(words(tr[i])[0] || "12")), sym: str(tr[need.length + i]) || t.slice(0, 6) }; });
    }
  }
  async function v4Px(chain, ts) {
    var keys = ts.map(function (t) { return t === ZERO ? NATPX[chain] : CH[chain].llama + ":" + t; }), PX = await prices(keys), o = {};
    ts.forEach(function (t, i) { o[t] = PX[keys[i].toLowerCase()] || 0; });
    return o;
  }
  /** Pool de Uniswap v4 por su id (bytes32). La clave (tokens, comisión, espaciado y hook) se lee del PositionManager. */
  async function poolInfoV4(chain, id) {
    var V = V4[chain];
    if (!V) return null;
    id = String(id).toLowerCase();
    var r = await calls(chain, [[V.pm, "0x86b6be7d" + id.slice(2, 52).padEnd(64, "0")], [V.sv, "0xc815641c" + id.slice(2)]]);
    var k = words(r[0]), s0 = words(r[1]);
    if (k.length < 5 || !s0.length) return null;
    var key = { c0: A(k[0]), c1: A(k[1]), fee: Number(U(k[2])), ts: Number(I(k[3], 24)), hooks: A(k[4]) };
    if (key.c0 === ZERO && key.c1 === ZERO) return null;
    if (poolIdOf(key) !== id) return null;
    await v4Tok(chain, [key.c0, key.c1]);
    var a = TOK[chain + key.c0], b = TOK[chain + key.c1], sp = Number(U(s0[0])) / Q96, kk = Math.pow(10, a.dec - b.dec), p01 = sp * sp * kk;
    var inv = rank(a.sym, key.c0, ZERO) > rank(b.sym, key.c1, ZERO), PX = await v4Px(chain, [key.c0, key.c1]), px0 = PX[key.c0], px1 = PX[key.c1];
    if (!px0 && px1) px0 = px1 * p01;
    if (!px1 && px0 && p01 > 0) px1 = px0 / p01;
    var lpFee = Number(U(s0[3]));
    return {
      v4: true, chain: chain, pool: id, key: key, sv: V.sv, dex: "Uniswap v4", dexKey: "uni4", npm: V.pm, slip: false, wnative: ZERO, hooks: key.hooks !== ZERO,
      t0: key.c0, t1: key.c1, dec0: a.dec, dec1: b.dec, fee: lpFee / 10000, ts: key.ts, sp: sp, tick: Number(I(s0[1], 24)), inv: inv,
      mA: inv ? key.c1 : key.c0, mB: inv ? key.c0 : key.c1, symA: inv ? b.sym : a.sym, symB: inv ? a.sym : b.sym,
      decA: inv ? b.dec : a.dec, decB: inv ? a.dec : b.dec, pxA: inv ? px1 : px0, pxB: inv ? px0 : px1, price: inv ? (p01 > 0 ? 1 / p01 : 0) : p01,
    };
  }
  function liqFor(sp, tl, tu, d0, d1) { // liquidez máxima que cabe con d0/d1 (brutos)
    var sa = sqrtAt(tl), sb = sqrtAt(tu), a0 = Number(d0), a1 = Number(d1);
    if (sp <= sa) return a0 * sa * sb / (sb - sa);
    if (sp >= sb) return a1 / (sb - sa);
    var l0 = a0 > 0 ? a0 * sp * sb / (sb - sp) : Infinity, l1 = a1 > 0 ? a1 / (sp - sa) : Infinity;
    return Math.min(l0, l1);
  }
  function v4Need(c0, c1, m0, m1) { return [{ t: c0, amt: m0 }, { t: c1, amt: m1 }].filter(function (x) { return x.t !== ZERO && x.amt > 0n; }); }
  function txMintV4(info, owner, tl, tu, a, b, slipBps) {
    var rA = BigInt(Math.floor(a * Math.pow(10, info.decA))), rB = BigInt(Math.floor(b * Math.pow(10, info.decB)));
    var d0 = info.inv ? rB : rA, d1 = info.inv ? rA : rB, L = liqFor(info.sp, tl, tu, d0, d1) * (1 - slipBps / 10000 - 0.0005);
    var Lb = BigInt(Math.max(0, Math.floor(L))), k = info.key, nat = k.c0 === ZERO;
    var acts = [0x02, 0x0d], par = [keyEnc(k) + w(BigInt(tl)) + w(BigInt(tu)) + w(Lb) + w(d0) + w(d1) + w(owner) + w(12 * 32) + w(0), w(k.c0) + w(k.c1)];
    if (nat) { acts.push(0x14); par.push(w(ZERO) + w(owner)); }
    return { to: info.npm, data: modLiq(acts, par), value: "0x" + (nat ? d0 : 0n).toString(16), need: v4Need(k.c0, k.c1, d0, d1), p2: true };
  }
  function txIncreaseV4(p, a, b, slipBps) {
    var rA = BigInt(Math.floor(a * Math.pow(10, p.decA))), rB = BigInt(Math.floor(b * Math.pow(10, p.decB)));
    var d0 = p.inv ? rB : rA, d1 = p.inv ? rA : rB, L = BigInt(Math.max(0, Math.floor(liqFor(p.sp, p.tl, p.tu, d0, d1) * (1 - slipBps / 10000 - 0.0005)))), k = p.key, nat = k.c0 === ZERO;
    var acts = [0x00, 0x0d], par = [w(BigInt(p.tokenId)) + w(L) + w(d0) + w(d1) + w(5 * 32) + w(0), w(k.c0) + w(k.c1)];
    if (nat) { acts.push(0x14); par.push(w(ZERO) + w(p.owner)); }
    return { to: p.npm, data: modLiq(acts, par), value: "0x" + (nat ? d0 : 0n).toString(16), need: v4Need(k.c0, k.c1, d0, d1), p2: true };
  }
  function txDecreaseV4(p, owner, pct, slipBps) {
    var Lt = BigInt(p.liq), part = pct >= 100 ? Lt : (Lt * BigInt(Math.round(pct * 100))) / 10000n, frac = Number(part) / Number(Lt || 1n);
    var par = [w(BigInt(p.tokenId)) + w(part) + w(minOut(p.raw0, frac, slipBps)) + w(minOut(p.raw1, frac, slipBps)) + w(5 * 32) + w(0), w(p.key.c0) + w(p.key.c1) + w(owner)];
    return { to: p.npm, data: modLiq([0x01, 0x11], par), value: "0x0" };
  }
  function txHarvestV4(p, owner) {
    var par = [w(BigInt(p.tokenId)) + w(0) + w(0) + w(0) + w(5 * 32) + w(0), w(p.key.c0) + w(p.key.c1) + w(owner)];
    return { to: p.npm, data: modLiq([0x01, 0x11], par), value: "0x0" };
  }
  function txCloseV4(p, owner, slipBps) {
    var par = [w(BigInt(p.tokenId)) + w(minOut(p.raw0, 1, slipBps)) + w(minOut(p.raw1, 1, slipBps)) + w(4 * 32) + w(0), w(p.key.c0) + w(p.key.c1) + w(owner)];
    return { to: p.npm, data: modLiq([0x03, 0x11], par), value: "0x0" };
  }
  /** Permisos que hacen falta antes de una transacción (ERC-20 normal o, en v4, a través de Permit2). Devuelve transacciones con etiqueta. */
  async function needTxs(chain, owner, tx, spender, symOf) {
    var out = [], now = Math.floor(Date.now() / 1000);
    for (var i = 0; i < (tx.need || []).length; i++) {
      var nd = tx.need[i], sym = symOf ? symOf(nd.t) : "";
      if (!tx.p2) {
        var al = await allowance(chain, nd.t, owner, spender);
        if (al < nd.amt) { if (al > 0n) out.push({ to: nd.t, data: approveData(spender, 0n), lbl: "Reiniciar permiso" }); out.push({ to: nd.t, data: approveData(spender, nd.amt), lbl: "Permiso de " + sym }); }
        continue;
      }
      var r = await calls(chain, [[nd.t, SEL.allowance + w(owner) + w(P2)], [P2, "0x927da105" + w(owner) + w(nd.t) + w(spender)]]), a1 = U(words(r[0])[0]), pw = words(r[1]);
      if (a1 < nd.amt) { if (a1 > 0n) out.push({ to: nd.t, data: approveData(P2, 0n), lbl: "Reiniciar permiso" }); out.push({ to: nd.t, data: approveData(P2, MAX128), lbl: "Permiso de " + sym + " (Permit2)" }); }
      var pa = pw.length ? U(pw[0]) : 0n, pe = pw.length > 1 ? Number(U(pw[1])) : 0;
      if (pa < nd.amt || pe < now + 120) out.push({ to: P2, data: "0x87517c45" + w(nd.t) + w(spender) + w(nd.amt > MAX160 ? MAX160 : nd.amt) + w(now + 30 * 86400), lbl: "Permiso de " + sym + " para Uniswap v4" });
    }
    return out;
  }
  /* posiciones v4: ids por Blockscout (o los creados desde Kosmara en este navegador) y datos en la cadena */
  function v4Mem(chain, owner, add) {
    var k = "kz_v4_" + chain + "_" + owner, L = [];
    try { L = JSON.parse(G.localStorage.getItem(k) || "[]"); } catch (e) {}
    if (add && L.indexOf(add) < 0) { L.push(add); try { G.localStorage.setItem(k, JSON.stringify(L)); } catch (e) {} }
    return L;
  }
  async function v4Track(chain, owner, hash) { // guarda el id del NFT creado
    try {
      var V = V4[chain], r = (await rpcBatch(chain, [["eth_getTransactionReceipt", [hash]]]))[0], T = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
      ((r && r.logs) || []).forEach(function (l) { if (String(l.address).toLowerCase() === V.pm && l.topics[0] === T && A(l.topics[2].slice(2)) === owner) v4Mem(chain, owner, BigInt(l.topics[3]).toString()); });
    } catch (e) {}
  }
  async function v4Ids(chain, owner) {
    var V = V4[chain], ids = v4Mem(chain, owner).slice();
    if (V.bs) {
      try {
        var url = V.bs + "/api/v2/addresses/" + owner + "/nft?type=ERC-721", n = 0;
        while (url && n++ < 5) {
          var j = await (await fetch(url)).json();
          (j.items || []).forEach(function (x) { var t = x.token || {}, ad = String(t.address_hash || t.address || "").toLowerCase(); if (ad === V.pm && x.id != null && ids.indexOf(String(x.id)) < 0) ids.push(String(x.id)); });
          var np = j.next_page_params;
          url = np ? V.bs + "/api/v2/addresses/" + owner + "/nft?type=ERC-721&" + Object.keys(np).map(function (k) { return k + "=" + encodeURIComponent(np[k]); }).join("&") : null;
        }
      } catch (e) {}
    }
    return ids;
  }
  async function v4Positions(chain, owner, opts) {
    if (!V4[chain]) return [];
    var V = V4[chain], ids = await v4Ids(chain, owner);
    if (!ids.length) return [];
    var q = [];
    ids.forEach(function (id) { var b = BigInt(id); q.push([V.pm, "0x6352211e" + w(b)], [V.pm, "0x7ba03aad" + w(b)], [V.pm, "0x1efeed33" + w(b)]); });
    var r = await calls(chain, q), list = [];
    ids.forEach(function (id, i) {
      var own = A(words(r[3 * i])[0]), pi = words(r[3 * i + 1]), liq = U(words(r[3 * i + 2])[0]);
      if (own !== owner || pi.length < 6) return;
      var info = U(pi[5]), tl = Number(BigInt.asIntN(24, (info >> 8n) & 0xffffffn)), tu = Number(BigInt.asIntN(24, (info >> 32n) & 0xffffffn));
      var key = { c0: A(pi[0]), c1: A(pi[1]), fee: Number(U(pi[2])), ts: Number(I(pi[3], 24)), hooks: A(pi[4]) };
      list.push({ id: BigInt(id), key: key, pid: poolIdOf(key), tl: tl, tu: tu, liq: liq });
    });
    if (!list.length) return [];
    var q2 = [];
    list.forEach(function (x) { q2.push([V.sv, "0xc815641c" + x.pid.slice(2)], [V.sv, "0xdacf1d2f" + x.pid.slice(2) + w(V.pm) + w(BigInt(x.tl)) + w(BigInt(x.tu)) + w(x.id)], [V.sv, "0x53e9c1fb" + x.pid.slice(2) + w(BigInt(x.tl)) + w(BigInt(x.tu))]); });
    var r2 = await calls(chain, q2), M256 = (1n << 256n);
    list.forEach(function (x, i) {
      var s0 = words(r2[3 * i]), pi = words(r2[3 * i + 1]), fg = words(r2[3 * i + 2]);
      x.sp = s0.length ? Number(U(s0[0])) / Q96 : 0; x.lpFee = s0.length > 3 ? Number(U(s0[3])) : x.key.fee;
      var d0 = fg.length > 1 && pi.length > 2 ? ((U(fg[0]) - U(pi[1])) % M256 + M256) % M256 : 0n, d1 = fg.length > 1 && pi.length > 2 ? ((U(fg[1]) - U(pi[2])) % M256 + M256) % M256 : 0n;
      x.f0 = (d0 * x.liq) >> 128n; x.f1 = (d1 * x.liq) >> 128n;
    });
    list = list.filter(function (x) { return opts.all || x.liq > 0n || x.f0 > 0n || x.f1 > 0n; });
    if (!list.length) return [];
    var toks = [];
    list.forEach(function (x) { [x.key.c0, x.key.c1].forEach(function (t) { if (toks.indexOf(t) < 0) toks.push(t); }); });
    await v4Tok(chain, toks);
    var PXo = await v4Px(chain, toks), PX = {};
    toks.forEach(function (t) { PX[(CH[chain].llama + ":" + t).toLowerCase()] = PXo[t]; });
    WN[chain + V.pm] = ZERO;
    return list.map(function (x) {
      var o = build(chain, { d: { name: "Uniswap v4", k: "uni4", npm: V.pm }, id: x.id, t0: x.key.c0, t1: x.key.c1, fee: x.lpFee, tl: x.tl, tu: x.tu, liq: x.liq, f0: x.f0, f1: x.f1 }, x.sp, x.pid, PX, owner);
      o.v4 = true; o.key = x.key; o.sp = x.sp; o.sv = V.sv;
      return o;
    });
  }


  /* ---------- Balancer v2 (Vault.joinPool/exitPool) y v3 (Router): depositar y retirar desde Kosmara ---------- */
  var BV2 = "0xba12222222228d8ba445958a75a0704d566bf2c8", BV3 = "0xba1333333333a1ba1108e8412f11850a5c319ba9";
  var BQ = { ETH: "0xe39b5e3b6d74016b2f6a9673d7d7493b6df549d5", BASE: "0x300ab2038eac391f26d9f895dc61f8f66a548833", ARB: "0xe39b5e3b6d74016b2f6a9673d7d7493b6df549d5", OP: "0xe39b5e3b6d74016b2f6a9673d7d7493b6df549d5" };
  var BR3 = { ETH: "0xae563e3f8219521950555f5962419c8919758ea2", BASE: "0x3f170631ed9821ca51a59d996ab095162438dc10", ARB: "0xeaedc32a51c510d35ebc11088fd5ff2b47aacf2e", OP: "0xe2fa4e1d17725e72dcdafe943ecf45df4b9e285b" };
  var BALN = { ETH: "MAINNET", BASE: "BASE", ARB: "ARBITRUM", OP: "OPTIMISM" };
  function arr(L) { return w(L.length) + L.map(function (x) { return w(x); }).join(""); }
  function tupleReq(assets, amts, ud, flag) { // (address[],uint256[],bytes,bool)
    var a = arr(assets), m = arr(amts), u = hexb(ud);
    return w(128) + w(128 + a.length / 2) + w(128 + a.length / 2 + m.length / 2) + w(flag ? 1 : 0) + a + m + u;
  }
  async function balInfo(chain, id) {
    if (!BALN[chain]) return null;
    id = String(id).toLowerCase();
    var q = '{poolGetPool(id:"' + id + '",chain:' + BALN[chain] + '){id address name type protocolVersion poolTokens{address symbol decimals} dynamicData{totalLiquidity totalShares} staking{gauge{gaugeAddress}}}}';
    var m = null;
    try { var j = await (await fetch("https://api-v3.balancer.fi/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) })).json(); m = j.data && j.data.poolGetPool; } catch (e) {}
    if (!m) m = { id: id, address: id.length === 66 ? id.slice(0, 42) : id, protocolVersion: id.length === 66 ? 2 : 3, poolTokens: [], type: "" };
    var v = +m.protocolVersion, addr = String(m.address).toLowerCase(), pid = String(m.id).toLowerCase(), meta = {};
    (m.poolTokens || []).forEach(function (t) { meta[String(t.address).toLowerCase()] = { sym: t.symbol, dec: +t.decimals }; });
    var r = await calls(chain, [v === 3 ? [BV3, "0xca4f2803" + w(addr)] : [BV2, "0xf94d4668" + pid.slice(2)], [addr, "0x18160ddd"]]), ws = words(r[0]);
    if (!ws.length) return null;
    var off = Number(U(ws[0])) / 32, n = Number(U(ws[off])), toks = [];
    for (var i = 0; i < n; i++) toks.push(A(ws[off + 1 + i]));
    var miss = toks.filter(function (t) { return !meta[t] && t !== addr && !TOK[chain + t]; });
    if (miss.length) { var tr = await calls(chain, miss.map(function (t) { return [t, SEL.decimals]; }).concat(miss.map(function (t) { return [t, SEL.symbol]; }))); miss.forEach(function (t, i) { TOK[chain + t] = { dec: Number(U(words(tr[i])[0] || "12")), sym: str(tr[miss.length + i]) || t.slice(0, 6) }; }); }
    var bi = toks.indexOf(addr), coins = [];
    toks.forEach(function (t, i) { if (i === bi) return; var mm = meta[t] || TOK[chain + t]; coins.push({ a: t, dec: mm.dec, sym: mm.sym, ix: i }); });
    var g = m.staking && m.staking.gauge && m.staking.gauge.gaugeAddress;
    return { bal: true, v: v, chain: chain, pool: addr, pid: pid, type: m.type, name: m.name, toks: toks, bpti: bi, coins: coins, n: coins.length, lp: addr, gauge: g ? String(g).toLowerCase() : "",
      usdTotal: +(m.dynamicData && m.dynamicData.totalLiquidity) || 0, supply: U(words(r[1])[0] || "0"), router: BR3[chain] };
  }
  function balJoinData(I, amts, min) { // userData EXACT_TOKENS_IN_FOR_BPT_OUT (1)
    return w(1) + w(96) + w(min) + arr(amts);
  }
  function balAll(I, amts) { var L = I.toks.map(function () { return 0n; }); I.coins.forEach(function (c, i) { L[c.ix] = amts[i]; }); return L; }
  async function balQuoteIn(I, amts) {
    var d;
    if (I.v === 3) d = [I.router, "0xda001f7d" + w(I.pool) + w(128) + w(ZERO) + w(128 + 32 + amts.length * 32) + arr(amts) + w(0)];
    else d = [BQ[I.chain], "0x9ebbf05d" + I.pid.slice(2) + w(ZERO) + w(ZERO) + w(128) + tupleReq(I.toks, balAll(I, amts), balJoinData(I, amts, 0n), false)];
    var r = await calls(I.chain, [d]);
    if (!r[0] || !words(r[0]).length) throw new Error("La pool no acepta este depósito con una sola moneda.");
    return U(words(r[0])[0]);
  }
  function txBalAdd(I, owner, amts, min) {
    if (I.v === 3) return { to: I.router, spender: I.router, p2: true, data: "0xc08bc851" + w(I.pool) + w(160) + w(min) + w(0) + w(160 + 32 + amts.length * 32) + arr(amts) + w(0), value: "0x0",
      need: I.coins.map(function (c, i) { return { t: c.a, amt: amts[i] }; }).filter(function (x) { return x.amt > 0n; }) };
    var all = balAll(I, amts), max = all.slice();
    return { to: BV2, spender: BV2, data: "0xb95cac28" + I.pid.slice(2) + w(owner) + w(owner) + w(128) + tupleReq(I.toks, max, balJoinData(I, amts, min), false), value: "0x0",
      need: I.coins.map(function (c, i) { return { t: c.a, amt: amts[i] }; }).filter(function (x) { return x.amt > 0n; }) };
  }
  async function balQuoteOut(I, burn, i) {
    var c = I.coins[i], d;
    if (I.v === 3) d = [I.router, "0x23b39241" + w(I.pool) + w(burn) + w(c.a) + w(ZERO) + w(160) + w(0)];
    else d = [BQ[I.chain], "0xc7b2c52c" + I.pid.slice(2) + w(ZERO) + w(ZERO) + w(128) + tupleReq(I.toks, I.toks.map(function () { return 0n; }), w(0) + w(burn) + w(I.bpti >= 0 ? i : c.ix), false)];
    var r = await calls(I.chain, [d]);
    if (!r[0] || !words(r[0]).length) throw new Error("No se pudo calcular la retirada.");
    if (I.v === 3) return U(words(r[0])[0]);
    var ws = words(r[0]), off = Number(U(ws[1])) / 32;
    return U(ws[off + 1 + c.ix]);
  }
  function txBalRemove(I, owner, burn, i, min) {
    var c = I.coins[i];
    if (I.v === 3) return { to: I.router, spender: I.router, data: "0xecb2182c" + w(I.pool) + w(burn) + w(c.a) + w(min) + w(0) + w(192) + w(0), value: "0x0", need: [{ t: I.pool, amt: burn }] };
    var mins = I.toks.map(function () { return 0n; }); mins[c.ix] = min;
    return { to: BV2, spender: BV2, data: "0x8bdb3913" + I.pid.slice(2) + w(owner) + w(owner) + w(128) + tupleReq(I.toks, mins, w(0) + w(burn) + w(I.bpti >= 0 ? i : c.ix), false), value: "0x0", need: [] };
  }
  function txBalUnstake(I, amt) { return { to: I.gauge, data: "0x2e1a7d4d" + w(amt), value: "0x0" }; }
  async function balUser(I, owner) {
    var q = [[I.pool, SEL.balanceOf + w(owner)]];
    if (I.gauge) q.push([I.gauge, SEL.balanceOf + w(owner)]);
    var r = await calls(I.chain, q), lp = U(words(r[0])[0]), st = I.gauge && r[1] ? U(words(r[1])[0] || "0") : 0n;
    return { lp: lp, staked: st, usd: Number(lp + st) / Number(I.supply || 1n) * I.usdTotal };
  }

  /* ---------- transacciones (las firma la wallet del usuario) ---------- */
  function deadline() { return BigInt(Math.floor(Date.now() / 1000) + 1200); }
  function collectTo(p, owner) { // cobra a la wallet; si un token es el nativo envuelto (WETH/WBNB) se entrega como ETH/BNB
    var hasN = p.t0 === p.wnative || p.t1 === p.wnative;
    if (!hasN) return [SEL.collect + w(BigInt(p.tokenId)) + w(owner) + w(MAX128) + w(MAX128)];
    var other = p.t0 === p.wnative ? p.t1 : p.t0;
    return [SEL.collect + w(BigInt(p.tokenId)) + w(0) + w(MAX128) + w(MAX128), SEL.unwrap + w(0) + w(owner), SEL.sweep + w(other) + w(0) + w(owner)];
  }
  function minOut(rawAmt, frac, slipBps) { var v = rawAmt * frac * (1 - slipBps / 10000); return v > 0 ? BigInt(Math.floor(v)) : 0n; }
  function txHarvest(p, owner) {
    if (p.v4) return txHarvestV4(p, owner);
    var c = collectTo(p, owner);
    return { to: p.npm, data: c.length === 1 ? c[0] : multicall(c), value: "0x0" };
  }
  function txDecrease(p, owner, pct, slipBps) {
    if (p.v4) return txDecreaseV4(p, owner, pct, slipBps);
    var L = BigInt(p.liq), part = pct >= 100 ? L : (L * BigInt(Math.round(pct * 100))) / 10000n, frac = Number(part) / Number(L || 1n);
    var dec = SEL.decrease + w(BigInt(p.tokenId)) + w(part) + w(minOut(p.raw0, frac, slipBps)) + w(minOut(p.raw1, frac, slipBps)) + w(deadline());
    return { to: p.npm, data: multicall([dec].concat(collectTo(p, owner))), value: "0x0" };
  }
  function txClose(p, owner, slipBps) {
    if (p.v4) return txCloseV4(p, owner, slipBps);
    var steps = [];
    if (BigInt(p.liq) > 0n) steps.push(SEL.decrease + w(BigInt(p.tokenId)) + w(BigInt(p.liq)) + w(minOut(p.raw0, 1, slipBps)) + w(minOut(p.raw1, 1, slipBps)) + w(deadline()));
    steps = steps.concat(collectTo(p, owner));
    steps.push(SEL.burn + w(BigInt(p.tokenId)));
    return { to: p.npm, data: multicall(steps), value: "0x0" };
  }
  /** Depositar: a y b en unidades del par mostrado (A/B). El lado nativo (ETH/BNB) se paga con saldo nativo. */
  function txIncrease(p, a, b, slipBps) {
    if (p.v4) return txIncreaseV4(p, a, b, slipBps);
    var rawA = BigInt(Math.floor(a * Math.pow(10, p.decA))), rawB = BigInt(Math.floor(b * Math.pow(10, p.decB)));
    var d0 = p.inv ? rawB : rawA, d1 = p.inv ? rawA : rawB, s = BigInt(10000 - slipBps);
    var data = SEL.increase + w(BigInt(p.tokenId)) + w(d0) + w(d1) + w((d0 * s) / 10000n) + w((d1 * s) / 10000n) + w(deadline());
    var val = p.t0 === p.wnative ? d0 : p.t1 === p.wnative ? d1 : 0n;
    return { to: p.npm, data: val > 0n ? multicall([data, SEL.refund]) : data, value: "0x" + val.toString(16), need: [{ t: p.t0, amt: d0 }, { t: p.t1, amt: d1 }].filter(function (x) { return x.t !== p.wnative && x.amt > 0n; }) };
  }
  async function allowance(chain, token, owner, spender) { var r = await calls(chain, [[token, SEL.allowance + w(owner) + w(spender)]]); return U(words(r[0])[0]); }
  async function balances(chain, owner, tokens) { // saldos brutos: nativo + ERC20
    var r = await calls(chain, tokens.map(function (t) { return [t, SEL.balanceOf + w(owner)]; }));
    var nb = await rpcBatch(chain, [["eth_getBalance", [owner, "latest"]]]);
    var o = { native: BigInt(nb[0] || "0x0") };
    tokens.forEach(function (t, i) { o[t] = U(words(r[i])[0]); });
    return o;
  }
  function approveData(spender, amt) { return SEL.approve + w(spender) + w(amt); }

  /* ---------- crear posiciones ---------- */
  var NETK = { eth: "ETH", bsc: "BSC", base: "BASE", arbitrum: "ARB", optimism: "OP", polygon_pos: "POL", plasma: "PLASMA", celo: "CELO", avax: "AVAX", unichain: "UNICHAIN", monad: "MONAD", linea: "LINEA" };
  /** Datos de una pool concentrada y el gestor de posiciones que le corresponde (por su fábrica). null si no es compatible. */
  async function poolInfo(chain, pool) {
    pool = String(pool).toLowerCase();
    if (pool.length === 66) return poolInfoV4(chain, pool);
    var dexes = DEX.filter(function (d) { return d.chain === chain; });
    var need = dexes.filter(function (d) { return !FACT[chain + d.npm] || !WN[chain + d.npm]; });
    if (need.length) {
      var hr = await calls(chain, need.map(function (d) { return [d.npm, SEL.factory]; }).concat(need.map(function (d) { return [d.npm, SEL.weth]; })));
      need.forEach(function (d, i) { FACT[chain + d.npm] = A(words(hr[i])[0]); WN[chain + d.npm] = CH[chain].noWrap ? ZERO : A(words(hr[need.length + i])[0]); });
    }
    var r = await calls(chain, [[pool, SEL.factory], [pool, SEL.token0], [pool, SEL.token1], [pool, SEL.fee], [pool, SEL.tickSpacing], [pool, SEL.slot0]]);
    if (!r[0] || !r[5]) return null;
    var fac = A(words(r[0])[0]), d = dexes.filter(function (x) { return FACT[chain + x.npm] === fac; })[0];
    if (!d) return null;
    var t0 = A(words(r[1])[0]), t1 = A(words(r[2])[0]), s0 = words(r[5]);
    var need2 = [t0, t1].filter(function (t) { return !TOK[chain + t]; });
    if (need2.length) {
      var tr = await calls(chain, need2.map(function (t) { return [t, SEL.decimals]; }).concat(need2.map(function (t) { return [t, SEL.symbol]; })));
      need2.forEach(function (t, i) { TOK[chain + t] = { dec: Number(U(words(tr[i])[0] || "12")), sym: str(tr[need2.length + i]) || t.slice(0, 6) }; });
    }
    var a = TOK[chain + t0], b = TOK[chain + t1], wn = WN[chain + d.npm], sp = Number(U(s0[0])) / Q96, k = Math.pow(10, a.dec - b.dec);
    var inv = rank(a.sym, t0, wn) > rank(b.sym, t1, wn), p01 = sp * sp * k;
    var PX = await prices([CH[chain].llama + ":" + t0, CH[chain].llama + ":" + t1]);
    var px0 = PX[(CH[chain].llama + ":" + t0).toLowerCase()] || 0, px1 = PX[(CH[chain].llama + ":" + t1).toLowerCase()] || 0;
    if (!px0 && px1) px0 = px1 * p01;
    if (!px1 && px0 && p01 > 0) px1 = px0 / p01;
    var nat = function (t, s) { return t === wn ? CH[chain].native : s; };
    return {
      chain: chain, pool: pool, dex: d.name, dexKey: d.k, npm: d.npm, slip: !!d.slip, wnative: wn, t0: t0, t1: t1, dec0: a.dec, dec1: b.dec,
      fee: Number(U(words(r[3])[0])) / 10000, ts: Number(I(words(r[4])[0], 24)), sp: sp, tick: Number(I(s0[1], 24)), inv: inv,
      mA: inv ? t1 : t0, mB: inv ? t0 : t1, symA: inv ? nat(t1, b.sym) : nat(t0, a.sym), symB: inv ? nat(t0, a.sym) : nat(t1, b.sym),
      decA: inv ? b.dec : a.dec, decB: inv ? a.dec : b.dec, pxA: inv ? px1 : px0, pxB: inv ? px0 : px1, price: inv ? (p01 > 0 ? 1 / p01 : 0) : p01,
    };
  }
  /** Ticks (redondeados al espaciado de la pool) para un rango de precios en la orientación mostrada A/B. lo<=0 o hi=Infinity: rango completo. */
  function ticks(info, lo, hi) {
    var k = Math.pow(10, info.dec0 - info.dec1), ts = info.ts, MIN = Math.ceil(-887272 / ts) * ts, MAX = Math.floor(887272 / ts) * ts;
    var full = !(lo > 0) || !isFinite(hi);
    if (full) return { tl: MIN, tu: MAX, full: true };
    var r0 = info.inv ? 1 / hi : lo, r1 = info.inv ? 1 / lo : hi; // precio de token1 por token0 (humano)
    var tl = Math.floor(Math.log(r0 / k) / Math.log(1.0001) / ts) * ts, tu = Math.ceil(Math.log(r1 / k) / Math.log(1.0001) / ts) * ts;
    if (tu <= tl) tu = tl + ts;
    return { tl: Math.max(MIN, tl), tu: Math.min(MAX, tu), full: false };
  }
  /** Proporción del rango: cuánto valen (en %) A y B dentro de la posición al precio actual. */
  function split(info, tl, tu) {
    var a = amounts(1e18, info.sp, tl, tu), v0 = a[0] / Math.pow(10, info.dec0) * (info.inv ? info.pxB : info.pxA), v1 = a[1] / Math.pow(10, info.dec1) * (info.inv ? info.pxA : info.pxB);
    var fA = info.inv ? v1 : v0, fB = info.inv ? v0 : v1, t = fA + fB;
    return t > 0 ? { a: fA / t, b: fB / t } : { a: 0.5, b: 0.5 };
  }
  /** Cantidades (en el par mostrado A/B) para una misma liquidez: sirve para enlazar los dos importes. */
  function ratio(info, tl, tu) {
    var a = amounts(1e18, info.sp, tl, tu), x0 = a[0] / Math.pow(10, info.dec0), x1 = a[1] / Math.pow(10, info.dec1);
    return info.inv ? { a: x1, b: x0 } : { a: x0, b: x1 };
  }
  /** Cantidades usadas de verdad (brutas, token0/token1) por mint con d0/d1 deseados. */
  function used(info, tl, tu, d0, d1) {
    var sa = sqrtAt(tl), sb = sqrtAt(tu), sp = info.sp, L;
    if (sp <= sa) L = Number(d0) * sa * sb / (sb - sa);
    else if (sp >= sb) L = Number(d1) / (sb - sa);
    else L = Math.min(Number(d0) * sp * sb / (sb - sp), Number(d1) / (sp - sa));
    return amounts(L, sp, tl, tu);
  }
  /** Transacción para crear la posición. a y b: cantidades en el par mostrado (A/B). */
  function txMint(info, owner, tl, tu, a, b, slipBps) {
    if (info.v4) return txMintV4(info, owner, tl, tu, a, b, slipBps);
    var rA = BigInt(Math.floor(a * Math.pow(10, info.decA))), rB = BigInt(Math.floor(b * Math.pow(10, info.decB)));
    var d0 = info.inv ? rB : rA, d1 = info.inv ? rA : rB, u = used(info, tl, tu, d0, d1), f = 1 - slipBps / 10000;
    var m0 = BigInt(Math.max(0, Math.floor(u[0] * f))), m1 = BigInt(Math.max(0, Math.floor(u[1] * f)));
    var data = info.slip
      ? SEL.mintSlip + w(info.t0) + w(info.t1) + w(info.ts) + w(tl) + w(tu) + w(d0) + w(d1) + w(m0) + w(m1) + w(owner) + w(deadline()) + w(0)
      : SEL.mint + w(info.t0) + w(info.t1) + w(Math.round(info.fee * 10000)) + w(tl) + w(tu) + w(d0) + w(d1) + w(m0) + w(m1) + w(owner) + w(deadline());
    var val = info.t0 === info.wnative ? d0 : info.t1 === info.wnative ? d1 : 0n;
    return { to: info.npm, data: val > 0n ? multicall([data, SEL.refund]) : data, value: "0x" + val.toString(16), need: [{ t: info.t0, amt: d0 }, { t: info.t1, amt: d1 }].filter(function (x) { return x.t !== info.wnative && x.amt > 0n; }) };
  }

  /** Liquidez activa por precio alrededor del precio actual (±pct %), para las barras del rango.
   *  Lee liquidity(), los tickBitmap y los ticks inicializados. Devuelve { L, pts } con pts = [[precio mostrado A/B, liquidez]] ordenados. */
  async function liqLine(info, pct) {
    pct = pct || 30;
    var ts = info.ts, span = Math.ceil(Math.log(1 + pct / 100) / Math.log(1.0001)), c0 = Math.floor(info.tick / ts);
    var wLo = Math.floor((c0 - Math.ceil(span / ts)) / 256), wHi = Math.floor((c0 + Math.ceil(span / ts)) / 256);
    if (wHi - wLo > 60) { var mid = Math.floor(c0 / 256); wLo = mid - 30; wHi = mid + 30; }
    var v4 = !!info.v4, pid = v4 ? info.pool.slice(2) : "", tgt = v4 ? info.sv : info.pool;
    var q = [[tgt, v4 ? "0xfa6793d5" + pid : "0x1a686502"]];
    for (var wd = wLo; wd <= wHi; wd++) q.push([tgt, (v4 ? "0x1c7ccb4c" + pid : "0x5339c296") + w(wd)]);
    var r = await calls(info.chain, q), L = U(words(r[0])[0]), tk = [];
    for (var i = 1; i < r.length; i++) {
      var bm = U(words(r[i])[0]);
      if (bm === 0n) continue;
      for (var b = 0; b < 256; b++) if ((bm >> BigInt(b)) & 1n) tk.push(((wLo + i - 1) * 256 + b) * ts);
    }
    tk = tk.filter(function (t) { return Math.abs(t - info.tick) <= span * 1.2; }).sort(function (x, y) { return x - y; });
    if (tk.length > 400) { var ci = tk.findIndex(function (t) { return t > info.tick; }); if (ci < 0) ci = tk.length; tk = tk.slice(Math.max(0, ci - 200), ci + 200); }
    var tr = tk.length ? await calls(info.chain, tk.map(function (t) { return [tgt, (v4 ? "0xcaedab54" + pid : "0xf30dba93") + w(t)]; })) : [], net = {};
    tk.forEach(function (t, j) { net[t] = I(words(tr[j])[1], 128); });
    // segmentos [tick inferior, tick superior, liquidez] recorriendo desde el tick actual
    var seg = [], up = tk.filter(function (t) { return t > info.tick; }), dn = tk.filter(function (t) { return t <= info.tick; }).reverse();
    var lo = dn.length ? dn[0] : info.tick - span, Lc = L;
    var hiB = up.length ? up[0] : info.tick + span;
    seg.push([lo, hiB, Lc]);
    for (var u = 0; u < up.length; u++) { Lc += net[up[u]]; seg.push([up[u], u + 1 < up.length ? up[u + 1] : up[u] + ts, Lc < 0n ? 0n : Lc]); }
    Lc = L;
    for (var d = 0; d < dn.length; d++) { Lc -= net[dn[d]]; seg.push([d + 1 < dn.length ? dn[d + 1] : dn[d] - ts, dn[d], Lc < 0n ? 0n : Lc]); }
    var k = Math.pow(10, info.dec0 - info.dec1), px = function (t) { var p = Math.pow(1.0001, t) * k; return info.inv ? 1 / p : p; };
    var pts = seg.map(function (s) { var a = px(s[0]), b = px(s[1]); return [Math.min(a, b), Number(s[2]), Math.max(a, b)]; }).sort(function (x, y) { return x[0] - y[0]; });
    var out = [];
    pts.forEach(function (s) { out.push([s[0], s[1]]); });
    if (pts.length) out.push([pts[pts.length - 1][2], 0]);
    return { L: Number(L), pts: out };
  }


  /* ---------- Fluid DEX (garantía inteligente): aportar liquidez a una pool de Fluid con una posición NFT de vault (tipos 2 y 4, sin pedir prestado) ---------- */
  var FDX_ID = { ETH: 1, ARB: 42161, BASE: 8453, BSC: 56, POL: 137, PLASMA: 9745 }, FDX_VR = { ETH: "0x6943ed9e53e3713bf24a92016984254311772f1a" }, FDX_VR2 = "0xa5c3e16523eeeddcc34706b0e6be88b4c6ea95cc",
    FDX_DR = { BSC: "0xaf572efc84d905926f7b05c1b7be04e4e89542b0", PLASMA: "0xaf572efc84d905926f7b05c1b7be04e4e89542b0" }, FDX_DR2 = "0x11d80cff056cef4f9e6d23da8672fe9873e5cc07", FDX_VPR = "0xaa21a86030eaa16546a759d2d10fd3bf9d053bc7", FDXC = {};
  var INTMIN = -(1n << 255n);
  async function fdxVaults(chain) {
    var c = FDXC[chain]; if (c && Date.now() - c.at < 300000) return c.L;
    var id = FDX_ID[chain]; if (!id) return [];
    var V = await (await fetch("https://api.fluid.instadapp.io/v2/" + id + "/vaults")).json(), seen = {}, L = [];
    (V || []).filter(function (v) { return (v.type === "2" || v.type === "4") && v.supplyDexData && v.supplyDexData.address; })
      .sort(function (a, b) { return (a.type === "2" ? 0 : 1) - (b.type === "2" ? 0 : 1) || +a.id - +b.id; })
      .forEach(function (v) {
        var dx = v.supplyDexData, dex = String(dx.address).toLowerCase(); if (seen[dex]) return; seen[dex] = 1;
        var t0 = v.supplyToken.token0, t1 = v.supplyToken.token1, a0 = String(t0.address).toLowerCase(), a1 = String(t1.address).toLowerCase();
        var d0 = +t0.decimals, d1 = +t1.decimals, p0 = +t0.price || 0, p1 = +t1.price || 0;
        var r0 = Number(dx.token0RealReserves || 0) / 1e12 * p0, r1 = Number(dx.token1RealReserves || 0) / 1e12 * p1; /* reservas normalizadas a 12 decimales */
        var sr = v.supplyRate || {}, l = sr.liquidity || {}, tr = +((sr.dex || {}).trading) || 0, wt = r0 + r1 > 0 ? r0 / (r0 + r1) : 0.5;
        var apr = ((+l.token0 || 0) * wt + (+l.token1 || 0) * (1 - wt) + tr) / 100;
        var sv = Number(BigInt(dx.token0PerShare || "0")) / Math.pow(10, d0) * p0 + Number(BigInt(dx.token1PerShare || "0")) / Math.pow(10, d1) * p1; /* valor de 1 participación (1e18) */
        var br = null; /* pedir prestado contra la posición: solo vaults tipo 2 (garantía inteligente, deuda normal) */
        if (v.type === "2" && v.borrowToken && v.borrowToken.token0) {
          var bt = v.borrowToken.token0, ba = String(bt.address || "").toLowerCase(), pc = function (x) { var n = +x; if (!(n > 0)) return 0; if (n > 100) n /= 100; return n / 100; };
          var bro = v.borrowRate || {}, brr = [bro.vault && bro.vault.rate, bro.vault && bro.vault.borrowRate, bro.liquidity && bro.liquidity.token0, bro.liquidity && bro.liquidity.borrowRate, bro.liquidity].map(Number).filter(function (x) { return isFinite(x) && x > 0; })[0];
          var cf = pc(v.collateralFactor), lt = pc(v.liquidationThreshold);
          if (ba && cf > 0 && lt > 0) br = { a: ba === EEE ? EEE : ba, dec: +bt.decimals || 18, sym: bt.symbol || "", px: +bt.price || 0, cf: cf, lt: lt, apr: brr != null ? brr / 100 : null };
        }
        L.push({ fdx: true, br: br, chain: chain, pool: String(v.address).toLowerCase(), vault: String(v.address).toLowerCase(), type: +v.type, vid: +v.id, dex: dex,
          coins: [{ a: a0 === EEE ? EEE : a0, dec: d0, sym: t0.symbol, px: p0 }, { a: a1 === EEE ? EEE : a1, dec: d1, sym: t1.symbol, px: p1 }],
          tvl: r0 + r1, apr: apr, full: dx.maxShares && dx.totalShares ? Number(BigInt(dx.totalShares)) >= Number(BigInt(dx.maxShares)) * 0.995 : false, shareUsd: sv, usdTotal: sv, supply: 10n ** 18n, pegged: !!((dx.metadata || {}).pegged) });
      });
    FDXC[chain] = { at: Date.now(), L: L }; return L;
  }
  async function fdxInfo(chain, vault) { vault = String(vault).toLowerCase(); var L = await fdxVaults(chain); return L.filter(function (x) { return x.vault === vault; })[0] || null; }
  function fdxDR(chain) { return FDX_DR[chain] || FDX_DR2; }
  function fdxVR(chain) { return FDX_VR[chain] || FDX_VR2; }
  async function fdxQuoteIn(I, amts) {
    var r = await calls(I.chain, [[fdxDR(I.chain), "0x1272e9ac" + w(I.dex) + w(amts[0]) + w(amts[1]) + w(0)]]);
    return r[0] && words(r[0]).length ? U(words(r[0])[0]) : 0n;
  }
  async function fdxQuoteOut(I, burn, i) {
    var r = await calls(I.chain, [[fdxDR(I.chain), "0x9bb65fc7" + w(I.dex) + w(burn) + w(i === 0 ? 1 : 0) + w(i === 1 ? 1 : 0)]]);
    return r[0] && words(r[0]).length ? U(words(r[0])[0]) : 0n;
  }
  function fdxVal(I, amts) { var v = 0n; I.coins.forEach(function (c, i) { if (c.a === EEE) v += amts[i]; }); return v; }
  function txFdxAdd(I, amts, minShares, nft) {
    var d = I.type === 2 ? "0x10259f26" + w(nft || 0) + w(amts[0]) + w(amts[1]) + w(minShares) + w(0) + w(0)
      : "0x58cc871e" + w(nft || 0) + w(amts[0]) + w(amts[1]) + w(minShares) + w(0) + w(0) + w(0) + w(0);
    return { to: I.vault, data: d, value: "0x" + fdxVal(I, amts).toString(16), spender: I.vault, need: I.coins.map(function (c, i) { return { t: c.a, amt: amts[i] }; }).filter(function (x) { return x.t !== EEE && x.amt > 0n; }) };
  }
  function txFdxRemove(I, owner, burn, i, min, nft, all) {
    var sh = all ? INTMIN : -burn, m0 = i === 0 ? -(min > 0n ? min : 1n) : 0n, m1 = i === 1 ? -(min > 0n ? min : 1n) : 0n;
    var d = I.type === 2 ? "0x0931bf2d" + w(nft) + w(sh) + w(m0) + w(m1) + w(0) + w(owner)
      : "0xcc31808e" + w(nft) + w(sh) + w(m0) + w(m1) + w(0) + w(0) + w(0) + w(owner);
    return { to: I.vault, data: d, value: "0x0", need: [] };
  }
  async function fdxNfts(chain, owner) { /* posiciones (NFT) del usuario en vaults de Fluid: [{nft, vault, shares}] */
    var r = await calls(chain, [[fdxVR(chain), "0xc67b5093" + w(owner)]]), ws = words(r[0] || "0x");
    if (ws.length < 2) return [];
    var n = Number(U(ws[1])), ids = []; for (var i = 0; i < n; i++) ids.push(U(ws[2 + i]));
    if (!ids.length) return [];
    var q = ids.map(function (id) { return [fdxVR(chain), "0x1949138e" + w(id)]; });
    q.push([FDX_VPR, "0x5bbf0e14" + w(32) + w(ids.length) + ids.map(function (x) { return w(x); }).join("")]);
    var rr = await calls(chain, q), pw = words(rr[ids.length] || "0x"), out = [];
    ids.forEach(function (id, k) {
      var vw = words(rr[k] || "0x"), vault = vw.length ? "0x" + vw[0].slice(24) : "", base = 2 + k * 4; /* UserPosition: nftId, owner, supply, borrow */
      var shares = pw.length > base + 2 ? U(pw[base + 2]) : 0n, debt = pw.length > base + 3 ? U(pw[base + 3]) : 0n;
      if (vault && shares > 0n) out.push({ nft: id, vault: vault.toLowerCase(), shares: shares, debt: debt });
    });
    return out;
  }
  async function fdxUser(I, owner) {
    var L = (await fdxNfts(I.chain, owner)).filter(function (x) { return x.vault === I.vault; }).sort(function (a, b) { return a.shares > b.shares ? -1 : 1; });
    var p = L[0]; if (!p) return { lp: 0n, staked: 0n, usd: 0, nft: 0n, debt: 0n, debtUsd: 0 };
    var col = Number(p.shares) / 1e18 * I.shareUsd, debtUsd = I.br ? Number(p.debt || 0n) / Math.pow(10, I.br.dec) * I.br.px : 0;
    return { lp: p.shares, staked: 0n, usd: col, colUsd: col, nft: p.nft, debt: p.debt || 0n, debtUsd: debtUsd };
  }
  function txFdxBorrow(I, owner, nft, amt) { /* pide prestado el token de deuda contra la posición (solo tipo 2) */
    return { to: I.vault, data: "0x10259f26" + w(nft) + w(0) + w(0) + w(0) + w(amt) + w(owner), value: "0x0", need: [] };
  }
  function txFdxRepay(I, owner, nft, amt, all, debt) { /* devuelve deuda; con all salda todo (Fluid cobra solo lo que se debe) */
    var b = I.br, pay = all ? debt + debt / 1000n + 1n : amt, nd = all ? INTMIN : -amt, nat = b.a === EEE;
    return { to: I.vault, data: "0x10259f26" + w(nft) + w(0) + w(0) + w(0) + w(nd) + w(owner), value: "0x" + (nat ? pay : 0n).toString(16), spender: I.vault, need: nat ? [] : [{ t: b.a, amt: pay }] };
  }
  async function fdxPositions(chain, owner) {
    if (!FDX_ID[chain]) return [];
    var P = await fdxNfts(chain, owner); if (!P.length) return [];
    var L = await fdxVaults(chain), out = [];
    P.forEach(function (p) {
      var I = L.filter(function (x) { return x.vault === p.vault; })[0]; if (!I) return;
      var col = Number(p.shares) / 1e18 * I.shareUsd, dU = I.br ? Number(p.debt || 0n) / Math.pow(10, I.br.dec) * I.br.px : 0, usd = col - dU; if (col < 0.01) return;
      out.push({ evm: true, lp: true, fdxVault: I.vault, chain: chain, chainName: CH[chain].name, dex: "Fluid", owner: owner, mint: "lp_fdx_" + chain + "_" + I.vault + "_" + p.nft,
        pair: I.coins.map(function (c) { return c.sym; }).join("/"), usd: usd, debtUsd: dU, debtSym: dU > 0 ? I.br.sym : "", stakedUsd: 0, apr: I.apr, url: "https://fluid.io/stats/" + FDX_ID[chain] + "/vaults/" + I.vid, pend: 0 });
    });
    return out;
  }
  G.kzEvmPos = { ready: true, version: "2.9.0", fdxVaults: fdxVaults, txFdxBorrow: txFdxBorrow, txFdxRepay: txFdxRepay, fdxInfo: fdxInfo, fdxQuoteIn: fdxQuoteIn, fdxQuoteOut: fdxQuoteOut, txFdxAdd: txFdxAdd, txFdxRemove: txFdxRemove, fdxUser: fdxUser, fdxPositions: fdxPositions, FDX_ID: FDX_ID, txStake: txStake, txUnstake: txUnstake, txClaim: txClaim, stkRemember: stkRemember, balInfo: balInfo, balQuoteIn: balQuoteIn, txBalAdd: txBalAdd, balQuoteOut: balQuoteOut, txBalRemove: txBalRemove, txBalUnstake: txBalUnstake, balUser: balUser, curveInfo: curveInfo, curveQuoteIn: curveQuoteIn, txCurveAdd: txCurveAdd, curveQuoteOut: curveQuoteOut, txCurveRemove: txCurveRemove, txGaugeOut: txGaugeOut, curveUser: curveUser, EEE: EEE, liqLine: liqLine, needTxs: needTxs, v4Track: v4Track, v4Positions: v4Positions, V4: V4, keccak: keccakHex, CH: CH, DEX: DEX, NETK: NETK, positions: positions, poolInfo: poolInfo, ticks: ticks, split: split, ratio: ratio, txMint: txMint, txHarvest: txHarvest, txDecrease: txDecrease, txClose: txClose, txIncrease: txIncrease, allowance: allowance, balances: balances, approveData: approveData, _calls: calls, _multicall: multicall };
})(typeof window !== "undefined" ? window : globalThis);
