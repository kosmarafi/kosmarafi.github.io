/* Kosmara · Borrow (préstamos sin custodia)
   - Aave v3 en todas sus redes: mercados, tipos, cuenta del usuario y operaciones (garantía, pedir, devolver, retirar).
   - Comparador: Aave v3, Kamino y Jupiter Lend (Solana) y Morpho.
   Todo se firma desde la wallet del usuario; Kosmara no guarda fondos. */
(function (G) {
  "use strict";
  var AAVE = "https://api.v3.aave.com/graphql";
  /* Redes de Aave v3 con RPC público y explorador */
  var CHX = {
    1: { n: "Ethereum", rpc: ["https://ethereum-rpc.publicnode.com", "https://eth.drpc.org"], tx: "https://etherscan.io/tx/", nat: "ETH" },
    10: { n: "Optimism", rpc: ["https://optimism-rpc.publicnode.com", "https://mainnet.optimism.io"], tx: "https://optimistic.etherscan.io/tx/", nat: "ETH" },
    56: { n: "BNB Chain", rpc: ["https://bsc-rpc.publicnode.com", "https://bsc-dataseed.binance.org"], tx: "https://bscscan.com/tx/", nat: "BNB" },
    100: { n: "Gnosis", rpc: ["https://gnosis-rpc.publicnode.com", "https://rpc.gnosischain.com"], tx: "https://gnosisscan.io/tx/", nat: "XDAI" },
    137: { n: "Polygon", rpc: ["https://polygon-bor-rpc.publicnode.com", "https://polygon-rpc.com"], tx: "https://polygonscan.com/tx/", nat: "POL" },
    143: { n: "Monad", rpc: ["https://rpc.monad.xyz"], tx: "https://monadscan.com/tx/", nat: "MON" },
    146: { n: "Sonic", rpc: ["https://sonic-rpc.publicnode.com", "https://rpc.soniclabs.com"], tx: "https://sonicscan.org/tx/", nat: "S" },
    196: { n: "X Layer", rpc: ["https://rpc.xlayer.tech"], tx: "https://www.oklink.com/xlayer/tx/", nat: "OKB" },
    324: { n: "zkSync Era", rpc: ["https://mainnet.era.zksync.io"], tx: "https://explorer.zksync.io/tx/", nat: "ETH" },
    1088: { n: "Metis", rpc: ["https://metis-rpc.publicnode.com", "https://andromeda.metis.io/?owner=1088"], tx: "https://andromeda-explorer.metis.io/tx/", nat: "METIS" },
    1868: { n: "Soneium", rpc: ["https://soneium-rpc.publicnode.com", "https://rpc.soneium.org"], tx: "https://soneium.blockscout.com/tx/", nat: "ETH" },
    5000: { n: "Mantle", rpc: ["https://mantle-rpc.publicnode.com", "https://rpc.mantle.xyz"], tx: "https://mantlescan.xyz/tx/", nat: "MNT" },
    8453: { n: "Base", rpc: ["https://base-rpc.publicnode.com", "https://mainnet.base.org"], tx: "https://basescan.org/tx/", nat: "ETH" },
    9745: { n: "Plasma", rpc: ["https://rpc.plasma.to"], tx: "https://plasmascan.to/tx/", nat: "XPL" },
    42161: { n: "Arbitrum", rpc: ["https://arbitrum-one-rpc.publicnode.com", "https://arb1.arbitrum.io/rpc"], tx: "https://arbiscan.io/tx/", nat: "ETH" },
    42220: { n: "Celo", rpc: ["https://celo-rpc.publicnode.com", "https://forno.celo.org"], tx: "https://celoscan.io/tx/", nat: "CELO" },
    43114: { n: "Avalanche", rpc: ["https://avalanche-c-chain-rpc.publicnode.com", "https://api.avax.network/ext/bc/C/rpc"], tx: "https://snowtrace.io/tx/", nat: "AVAX" },
    57073: { n: "Ink", rpc: ["https://ink-rpc.publicnode.com", "https://rpc-gel.inkonchain.com"], tx: "https://explorer.inkonchain.com/tx/", nat: "ETH" },
    59144: { n: "Linea", rpc: ["https://linea-rpc.publicnode.com", "https://rpc.linea.build"], tx: "https://lineascan.build/tx/", nat: "ETH" },
    534352: { n: "Scroll", rpc: ["https://scroll-rpc.publicnode.com", "https://rpc.scroll.io"], tx: "https://scrollscan.com/tx/", nat: "ETH" }
  };
  var IDS = Object.keys(CHX).map(Number);
  /* Para wallet_addEthereumChain cuando la red no está en la wallet */
  function mm(c) { var x = CHX[c]; if (!x) return null; return { name: x.n, metamask: { chainName: x.n, nativeCurrency: { name: x.nat, symbol: x.nat, decimals: 18 }, rpcUrls: [x.rpc[0]], blockExplorerUrls: [x.tx.replace(/tx\/$/, "")] } }; }

  /* ---------- RPC ---------- */
  var RID = 1;
  async function rpc(c, method, params) {
    var L = (CHX[c] && CHX[c].rpc) || [], last;
    for (var i = 0; i < L.length; i++) {
      try { var r = await fetch(L[i], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: RID++, method: method, params: params }) }), j = await r.json(); if (j.error) throw new Error(j.error.message || "RPC"); return j.result; }
      catch (e) { last = e; }
    }
    throw last || new Error("Sin conexión con " + ((CHX[c] && CHX[c].n) || "la red"));
  }
  function call(c, to, data) { return rpc(c, "eth_call", [{ to: to, data: data }, "latest"]); }
  function w(x) { var h = typeof x === "bigint" ? x.toString(16) : /^0x/i.test(String(x)) ? String(x).slice(2) : BigInt(x).toString(16); return h.toLowerCase().padStart(64, "0"); }
  function U(hex, i) { i = i || 0; var s = (hex || "0x").slice(2 + i * 64, 2 + (i + 1) * 64); return s ? BigInt("0x" + s) : 0n; }
  var MAXU = (1n << 256n) - 1n;
  function raw(v, dec) { var s = String(v || "0").replace(",", ".").split("."), f = (s[1] || "").slice(0, dec).padEnd(dec, "0"); return BigInt((s[0] || "0") + f); }

  /* ---------- Aave v3: mercados ---------- */
  /* Datos públicos de mercado a través de la caché del worker de Kosmara (al instante); si falla, directo al protocolo */
  var KZC = "https://kosmara-points.kosmarafi.workers.dev/cache";
  async function cres(u, b) {
    try { var r = await fetch(KZC, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ u: u, b: b == null ? null : b }) }); if (r.ok) { var t = await r.json(); return { ok: true, status: 200, json: async function () { return t; } }; } } catch (e) {}
    return fetch(u, b == null ? { headers: { accept: "application/json" } } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  }
  async function gqlC(q, v) { var r = await cres(AAVE, { query: q, variables: v }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function g4C(q, v) { var r = await cres(V4, { query: q, variables: v }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave V4: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function gql(q, v) { var r = await fetch(AAVE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  var MK = null, MKT = 0;
  function sub(name, c) { var x = /^AaveV3(?:Ethereum|Base|Arbitrum|Optimism|BNB|Polygon|Avalanche|Gnosis|Linea|Scroll|Sonic|ZkSync|Plasma|Ink|Mantle|Soneium|Monad|Celo|Metis|XLayer)?(.*)$/.exec(name || ""); return x && x[1] ? x[1] : ""; }
  async function markets(force) {
    if (MK && !force && Date.now() - MKT < 120000) return MK;
    var Q = "query($c:[ChainId!]!){markets(request:{chainIds:$c}){name address chain{chainId} reserves(request:{reserveType:BORROW}){underlyingToken{symbol address decimals imageUrl} acceptsNative{symbol} usdExchangeRate isFrozen isPaused borrowInfo{apy{value} availableLiquidity{usd} borrowingState borrowCapReached} supplyInfo{apy{value} maxLTV{value} liquidationThreshold{value} canBeCollateral supplyCapReached TOT}}}}", d;
    try { d = await gqlC(Q.replace("TOT", "total{value}"), { c: IDS }); } catch (e) { d = await gql(Q.replace(" TOT", ""), { c: IDS }); }
    MK = (d.markets || []).map(function (m) {
      var c = m.chain.chainId, s = sub(m.name, c);
      return { chain: c, cn: (CHX[c] && CHX[c].n) || String(c), name: "Aave v3" + (s ? " · " + s : ""), sub: s, pool: m.address,
        R: (m.reserves || []).map(function (r) {
          var t = r.underlyingToken || {}, b = r.borrowInfo || {}, s2 = r.supplyInfo || {};
          return { sym: t.symbol, asset: t.address, dec: t.decimals, img: t.imageUrl || "", px: +r.usdExchangeRate || 0, nat: r.acceptsNative ? r.acceptsNative.symbol : "",
            bApy: b.apy ? +b.apy.value * 100 : null, sApy: s2.apy ? +s2.apy.value * 100 : 0, ltv: s2.maxLTV ? +s2.maxLTV.value : 0, lt: s2.liquidationThreshold ? +s2.liquidationThreshold.value : 0,
            canCol: !!s2.canBeCollateral && !(s2.maxLTV && +s2.maxLTV.value === 0) && !r.isFrozen && !r.isPaused && !s2.supplyCapReached,
            canBor: b.borrowingState === "ENABLED" && !b.borrowCapReached && !r.isFrozen && !r.isPaused, liq: b.availableLiquidity ? +b.availableLiquidity.usd : 0, tvl: s2.total ? +s2.total.value * (+r.usdExchangeRate || 0) : null };
        }) };
    }).filter(function (m) { return m.R.length; });
    var EX = await Promise.allSettled([v4Markets(), forkMarkets()]);
    EX.forEach(function (r) { if (r.status === "fulfilled") MK = MK.concat(r.value); });
    /* Compound con base no-dólar (p. ej. WETH): sus precios vienen en unidades de la base; se pasan a dólares con el precio de ese token en otro mercado de la misma red */
    MK.forEach(function (m) { if (m.kind !== "comet" || /USD|DAI/i.test(m.R[0].sym)) return; var b = m.R[0], px = 0;
      MK.some(function (o) { if (o === m || o.chain !== m.chain || o.kind === "comet") return false; var r = o.R.filter(function (y) { return String(y.asset).toLowerCase() === String(b.asset).toLowerCase() && y.px > 0; })[0]; if (r) { px = r.px; return true; } return false; });
      if (!px) { m.R.forEach(function (r) { r.canBor = false; r.canCol = false; }); return; }
      m.R.forEach(function (r) { r.px *= px; r.liq *= px; if (r.tvl) r.tvl *= px; }); });
    MKT = Date.now(); return MK;
  }
  /* ---------- Aave V4 (hub y spokes): mercados por spoke, posiciones y operaciones directas en el spoke ---------- */
  var V4 = "https://api.v4.aave.com/graphql", V4C = null, H7 = "7" + "f".repeat(63);
  async function g4(q, v) { var r = await fetch(V4, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave V4: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function v4Chains() { if (!V4C) { try { V4C = ((await g4C("{chains(request:{query:{filter:ALL}}){chainId isTestnet}}")).chains || []).filter(function (c) { return !c.isTestnet && CHX[c.chainId]; }).map(function (c) { return c.chainId; }); } catch (e) { V4C = [1, 8453, 43114]; } } return V4C; }
  async function v4Markets() {
    var C = await v4Chains(), d = await g4C("query($r:ReservesRequest!){reserves(request:$r){onChainId canBorrow canUseAsCollateral chain{chainId} spoke{displayName address} asset{underlying{address info{symbol decimals icon}}} settings{collateralFactor{normalized}} summary{borrowApy{normalized} supplyApy{normalized} borrowable{amount{value} exchange{value}} supplied{amount{value} exchange{value}}} status{paused frozen active}}}", { r: { query: { chainIds: C } } }), by = {};
    (d.reserves || []).forEach(function (r) {
      var c = r.chain.chainId, k = c + ":" + r.spoke.address, u = r.asset.underlying, i = u.info || {}, sm = r.summary, ok = r.status.active && !r.status.paused && !r.status.frozen, cf = (+r.settings.collateralFactor.normalized || 0) / 100;
      var px = (+sm.supplied.amount.value > 0 ? +sm.supplied.exchange.value / +sm.supplied.amount.value : 0) || (+sm.borrowable.amount.value > 0 ? +sm.borrowable.exchange.value / +sm.borrowable.amount.value : 0);
      if (!by[k]) by[k] = { v4: true, chain: c, cn: CHX[c].n, name: "Aave V4 · " + (r.spoke.displayName || ""), sub: "V4 · " + (r.spoke.displayName || ""), pool: r.spoke.address, R: [] };
      by[k].R.push({ sym: i.symbol, asset: u.address, dec: i.decimals, img: i.icon || "", px: px, nat: i.symbol === "WETH" && CHX[c].nat === "ETH" ? "ETH" : i.symbol === "WAVAX" ? "AVAX" : "", rid: r.onChainId, bApy: +sm.borrowApy.normalized, sApy: sm.supplyApy ? +sm.supplyApy.normalized || 0 : 0, ltv: cf, lt: cf,
        canCol: !!r.canUseAsCollateral && cf > 0 && ok, canBor: !!r.canBorrow && ok, liq: +sm.borrowable.exchange.value || 0, tvl: +sm.supplied.exchange.value || null });
    });
    return Object.keys(by).map(function (k) { return by[k]; }).filter(function (m) { return m.R.some(function (r) { return r.canBor; }); });
  }
  async function v4Positions(user) {
    var C = await v4Chains(), rq = { r: { query: { userChains: { user: user, chainIds: C } } } };
    var R = await Promise.all([
      g4("query($r:UserSuppliesRequest!){userSupplies(request:$r){reserve{onChainId chain{chainId} spoke{displayName address}} balance{amount{value} exchange{value} token{address info{symbol decimals}}} isCollateral}}", rq),
      g4("query($r:UserBorrowsRequest!){userBorrows(request:$r){reserve{onChainId chain{chainId} spoke{displayName address} summary{borrowApy{normalized}}} debt{amount{value} exchange{value} token{address info{symbol decimals}}}}}", rq),
      g4("query($r:UserPositionsRequest!){userPositions(request:$r){spoke{address chain{chainId}} totalCollateral{current{value}} totalDebt{current{value}} healthFactor{current}}}", { r: { user: user, filter: { chainIds: C } } }).catch(function () { return {}; })]);
    var by = {}, g = function (x) { var c = x.reserve.chain.chainId, k = c + ":" + String(x.reserve.spoke.address).toLowerCase(); if (!by[k]) by[k] = { v4: true, chain: c, pool: x.reserve.spoke.address, name: "Aave V4 · " + (x.reserve.spoke.displayName || ""), cn: (CHX[c] && CHX[c].n) || String(c), col: [], debt: [] }; return by[k]; };
    (R[0].userSupplies || []).forEach(function (x) { var b = x.balance, i = b.token.info || {}; if (+b.amount.value > 0) g(x).col.push({ sym: i.symbol, asset: b.token.address, dec: i.decimals, amt: +b.amount.value, usd: +b.exchange.value, isCol: !!x.isCollateral, rid: x.reserve.onChainId }); });
    (R[1].userBorrows || []).forEach(function (x) { var b = x.debt, i = b.token.info || {}; if (+b.amount.value > 0) g(x).debt.push({ sym: i.symbol, asset: b.token.address, dec: i.decimals, amt: +b.amount.value, usd: +b.exchange.value, apy: +x.reserve.summary.borrowApy.normalized, rid: x.reserve.onChainId }); });
    var P = {}; (R[2].userPositions || []).forEach(function (p) { P[p.spoke.chain.chainId + ":" + String(p.spoke.address).toLowerCase()] = p; });
    return Object.keys(by).map(function (k) { var x = by[k], p = P[k]; x.acc = accOf(x, p); return x; }).filter(function (x) { return x.debt.length; });
  }
  function accOf(x, p) {
    var col = p ? +p.totalCollateral.current.value : x.col.filter(function (c) { return c.isCol; }).reduce(function (a, c) { return a + c.usd; }, 0), debt = p ? +p.totalDebt.current.value : x.debt.reduce(function (a, c) { return a + c.usd; }, 0), hf = p && p.healthFactor && p.healthFactor.current != null ? +p.healthFactor.current : null;
    var m = market(x.chain, x.pool), lt = 0;
    if (hf != null && debt > 0 && col > 0) lt = hf * debt / col; else if (m && col > 0) { var t = 0; x.col.forEach(function (c) { var r = m.R.filter(function (y) { return String(y.asset).toLowerCase() === String(c.asset).toLowerCase(); })[0]; if (r && c.isCol) t += c.usd * r.lt; }); lt = t / col; }
    return { col: col, debt: debt, lt: lt, ltv: lt, avail: Math.max(0, col * lt - debt), hf: hf != null ? hf : debt > 0 ? col * lt / debt : Infinity };
  }
  async function account4(c, spoke, user) { var L = await v4Positions(user).catch(function () { return []; }), x = L.filter(function (g) { return g.chain === c && String(g.pool).toLowerCase() === String(spoke).toLowerCase(); })[0]; return x ? x.acc : { col: 0, debt: 0, avail: 0, lt: 0, ltv: 0, hf: Infinity }; }
  function supply4(spoke, rid, amt, user) { return { to: spoke, data: "0x852a56a5" + w(rid) + w(amt) + w(user), lbl: "Depositar garantía" }; }
  function setCol4(spoke, rid, user) { return { to: spoke, data: "0x9e35c533" + w(rid) + w(1) + w(user), lbl: "Usar como garantía" }; }
  function borrow4(spoke, rid, amt, user) { return { to: spoke, data: "0xd6bda0c0" + w(rid) + w(amt) + w(user), lbl: "Pedir préstamo" }; }
  function repay4(spoke, rid, amt, user) { return { to: spoke, data: "0xb1e8f8ef" + w(rid) + (amt === "max" ? w(MAXU) : w(amt)) + w(user), lbl: "Devolver" }; }
  function withdraw4(spoke, rid, amt, user) { return { to: spoke, data: "0x0ad58d2f" + w(rid) + (amt === "max" ? H7 : w(amt)) + w(user), lbl: "Retirar garantía" }; }
  function market(c, pool, key) { pool = String(pool).toLowerCase(); return (MK || []).filter(function (m) { return m.chain === c && String(m.pool).toLowerCase() === pool && (!key || m.key === key); })[0]; }

  /* ---------- Cuenta del usuario en un mercado (on-chain) ---------- */
  async function account(c, pool, user) {
    var h = await call(c, pool, "0xbf92857c" + w(user));
    var hf = U(h, 5);
    return { col: Number(U(h, 0)) / 1e8, debt: Number(U(h, 1)) / 1e8, avail: Number(U(h, 2)) / 1e8, lt: Number(U(h, 3)) / 1e4, ltv: Number(U(h, 4)) / 1e4, hf: hf >= MAXU / 2n ? Infinity : Number(hf) / 1e18 };
  }
  /* Depósitos y deudas del usuario en todos los mercados (API de Aave) */
  async function userPositions(user) {
    var M = await markets(), mk = M.filter(function (m) { return !m.kind && !m.v4; }).map(function (m) { return { address: m.pool, chainId: m.chain }; });
    var R = await Promise.all([
      gql("query($r:UserSuppliesRequest!){userSupplies(request:$r){market{address chain{chainId}} currency{symbol address decimals} balance{amount{value} usd} isCollateral}}", { r: { markets: mk, user: user } }).catch(function () { return { userSupplies: [] }; }),
      gql("query($r:UserBorrowsRequest!){userBorrows(request:$r){market{address chain{chainId}} currency{symbol address decimals} debt{amount{value} usd} apy{value}}}", { r: { markets: mk, user: user } })
    ]);
    var by = {};
    var key = function (x) { return x.market.chain.chainId + ":" + String(x.market.address).toLowerCase(); };
    var g = function (x) { var k = key(x); if (!by[k]) { var m = market(x.market.chain.chainId, x.market.address) || {}; by[k] = { chain: x.market.chain.chainId, pool: x.market.address, name: m.name || "Aave v3", cn: m.cn || "", col: [], debt: [] }; } return by[k]; };
    (R[0].userSupplies || []).forEach(function (x) { if (+x.balance.amount.value > 0) g(x).col.push({ sym: x.currency.symbol, asset: x.currency.address, dec: x.currency.decimals, amt: +x.balance.amount.value, usd: +x.balance.usd, isCol: x.isCollateral !== false }); });
    (R[1].userBorrows || []).forEach(function (x) { if (+x.debt.amount.value > 0) g(x).debt.push({ sym: x.currency.symbol, asset: x.currency.address, dec: x.currency.decimals, amt: +x.debt.amount.value, usd: +x.debt.usd, apy: +x.apy.value * 100 }); });
    var L = Object.keys(by).map(function (k) { return by[k]; }).filter(function (g) { return g.debt.length; });
    await Promise.all(L.map(async function (g) { try { g.acc = await account(g.chain, g.pool, user); } catch (e) {} }));
    try { L = L.concat(await v4Positions(user)); } catch (e) {}
    try { L = L.concat(await forkPositions(user)); } catch (e) {}
    return L;
  }

  /* ---------- Saldos y permisos ---------- */
  async function balance(c, token, user) { if (!token) return BigInt(await rpc(c, "eth_getBalance", [user, "latest"])); return U(await call(c, token, "0x70a08231" + w(user))); }
  async function allowance(c, token, owner, sp) { return U(await call(c, token, "0xdd62ed3e" + w(owner) + w(sp))); }

  /* ---------- Operaciones (datos de cada transacción) ---------- */
  function approveTx(token, sp, amt) { return { to: token, data: "0x095ea7b3" + w(sp) + w(amt), lbl: "Permiso" }; }
  function wrapTx(weth, amt) { return { to: weth, data: "0xd0e30db0", value: "0x" + amt.toString(16), lbl: "Convertir a W" }; }
  function supplyTx(pool, asset, amt, user) { return { to: pool, data: "0x617ba037" + w(asset) + w(amt) + w(user) + w(0), lbl: "Depositar garantía" }; }
  function borrowTx(pool, asset, amt, user) { return { to: pool, data: "0xa415bcad" + w(asset) + w(amt) + w(2) + w(0) + w(user), lbl: "Pedir préstamo" }; }
  function repayTx(pool, asset, amt, user) { return { to: pool, data: "0x573ade81" + w(asset) + w(amt) + w(2) + w(user), lbl: "Devolver" }; }
  function withdrawTx(pool, asset, amt, to) { return { to: pool, data: "0x69328dec" + w(asset) + w(amt) + w(to), lbl: "Retirar garantía" }; }
  async function needApprove(c, token, user, sp, amt) { var a = await allowance(c, token, user, sp); return a >= amt ? [] : [approveTx(token, sp, amt)]; }

  /* ---------- Más protocolos de préstamo EVM, todos desde Kosmara: Spark (fork de Aave v3), Compound v3 y Morpho ---------- */
  /* Varias lecturas en una sola petición (JSON-RPC por lotes); si el nodo no lo admite, una a una */
  async function multi(c, L, cc) {
    if (!L.length) return [];
    var RL = (CHX[c] && CHX[c].rpc) || [];
    for (var i = 0; i < RL.length; i++) {
      try {
        var out = new Array(L.length);
        for (var s = 0; s < L.length; s += 60) {
          var part = L.slice(s, s + 60), body = part.map(function (q, k) { return { jsonrpc: "2.0", id: s + k, method: "eth_call", params: [{ to: q[0], data: q[1] }, "latest"] }; });
          var r = cc ? await cres(RL[i], body) : await fetch(RL[i], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }), j = await r.json();
          if (!Array.isArray(j)) throw new Error("sin lotes");
          j.forEach(function (x) { out[x.id] = x.error ? null : x.result; });
        }
        return out;
      } catch (e) {}
    }
    return Promise.all(L.map(function (q) { return call(c, q[0], q[1]).catch(function () { return null; }); }));
  }
  function A(hex, i) { var s = (hex || "0x").slice(2 + (i || 0) * 64, 2 + ((i || 0) + 1) * 64); return s ? "0x" + s.slice(24) : ""; }
  function S(hex) { try { var h = (hex || "0x").slice(2); if (h.length === 64) { var b = h.replace(/(00)+$/, ""); return decodeURIComponent(b.replace(/(..)/g, "%$1")); } var n = parseInt(h.slice(64, 128), 16), d = h.slice(128, 128 + n * 2); return decodeURIComponent(d.replace(/(..)/g, "%$1")); } catch (e) { return "?"; } }
  function apy(aprRay) { var r = Number(aprRay) / 1e27; return (Math.pow(1 + r / 31536000, 31536000) - 1) * 100; }
  var NATW = { WETH: "ETH", WBNB: "BNB", WAVAX: "AVAX", WPOL: "POL", WMATIC: "POL" };
  var FK = { spark: [{ c: 1, pool: "0xC13e21B648A5Ee794902342038FF3aDAB66BE987", n: "Spark" }],
    comet: [
      { c: 1, pool: "0xc3d688B66703497DAA19211EEdff47f25384cdc3" }, { c: 1, pool: "0xA17581A9E3356d9A858b789D68B4d866e593aE94" }, { c: 1, pool: "0x3Afdc9BCA9213A35503b077a6072F3D0d5AB0840" },
      { c: 8453, pool: "0xb125E6687d4313864e53df431d5425969c15Eb2F" }, { c: 8453, pool: "0x46e6b214b524310239732D51387075E0e70970bf" },
      { c: 42161, pool: "0x9c4ec768c28520B50860ea7a15bd7213a9fF58bf" }, { c: 42161, pool: "0xd98Be00b5D27fc98112BdE293e487f8D4cA57d07" },
      { c: 10, pool: "0x2e44e174f7D53F0212823acC11C01A11d58c5bCB" }, { c: 137, pool: "0xF25212E676D1F7F89Cd72fFEe66158f541246445" }],
    morpho: { 1: "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb", 8453: "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb" } };
  /* Spark: mismo contrato que Aave v3; los datos se leen de su PoolDataProvider y su oráculo */
  async function sparkMarket(x) {
    var c = x.c, ap = A(await call(c, x.pool, "0x0542975c")), dp = A(await call(c, ap, "0xe860accb")), or = A(await call(c, ap, "0xfca513a8"));
    var lh = (await call(c, x.pool, "0xd1946dbc")).slice(2), n = parseInt(lh.slice(64, 128), 16), as = [];
    for (var i = 0; i < n; i++) as.push("0x" + lh.slice(128 + i * 64 + 24, 128 + (i + 1) * 64));
    var Q = []; as.forEach(function (a) { Q.push([dp, "0x3e150141" + w(a)], [dp, "0x35ea6a75" + w(a)], [or, "0xb3596f07" + w(a)], [a, "0x95d89b41"]); });
    var V = await multi(c, Q, 1), R = [];
    as.forEach(function (a, i) {
      var cf = V[i * 4], rd = V[i * 4 + 1], p = V[i * 4 + 2], sy = S(V[i * 4 + 3]); if (!cf || !rd) return;
      var dec = Number(U(cf, 0)), ltv = Number(U(cf, 1)) / 1e4, lt = Number(U(cf, 2)) / 1e4, colOn = U(cf, 5) > 0n, borOn = U(cf, 6) > 0n, act = U(cf, 8) > 0n, frz = U(cf, 9) > 0n, px = Number(U(p, 0)) / 1e8;
      var tot = Number(U(rd, 2)) / Math.pow(10, dec), deb = Number(U(rd, 4)) / Math.pow(10, dec);
      R.push({ sym: sy, asset: a, dec: dec, img: "", px: px, nat: NATW[sy] || "", bApy: apy(U(rd, 6)), sApy: apy(U(rd, 5)), ltv: ltv, lt: lt, canCol: colOn && ltv > 0 && act && !frz, canBor: borOn && act && !frz && U(rd, 6) > 0n, liq: Math.max(0, tot - deb) * px, tvl: tot * px });
    });
    return { pf: "Spark", pr: "Spark", kind: "spark", chain: c, cn: CHX[c].n, name: x.n, sub: "", pool: x.pool, dp: dp, R: R };
  }
  /* Compound v3 (Comet): un token para pedir (base) y varias garantías por mercado */
  async function cometMarket(x) {
    var c = x.c, P = x.pool, V = await multi(c, [[P, "0xc55dae63"], [P, "0xa46fe83b"], [P, "0x7eb71131"], [P, "0xe7dad6bd"], [P, "0x18160ddd"], [P, "0x8285ef40"], [P, "0x70f3c4b1"]], 1);
    var base = A(V[0]), na = Number(U(V[1])), ut = U(V[2]), bpf = A(V[3]), ts = U(V[4]), tb = U(V[5]);
    var Q = [[P, "0x9fa83b5a" + w(ut)], [P, "0x41976e09" + w(bpf)], [base, "0x95d89b41"], [base, "0x313ce567"]];
    for (var i = 0; i < na; i++) Q.push([P, "0xc8c7fe6b" + w(i)]);
    var W1 = await multi(c, Q, 1), rate = Number(U(W1[0])) / 1e18, bpx = Number(U(W1[1])) / 1e8, bsy = S(W1[2]), bdec = Number(U(W1[3])), info = W1.slice(4).filter(Boolean);
    var Q2 = []; info.forEach(function (h) { var a = A(h, 1), pf = A(h, 2); Q2.push([P, "0x41976e09" + w(pf)], [a, "0x95d89b41"], [a, "0x313ce567"], [P, "0x59e017bd" + w(a)]); });
    var W2 = await multi(c, Q2, 1), R = [];
    var tsU = Number(ts) / Math.pow(10, bdec), tbU = Number(tb) / Math.pow(10, bdec);
    R.push({ sym: bsy, asset: base, dec: bdec, img: "", px: bpx, nat: "", bApy: (Math.exp(rate * 31536000) - 1) * 100, sApy: 0, ltv: 0, lt: 0, canCol: false, canBor: !(U(V[6]) > 0n), liq: Math.max(0, tsU - tbU) * bpx, tvl: tsU * bpx, base: true });
    info.forEach(function (h, k) {
      var a = A(h, 1), px = Number(U(W2[k * 4])) / 1e8, sy = S(W2[k * 4 + 1]), dec = Number(U(W2[k * 4 + 2])), bcf = Number(U(h, 4)) / 1e18, lcf = Number(U(h, 5)) / 1e18, cap = U(h, 7), tot = U(W2[k * 4 + 3], 0);
      R.push({ sym: sy, asset: a, dec: dec, img: "", px: px, nat: NATW[sy] || "", bApy: null, sApy: 0, ltv: bcf, lt: lcf, canCol: bcf > 0 && tot < cap, canBor: false, liq: 0, tvl: Number(tot) / Math.pow(10, dec) * px });
    });
    return { pf: "Compound", pr: "Compound", kind: "comet", chain: c, cn: CHX[c].n, name: "Compound v3 · " + bsy, sub: bsy, pool: P, R: R };
  }
  /* Morpho: mercados aislados (un token para pedir y una garantía); lista de su API y parámetros leídos de la cadena */
  async function morphoMarkets() {
    var q = "{markets(first:200,where:{chainId_in:[1,8453],listed:true},orderBy:BorrowAssetsUsd,orderDirection:Desc){items{marketId lltv loanAsset{address symbol decimals PX logoURI} collateralAsset{address symbol decimals PX logoURI} state{borrowApy liquidityAssetsUsd supplyAssetsUsd} morphoBlue{chain{id}}}}}";
    var j = null, r = null, PXs = ["priceUsd", "price{usd}", "price"];
    for (var t = 0; t < PXs.length; t++) { r = await cres("https://blue-api.morpho.org/graphql", { query: q.split("PX").join(PXs[t]) }); j = await r.json(); if (!j.errors && j.data) break; }
    if (j.errors || !j.data) throw new Error("Morpho: " + JSON.stringify(j.errors || r.status).slice(0, 160));
    var pu = function (a) { var v = a.priceUsd != null ? a.priceUsd : a.price; if (v && typeof v === "object") v = v.usd; a.priceUsd = +v || 0; return a; };
    ((j.data.markets || {}).items || []).forEach(function (m) { if (m.loanAsset) pu(m.loanAsset); if (m.collateralAsset) pu(m.collateralAsset); });
    var L = ((j.data.markets || {}).items || []).filter(function (m) { return m.collateralAsset && m.loanAsset && m.state && +m.state.liquidityAssetsUsd >= 10000 && m.loanAsset.priceUsd && m.collateralAsset.priceUsd; }).filter(function (m, i) { return i < 80 || (lfam(m.collateralAsset.symbol) === lfam(m.loanAsset.symbol) && +m.state.liquidityAssetsUsd >= 50000); });
    var by = {}; L.forEach(function (m) { var c = m.morphoBlue.chain.id; (by[c] = by[c] || []).push(m); });
    var out = [];
    await Promise.all(Object.keys(by).map(async function (k) {
      var c = +k, MO = FK.morpho[c], ms = by[k], V = await multi(c, ms.map(function (m) { return [MO, "0x2c3c9157" + w(m.marketId)]; }), 1);
      ms.forEach(function (m, i) {
        var h = V[i]; if (!h || h.length < 2 + 64 * 5) return;
        var mp = [A(h, 0), A(h, 1), A(h, 2), A(h, 3), U(h, 4)], la = m.loanAsset, ca = m.collateralAsset, lltv = Number(mp[4]) / 1e18;
        out.push({ pf: "Morpho", pr: "Morpho", kind: "morpho", chain: c, cn: CHX[c].n, name: "Morpho · " + ca.symbol + "/" + la.symbol, sub: Math.round(lltv * 1000) / 10 + " %", pool: MO, key: m.marketId, mp: mp,
          R: [{ sym: la.symbol, asset: la.address, dec: la.decimals, img: la.logoURI || "", px: +la.priceUsd, nat: "", bApy: +m.state.borrowApy * 100, ltv: 0, lt: 0, canCol: false, canBor: true, liq: +m.state.liquidityAssetsUsd, tvl: +m.state.supplyAssetsUsd || null },
            { sym: ca.symbol, asset: ca.address, dec: ca.decimals, img: ca.logoURI || "", px: +ca.priceUsd, nat: NATW[ca.symbol] || "", bApy: null, ltv: lltv * 0.96, lt: lltv, canCol: true, canBor: false, liq: 0, tvl: null }] });
      });
    }));
    return out;
  }
  async function forkMarkets() {
    var J = [].concat(FK.spark.map(function (x) { return sparkMarket(x); }), FK.comet.map(function (x) { return cometMarket(x); }), [morphoMarkets()]);
    var R = await Promise.allSettled(J), out = [];
    R.forEach(function (r) { if (r.status === "fulfilled") out = out.concat(r.value); else FKE.push(String(r.reason && r.reason.message || r.reason).slice(0, 120)); });
    return out.filter(function (m) { return m.R && m.R.some(function (r) { return r.canBor; }); });
  }
  var FKE = [];
  function mpEnc(mp) { return w(mp[0]) + w(mp[1]) + w(mp[2]) + w(mp[3]) + w(mp[4]); }
  function mShares(h) { return { col: U(h, 2), bsh: U(h, 1) }; }
  async function morphoDebt(m, user) {
    var V = await multi(m.chain, [[m.pool, "0x93c52062" + w(m.key) + w(user)], [m.pool, "0x5c60e39a" + w(m.key)]]), p = mShares(V[0]), tba = U(V[1], 2), tbs = U(V[1], 3);
    var debt = p.bsh > 0n ? (p.bsh * (tba + 1n) + (tbs + 1000000n) - 1n) / (tbs + 1000000n) : 0n;
    return { col: p.col, bsh: p.bsh, debt: debt };
  }
  /* Posiciones abiertas del usuario en Spark, Compound y Morpho (leídas de la cadena) */
  async function forkPositions(user, only) {
    var M = only || (MK || []).filter(function (m) { return m.kind === "spark" || m.kind === "comet" || m.kind === "morpho"; }), out = [];
    await Promise.all(M.map(async function (m) {
      try {
        var g = { kind: m.kind, chain: m.chain, pool: m.pool, key: m.key, name: m.name, cn: m.cn, col: [], debt: [] }, c = m.chain, u = String(user);
        if (m.kind === "spark") {
          var V = await multi(c, m.R.map(function (r) { return [m.dp, "0x28dd2d01" + w(r.asset) + w(u)]; }));
          m.R.forEach(function (r, i) { var h = V[i]; if (!h) return; var a = Number(U(h, 0)) / Math.pow(10, r.dec), d = Number(U(h, 2)) / Math.pow(10, r.dec);
            if (a > 0) g.col.push({ sym: r.sym, asset: r.asset, dec: r.dec, amt: a, usd: a * r.px, isCol: U(h, 8) > 0n });
            if (d > 0) g.debt.push({ sym: r.sym, asset: r.asset, dec: r.dec, amt: d, usd: d * r.px, apy: r.bApy }); });
          if (g.debt.length) g.acc = await account(c, m.pool, u);
        } else if (m.kind === "comet") {
          var b = m.R[0], Q = [[m.pool, "0x374c49b4" + w(u)]].concat(m.R.slice(1).map(function (r) { return [m.pool, "0x5c2549ee" + w(u) + w(r.asset)]; })), V2 = await multi(c, Q);
          var d2 = Number(U(V2[0])) / Math.pow(10, b.dec); if (d2 > 0) g.debt.push({ sym: b.sym, asset: b.asset, dec: b.dec, amt: d2, usd: d2 * b.px, apy: b.bApy });
          m.R.slice(1).forEach(function (r, i) { var rw = U(V2[i + 1]), a = Number(rw) / Math.pow(10, r.dec); if (a > 0) g.col.push({ sym: r.sym, asset: r.asset, dec: r.dec, amt: a, usd: a * r.px, isCol: true, raw: rw }); });
        } else {
          var P = await morphoDebt(m, u), lr = m.R[0], cr = m.R[1];
          if (P.debt > 0n) { var d3 = Number(P.debt) / Math.pow(10, lr.dec); g.debt.push({ sym: lr.sym, asset: lr.asset, dec: lr.dec, amt: d3, usd: d3 * lr.px, apy: lr.bApy }); }
          if (P.col > 0n) { var a3 = Number(P.col) / Math.pow(10, cr.dec); g.col.push({ sym: cr.sym, asset: cr.asset, dec: cr.dec, amt: a3, usd: a3 * cr.px, isCol: true, raw: P.col }); }
        }
        if (!g.debt.length && !g.col.length) return;
        if (!g.acc) g.acc = accCalc(m, g);
        if (g.debt.length || only) out.push(g);
      } catch (e) {}
    }));
    return out;
  }
  function accCalc(m, g) {
    var col = 0, lt = 0, lv = 0, debt = g.debt.reduce(function (a, d) { return a + d.usd; }, 0);
    g.col.forEach(function (x) { var r = m.R.filter(function (y) { return String(y.asset).toLowerCase() === String(x.asset).toLowerCase(); })[0]; if (!r || !x.isCol) return; col += x.usd; lt += x.usd * r.lt; lv += x.usd * r.ltv; });
    return { col: col, debt: debt, lt: col ? lt / col : 0, ltv: col ? lv / col : 0, avail: Math.max(0, lv - debt), hf: debt > 0 ? lt / debt : Infinity };
  }
  /* Cuenta del usuario en cualquier mercado */
  async function acct(m, user, g) {
    if (m.v4) return (g && g.acc) || account4(m.chain, m.pool, user);
    if (!m.kind || m.kind === "spark") return account(m.chain, m.pool, user);
    var L = await forkPositionsOne(m, user); return L ? L.acc : { col: 0, debt: 0, avail: 0, lt: 0, ltv: 0, hf: Infinity };
  }
  async function forkPositionsOne(m, user) { var L = await forkPositions(user, [m]); return L[0] || null; }
  /* Operaciones de cada protocolo (lista de transacciones; Kosmara las agrupa en una firma si la wallet lo admite) */
  function spender(m) { return m.pool; }
  async function opSupply(m, r, amt, u) {
    if (m.v4) return [supply4(m.pool, r.rid, amt, u), setCol4(m.pool, r.rid, u)];
    if (m.kind === "comet") return [{ to: m.pool, data: "0xf2b9fdb8" + w(r.asset) + w(amt), lbl: "Depositar garantía" }];
    if (m.kind === "morpho") return [{ to: m.pool, data: "0x238d6579" + mpEnc(m.mp) + w(amt) + w(u) + w(0x100) + w(0), lbl: "Depositar garantía" }];
    return [supplyTx(m.pool, r.asset, amt, u)];
  }
  async function opBorrow(m, r, amt, u) {
    if (m.v4) return [borrow4(m.pool, r.rid, amt, u)];
    if (m.kind === "comet") return [{ to: m.pool, data: "0xf3fef3a3" + w(r.asset) + w(amt), lbl: "Pedir préstamo" }];
    if (m.kind === "morpho") return [{ to: m.pool, data: "0x50d8cd4b" + mpEnc(m.mp) + w(amt) + w(0) + w(u) + w(u), lbl: "Pedir préstamo" }];
    return [borrowTx(m.pool, r.asset, amt, u)];
  }
  async function opRepay(m, r, amt, u) {
    if (m.v4) return [repay4(m.pool, r.rid, amt, u)];
    if (m.kind === "comet") return [{ to: m.pool, data: "0xf2b9fdb8" + w(r.asset) + w(amt === "max" ? MAXU : amt), lbl: "Devolver" }];
    if (m.kind === "morpho") { var sh = 0n, as = amt; if (amt === "max") { sh = (await morphoDebt(m, u)).bsh; as = 0n; } return [{ to: m.pool, data: "0x20b76e81" + mpEnc(m.mp) + w(as) + w(sh) + w(u) + w(0x120) + w(0), lbl: "Devolver" }]; }
    return [repayTx(m.pool, r.asset, amt === "max" ? MAXU : amt, u)];
  }
  async function opWithdraw(m, r, amt, u) {
    if (m.v4) return [withdraw4(m.pool, r.rid, amt, u)];
    if (m.kind === "comet") { if (amt === "max") amt = U(await call(m.chain, m.pool, "0x5c2549ee" + w(u) + w(r.asset))); return [{ to: m.pool, data: "0xf3fef3a3" + w(r.asset) + w(amt), lbl: "Retirar garantía" }]; }
    if (m.kind === "morpho") { if (amt === "max") amt = (await morphoDebt(m, u)).col; return [{ to: m.pool, data: "0x8720316d" + mpEnc(m.mp) + w(amt) + w(u) + w(u), lbl: "Retirar garantía" }]; }
    return [withdrawTx(m.pool, r.asset, amt === "max" ? MAXU : amt, u)];
  }

  /* ---------- Comparador: otros protocolos ---------- */
  var KMC = { at: 0, L: [] }, JLC = { at: 0, L: [] }, MOC = { at: 0, L: [] };
  async function kamino() {
    if (Date.now() - KMC.at < 300000 && KMC.L.length) return KMC.L;
    var B = "https://api.kamino.finance", mk = await (await cres(B + "/v2/kamino-market")).json(), out = [];
    mk = (mk || []).filter(function (m) { return m.isVisibleInUi !== false; }).slice(0, 10);
    await Promise.all(mk.map(async function (m) {
      try { var R = await (await cres(B + "/kamino-market/" + m.lendingMarket + "/reserves/metrics")).json();
        /* Un mismo token puede tener varias reservas en un mercado: nos quedamos con la de más depósitos */
        var best = {};
        (R || []).forEach(function (r) { var t = +r.totalSupplyUsd || 0, k = r.liquidityTokenMint; if (!best[k] || t > (+best[k].totalSupplyUsd || 0)) best[k] = r; });
        Object.keys(best).forEach(function (k) { var r = best[k], ts = +r.totalSupply || 0, tu = +r.totalSupplyUsd || 0;
          out.push({ mk: m.name, market: m.lendingMarket, reserve: r.reserve, sym: r.liquidityToken, mint: r.liquidityTokenMint, bApy: +r.borrowApy * 100, sApy: +r.supplyApy * 100, ltv: +r.maxLtv, px: ts > 0 ? tu / ts : 0, liq: tu - (+r.totalBorrowUsd || 0), tvl: tu || null }); }); } catch (e) {}
    }));
    KMC = { at: Date.now(), L: out }; return out;
  }
  /* Reservas de un mercado de Kamino (para gestionar préstamos de cualquier mercado) */
  var KMR = {};
  async function kamReserves(market) {
    var c = KMR[market]; if (c && Date.now() - c.at < 120000) return c.R;
    var R = await (await cres("https://api.kamino.finance/kamino-market/" + market + "/reserves/metrics")).json(), M = {};
    (R || []).forEach(function (r) { var ts = +r.totalSupply || 0, tu = +r.totalSupplyUsd || 0; M[r.reserve] = { reserve: r.reserve, sym: r.liquidityToken, mint: r.liquidityTokenMint, bApy: +r.borrowApy * 100, ltv: +r.maxLtv, px: ts > 0 ? tu / ts : 0, liq: tu - (+r.totalBorrowUsd || 0), tvl: tu }; });
    KMR[market] = { at: Date.now(), R: M }; return M;
  }
  async function jupLend() {
    if (Date.now() - JLC.at < 300000 && JLC.L.length) return JLC.L;
    var V = await (await cres("https://lite-api.jup.ag/lend/v1/borrow/vaults")).json();
    var pick = function (v, ks) { for (var i = 0; i < ks.length; i++) if (v[ks[i]] != null && v[ks[i]] !== "") return +v[ks[i]]; return null; };
    JLC = { at: Date.now(), L: (V || []).map(function (v) {
      var s = v.supplyToken || {}, b = v.borrowToken || {}, br = pick(v, ["borrowRate", "borrowRateLiquidity", "borrowRateVault"]);
      return { id: v.id, col: s.uiSymbol || s.symbol, bor: b.uiSymbol || b.symbol, cm: s.address, bm: b.address, ci: s.logoUrl || "", bi: b.logoUrl || "", bApy: br != null ? br / 100 : null, ltv: (+v.collateralFactor || 0) / 1000,
        lt: (+v.liquidationThreshold || 0) / 1000, cd: +s.decimals, bd: +b.decimals, cpx: +s.price || 0, bpx: +b.price || 0, stk: s.stakingApr != null ? +s.stakingApr / 100 : 0, sr: v.supplyRate != null ? +v.supplyRate / 100 : 0, type: v.type, liq: v.borrowable != null ? +v.borrowable / Math.pow(10, +b.decimals) * (+b.price || 0) : null, tvl: v.totalSupply != null ? +v.totalSupply / Math.pow(10, +s.decimals) * (+s.price || 0) : null, min: +v.minimumBorrowing || 0 };
    }) };
    return JLC.L;
  }
  async function morpho() {
    if (Date.now() - MOC.at < 300000 && MOC.L.length) return MOC.L;
    var F = "{items{marketId lltv loanAsset{symbol} collateralAsset{symbol} state{borrowApy liquidityAssetsUsd} morphoBlue{chain{id}}}}", j = null;
    var W = ["where:{listed:true},", "where:{whitelisted:true},", ""];
    for (var i = 0; i < W.length; i++) {
      var r = await cres("https://blue-api.morpho.org/graphql", { query: "{markets(first:500," + W[i] + "orderBy:BorrowAssetsUsd,orderDirection:Desc)" + F + "}" });
      j = await r.json(); if (!j.errors && j.data) break; MOC.err = JSON.stringify(j.errors || r.status).slice(0, 300);
    }
    var L = (((j.data || {}).markets || {}).items || []).filter(function (m) { return m.collateralAsset && m.loanAsset && m.state; }).map(function (m) {
      return { key: m.marketId, chain: m.morphoBlue.chain.id, col: m.collateralAsset.symbol, bor: m.loanAsset.symbol, bApy: +m.state.borrowApy * 100, ltv: Number(m.lltv) / 1e18, liq: +m.state.liquidityAssetsUsd || 0 };
    });
    MOC = { at: Date.now(), L: L }; return L;
  }

  /* ---------- Jupiter Lend (Solana): posiciones del usuario y operaciones con su API (instrucciones para firmar en la wallet) ---------- */
  var JLB = "https://lite-api.jup.ag/lend/v1/borrow/", JMAX = "-170141183460469231731687303715884105728";
  async function jlPositions(user) {
    var r = await fetch(JLB + "positions?users=" + user); if (!r.ok) throw new Error("Jupiter Lend: HTTP " + r.status);
    var L = await r.json(), V = await jupLend().catch(function () { return []; });
    return (L || []).filter(function (p) { return !p.isLiquidated && (+p.supply > 0 || +p.borrow > 0); }).map(function (p) {
      var v = V.filter(function (x) { return x.id === p.vaultId; })[0] || {}, t = p.vault || {}, s = t.supplyToken || {}, b = t.borrowToken || {};
      var cd = v.cd != null ? v.cd : +s.decimals, bd = v.bd != null ? v.bd : +b.decimals, cpx = v.cpx || +s.price || 0, bpx = v.bpx || +b.price || 0;
      var col = +p.supply / Math.pow(10, cd), debt = +p.borrow / Math.pow(10, bd), cu = col * cpx, du = debt * bpx, lt = v.lt || 0, lv = v.ltv || 0;
      return { kind: "jl", id: p.id, vaultId: p.vaultId, v: v, col: col, debt: debt, cu: cu, du: du, csym: v.col || s.uiSymbol || s.symbol, bsym: v.bor || b.uiSymbol || b.symbol,
        acc: { col: cu, debt: du, lt: lt, ltv: lv, avail: Math.max(0, cu * lv - du), hf: du > 0 ? cu * lt / du : Infinity } };
    });
  }
  async function jlOperate(signer, vaultId, positionId, col, debt) {
    var r = await fetch(JLB + "operate-instructions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signer: signer, vaultId: vaultId, positionId: positionId || 0, colAmount: String(col), debtAmount: String(debt) }) });
    var j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.instructions) throw new Error("Jupiter Lend: " + (j.error || j.message || ("HTTP " + r.status)));
    return j;
  }

  /* Transacción completa de Jupiter Lend: crea las cuentas de token que falten, envuelve/desenvuelve SOL y añade la operación.
     W = solanaWeb3; progOf(mint) -> programa de token del mint. col/debt en unidades mínimas (texto; negativos = retirar/devolver; JMAX = todo). */
  var WSOL = "So11111111111111111111111111111111111111112", TKP = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", ATP = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL", SYS = "11111111111111111111111111111111";
  function b64(u8) { var s = ""; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function u64le(n) { var d = new Uint8Array(12), v = new DataView(d.buffer); v.setUint32(0, 2, true); v.setBigUint64(4, BigInt(n), true); return d; }
  async function jlTx(W, signer, v, pid, col, debt, progOf, extra) {
    var me = new W.PublicKey(signer), ata = function (mint, prog) { return W.PublicKey.findProgramAddressSync([me.toBuffer(), new W.PublicKey(prog).toBuffer(), new W.PublicKey(mint).toBuffer()], new W.PublicKey(ATP))[0].toBase58(); };
    var mk = function (mint, prog) { var a = ata(mint, prog); return { programId: ATP, accounts: [{ pubkey: signer, isSigner: true, isWritable: true }, { pubkey: a, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: false, isWritable: false }, { pubkey: mint, isSigner: false, isWritable: false }, { pubkey: SYS, isSigner: false, isWritable: false }, { pubkey: prog, isSigner: false, isWritable: false }], data: b64(new Uint8Array([1])) }; };
    var pre = [], post = [], wrap = 0n, sol = v.cm === WSOL || v.bm === WSOL;
    var big = function (x) { return String(x) === JMAX ? null : BigInt(x); }, C = big(col), D = big(debt);
    if (v.cm === WSOL && C != null && C > 0n) wrap += C;
    if (v.bm === WSOL && (D == null || D < 0n)) wrap += D == null ? BigInt(Math.ceil((extra && extra.owedRaw || 0) * 1.002)) + 10000n : -D;
    for (var m of [v.cm, v.bm]) { if (m === WSOL) continue; pre.push(mk(m, await progOf(m))); }
    if (sol) { var wa = ata(WSOL, TKP); pre.push(mk(WSOL, TKP));
      if (wrap > 0n) { pre.push({ programId: SYS, accounts: [{ pubkey: signer, isSigner: true, isWritable: true }, { pubkey: wa, isSigner: false, isWritable: true }], data: b64(u64le(wrap)) }); pre.push({ programId: TKP, accounts: [{ pubkey: wa, isSigner: false, isWritable: true }], data: b64(new Uint8Array([17])) }); }
      post.push({ programId: TKP, accounts: [{ pubkey: wa, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: true, isWritable: false }], data: b64(new Uint8Array([9])) }); }
    var j = await jlOperate(signer, v.id, pid, col, debt);
    return { ixs: pre.concat(j.instructions, post), alts: j.addressLookupTableAddresses || [], nftId: j.nftId };
  }

  /* ---------- Loops (multiplicar rendimiento) en Jupiter Lend con préstamo flash de Jupiter, en UNA transacción ----------
     Abrir: préstamo flash del token prestado -> cambio a la garantía (Jupiter) -> depositar todo y pedir prestado (operate) -> devolver el flash.
     Cerrar: préstamo flash -> devolver la deuda y retirar toda la garantía (operate) -> cambiar garantía al token prestado -> devolver el flash. */
  var FLP = "jupgfSgfuAXv4B6R2Uxu85Z1qdzgju79s6MfZekN6XS", FLT = {"EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v":["94vK29npVbyRHXH63rRcTiSr26SFhrQTzbpNJuhQEDu","J9dyC4pBTBPvzzPh7J9rhFhg8RvgerDNKkUH9kEwGMsj","5pjzT5dFTsXcwixoab1QDLvZQvpYJxJeBphkyfHGn688","BmkUoKMFYBxNSzWXyUjyMJjMAaVz4d8ZnxwwmhDCUXFB","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB":["Enao27EWUV2fv3rUqwknJ1eRaM5aAeN5ijeCrM9tayRX","FmFLvD6X1zHh6gXGCgiB3zRiV1zoEKPgHqfUpXL9EvKu","6sAbVeSvEfjQGRAGg9W4PAfhB5qNhYiGdx6Fh9uVEsEC","4HTRHjdgy4VSVRcsumuzVFCgWywNhjGsD5oG3kqAt5vo","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"HzwqbKZw8HxMN6bF2yFZNrht3c2iXXzpKcFu7uBEDKtr":["FGFqvYQis8sg8xEkPWcNxc4hsrMz6UAHSW4rWK3CSZGr","2bbHGbLyLqyNS9FsNKm2qqHbf832hWLg7DRN1H9z242L","EWsCESwa63ReamtFEYQfaN1RPVgRNMypupmepNJsv866","3SUQLu18sWYHyCb4jXGGCQiQqEoE2LxeCyPYybYRFrpa","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"So11111111111111111111111111111111111111112":["4Y66HtUEqbbbpZdENGtFdVhUMS3tnagffn3M4do59Nfy","BZZKgXxhxVkzx3NN8RfBPwU7ZmnQbDtp3ezcsXbiALL6","Acvyi9HBGmqh3Exe1N4PjBVyY8fokq2AdC6fSLqV6KSo","5JP5zgYCb9W37QQLgAHRHuinFLrKt87akDY1CgZoTPzr","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"2u1tszSeqZ3qBWF3uNGPFc8TzMk2tdiwknnRMWGWjGWH":["G4KAenCBfybnZLtVe4LdNrmEtQoW3x93oTowFJUPSvx6","5XX3ygaiSj1yxrCxC9neX4Nw3SN4GjUKr2YWgZjfQ2Bj","6iHHKAK9Mqjn57CVmWe4szAPyTH8s8pniXSj6vWaKW5r","E1prFSvCtp5ze1hAegjdtN3kQWVoRuSGWLoc8Vj9h4nm","TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"],"cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij":["DALcPrc81yGgwqaBuuCRXtEU8PHFLv2xEgWyhnfvbVKH","6mqWDvwc6NSnTwSPMJgeZn9HAnhgynJyLA7xSuxAtQX1","EqpNebkM6hdhPGQw7wMkC5ctCjja8z7Z7DCt2K1tuMPu","E7VPMhsjvVXpGVFMJRJgJjRmc5bhERpRjtYEbmBhWNcF","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"CtzPWv73Sn1dMGVU3ZtLv9yWSyUAanBni19YWDaznnkn":["G2Fampi79nG87tQv93DBAugo8MFfinHApcEYQ8uyqYdU","9X9KtGsRq3bsgzvNuroDmVjqV9FeSSGxtmLRACkLQuPg","5Q6RuM1ttMdZnL2FoHEriTciJNampBqVFp5HBH424oMW","6AhEg795zTMXGRHs3T27hrTugqJ5v48fjdpSPfjmVfEm","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"USDSwr9ApdHk5bvJKMjzff41FfuX8bSxdKcR81vTwcA":["BWC9tYzhfDGL9iozaKnxCxACoHLWvyruKddL5ZkGQNrz","CboYcqQJQKgzAsqWutHtfb52m5eRd3zeiEayHbbACe5r","TTVqDjkSxXBzCF3khfYwvpfv7SkTM41uG4EYtLm3NRS","Fk7zHKR5evWj1bQnHS6QH3J9FdQMRn22pDhNNWoz23Cj","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"JuprjznTrTSp2UFa3ZBUFgwdAmtZCq4MQCwysN55USD":["2tQE8jVR5ezDw3PDa21BNzfyQ14Ug5cTf6n3swJNjkod","G2YbC8RfXjSuUrsMoHUPkQKKfiqVsAaATjQRgSafpmBx","2hT44GA9r5PiqsbbmqN5CuF7ymtquoEdokRncAs9CVej","9kGqd5zsQGaFfFPdUuEgbRM4V7x72Jdt7WTS4uRouAQ7","TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"],"72puLt71H93Z9CzHuBRTwFpL4TG3WZUhnoCC7p8gxigu":["7azQBZTPxJBoq74c538uAURWknrAAZBv5txS7YmgnzgX","8MWL1QcwZKekBShSXPbnBhjWVX1ZyomohFaDgGiTXC8R","3oupTPkWkbGhcGYMm2fdZwiqv2ynmUTYe7BdW3wvkFv6","EA4wj2Bw792ngZJTgU1T5Qggjfm6p1b1Lq8xS1D6KMRt","TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"]};
  function flashIx(kind, signer, ataA, mint, amt) {
    var t = FLT[mint]; if (!t) throw new Error("Este token no admite préstamo flash en Jupiter.");
    var d = new Uint8Array(16), dv = new DataView(d.buffer), disc = kind === "b" ? "67134e18f009873f" : "d52f998954f35ee8";
    for (var i = 0; i < 8; i++) d[i] = parseInt(disc.substr(i * 2, 2), 16); dv.setBigUint64(8, BigInt(amt), true);
    var K = [[signer, 1, 1], ["ALXWtv2P4GqH1B7Lq731joag52yRBRqmHV4naiXPTYWL", 0, 1], [ataA, 0, 1], [mint, 0, 0], [t[0], 0, 1], [t[1], 0, 1], [t[2], 0, 0], [t[3], 0, 1], ["7s1da8DduuBFqGra5bJBjpnvL5E9mGzCuMk1Qkh4or2Z", 0, 0], ["jupeiUmn818Jg1ekPURTpr4mFo29p46vygyykFJ3wZC", 0, 0], [t[4], 0, 0], [ATP, 0, 0], [SYS, 0, 0], ["Sysvar1nstructions1111111111111111111111111", 0, 0]];
    return { programId: FLP, accounts: K.map(function (k) { return { pubkey: k[0], isSigner: !!k[1], isWritable: !!k[2] }; }), data: b64(d) };
  }
  function loopOk(v) { return !!FLT[v.bm]; }
  /* o = { W, signer, v, close, pay: "col"|"debt", pRaw (BigInt), L, owedRaw, colRaw (cerrar), pid, slipBps, quote(inMint,outMint,amount)->quote, swapIxs(quote)->{ixs,alts}, progOf } */
  async function loopTx(o) {
    var W = o.W, v = o.v, signer = o.signer, me = new W.PublicKey(signer);
    var ata = function (mint, prog) { return W.PublicKey.findProgramAddressSync([me.toBuffer(), new W.PublicKey(prog).toBuffer(), new W.PublicKey(mint).toBuffer()], new W.PublicKey(ATP))[0].toBase58(); };
    var bProg = FLT[v.bm] ? FLT[v.bm][4] : TKP, bAta = ata(v.bm, bProg), q = v.cpx / v.bpx, pre = [], post = [], alts = [];
    var mkAta = function (mint, prog) { var a = ata(mint, prog); return { programId: ATP, accounts: [{ pubkey: signer, isSigner: true, isWritable: true }, { pubkey: a, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: false, isWritable: false }, { pubkey: mint, isSigner: false, isWritable: false }, { pubkey: SYS, isSigner: false, isWritable: false }, { pubkey: prog, isSigner: false, isWritable: false }], data: b64(new Uint8Array([1])) }; };
    pre.push(mkAta(v.cm, await o.progOf(v.cm)), mkAta(v.bm, bProg));
    if (v.bm === WSOL) post.push({ programId: TKP, accounts: [{ pubkey: bAta, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: false, isWritable: true }, { pubkey: signer, isSigner: true, isWritable: false }], data: b64(new Uint8Array([9])) });
    if (!o.close) {
      var E = o.pay === "debt" ? Number(o.pRaw) / Math.pow(10, v.bd) : Number(o.pRaw) / Math.pow(10, v.cd) * q, D = BigInt(Math.floor((o.L - 1) * E * Math.pow(10, v.bd)));
      if (D <= 0n) throw new Error("Elige un multiplicador mayor que ×1.");
      var sIn = D + (o.pay === "debt" ? o.pRaw : 0n);
      if (o.pay === "debt" && v.bm === WSOL) { pre.push({ programId: SYS, accounts: [{ pubkey: signer, isSigner: true, isWritable: true }, { pubkey: bAta, isSigner: false, isWritable: true }], data: b64(u64le(o.pRaw)) }); pre.push({ programId: TKP, accounts: [{ pubkey: bAta, isSigner: false, isWritable: true }], data: b64(new Uint8Array([17])) }); }
      var Q = await o.quote(v.bm, v.cm, sIn), S1 = await o.swapIxs(Q), col = (o.pay === "col" ? o.pRaw : 0n) + BigInt(Q.otherAmountThreshold);
      var J = await jlOperate(signer, v.id, 0, col.toString(), D.toString());
      return { ixs: pre.concat([flashIx("b", signer, bAta, v.bm, D)], S1.ixs, J.instructions, [flashIx("r", signer, bAta, v.bm, D)], post), alts: S1.alts.concat(J.addressLookupTableAddresses || []), nftId: J.nftId, debt: D, col: col, swapIn: sIn, swapOut: BigInt(Q.outAmount), q: Q };
    }
    var Dr = BigInt(Math.ceil(o.owedRaw * 1.002)) + 10n, need = Dr, cin = BigInt(Math.ceil(Number(need) / Math.pow(10, v.bd) / q * Math.pow(10, v.cd) * (1 + o.slipBps / 10000 + 0.006)));
    if (o.colRaw && cin > o.colRaw) cin = o.colRaw;
    var Q2 = await o.quote(v.cm, v.bm, cin); if (BigInt(Q2.otherAmountThreshold) < need) throw new Error("No se puede cerrar de una vez con este precio. Prueba a devolver una parte primero.");
    var S2 = await o.swapIxs(Q2), J2 = await jlOperate(signer, v.id, o.pid, JMAX, JMAX);
    return { ixs: pre.concat([flashIx("b", signer, bAta, v.bm, Dr)], J2.instructions, S2.ixs, [flashIx("r", signer, bAta, v.bm, Dr)], post), alts: S2.alts.concat(J2.addressLookupTableAddresses || []), debt: Dr, swapIn: cin, q: Q2 };
  }
  /* ---------- Loops en redes EVM: Morpho + 0x con el contrato oficial de Morpho ZeroExLeverageBundlesV1 ----------
     Abrir: el contrato toma tu depósito, pide el préstamo en Morpho en tu nombre, compra más garantía con 0x y la deposita, todo en una operación.
     Cerrar: vende la garantía justa con 0x, devuelve toda la deuda y te devuelve el resto. El permiso a Morpho se da y se quita en la misma tanda. */
  var ZXB = { 1: "0x6E9Ad40D9340B6115354b219eB77e438B9F48D60", 8453: "0xb693602B277174b5D5808395820885d4C5Ae75FB" }, ZXAH = "0x0000000000001ff3684f28c67538d4d072c22734", MBLUE = "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb";
  var WNAT = { 1: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2", 8453: "0x4200000000000000000000000000000000000006" }, ZXQ = "https://kosmara-points.kosmarafi.workers.dev/zx/quote", USDT1 = "0xdac17f958d2ee523a2206206994597c13d831ec7";
  function lfam(s) { s = String(s || "").toUpperCase(); return /ETH/.test(s) ? "ETH" : /USD|DAI/.test(s) ? "USD" : /BTC/.test(s) ? "BTC" : s; }
  var MLC = null;
  async function mLoops() {
    if (MLC && Date.now() - MLC.t < 300000) return MLC.L;
    var q = "{markets(first:300,where:{chainId_in:[1,8453],listed:true},orderBy:BorrowAssetsUsd,orderDirection:Desc){items{marketId lltv loanAsset{address symbol decimals PX logoURI} collateralAsset{address symbol decimals PX logoURI yield{apr}} state{borrowApy liquidityAssetsUsd supplyAssetsUsd} morphoBlue{chain{id}}}}}";
    var j = null, r = null, PXs = ["price{usd}", "priceUsd", "price"];
    for (var t = 0; t < PXs.length; t++) { r = await cres("https://blue-api.morpho.org/graphql", { query: q.split("PX").join(PXs[t]) }); j = await r.json(); if (!j.errors && j.data) break; }
    if (j.errors || !j.data) throw new Error("Morpho: " + JSON.stringify(j.errors || r.status).slice(0, 160));
    var pu = function (a) { var v = a.priceUsd != null ? a.priceUsd : a.price; if (v && typeof v === "object") v = v.usd; a.priceUsd = +v || 0; return a; };
    ((j.data.markets || {}).items || []).forEach(function (m) { if (m.loanAsset) pu(m.loanAsset); if (m.collateralAsset) pu(m.collateralAsset); });
    var I = ((j.data.markets || {}).items || []).filter(function (m) { return m.collateralAsset && m.loanAsset && m.state && ZXB[m.morphoBlue.chain.id]; }), Y = {};
    I.forEach(function (m) { var c = m.collateralAsset; if (c.yield && +c.yield.apr > 0) Y[c.symbol] = Math.max(Y[c.symbol] || 0, +c.yield.apr); });
    var C = I.filter(function (m) { var c = m.collateralAsset, l = m.loanAsset; return lfam(c.symbol) === lfam(l.symbol) && Y[c.symbol] > 0 && !/^PT-/i.test(c.symbol) && +m.state.liquidityAssetsUsd >= 50000 && +l.priceUsd > 0 && +c.priceUsd > 0; }), by = {}, out = [];
    C.forEach(function (m) { var c = m.morphoBlue.chain.id; (by[c] = by[c] || []).push(m); });
    await Promise.all(Object.keys(by).map(async function (k) {
      var c = +k, ms = by[k], V = await multi(c, ms.map(function (m) { return [MBLUE, "0x2c3c9157" + w(m.marketId)]; }), 1);
      ms.forEach(function (m, i) { var h = V[i]; if (!h || h.length < 2 + 64 * 5) return; var mp = [A(h, 0), A(h, 1), A(h, 2), A(h, 3), U(h, 4)], l = m.loanAsset, ca = m.collateralAsset, lltv = Number(mp[4]) / 1e18;
        out.push({ evm: true, chain: c, cn: CHX[c].n, key: m.marketId, mp: mp, lltv: lltv, lt: lltv, ltv: lltv, col: ca.symbol, cm: ca.address, ci: ca.logoURI || "", cd: ca.decimals, cpx: +ca.priceUsd, bor: l.symbol, bm: l.address, bi: l.logoURI || "", bd: l.decimals, bpx: +l.priceUsd,
          y: Y[ca.symbol] * 100, stk: Y[ca.symbol] * 100, sr: 0, bApy: +m.state.borrowApy * 100, liq: +m.state.liquidityAssetsUsd, tvl: +m.state.supplyAssetsUsd || 0 }); });
    }));
    MLC = { t: Date.now(), L: out }; return out;
  }
  function mMaxL(v) { return Math.max(1, Math.min(10, Math.floor(1 / (1 - v.lltv * 0.9) * 10) / 10)); }
  function mFromMarket(m) { var l = m.R[0], c = m.R[1]; return { evm: true, chain: m.chain, cn: m.cn, key: m.key, mp: m.mp, lltv: Number(m.mp[4]) / 1e18, col: c.sym, cm: c.asset, cd: c.dec, cpx: c.px, bor: l.sym, bm: l.asset, bd: l.dec, bpx: l.px, bApy: l.bApy || 0 }; }
  function bytesEnc(h) { h = String(h || "").replace(/^0x/, ""); return w(h.length / 2) + h.padEnd(Math.ceil(h.length / 64) * 64, "0"); }
  async function mState(v, user, tok) {
    var c = v.chain, B = ZXB[c], Q = [[MBLUE, "0x93c52062" + w(v.key) + w(user)], [MBLUE, "0x5c60e39a" + w(v.key)], [v.mp[2], "0xa035b1fe"], [MBLUE, "0x65e4ad9e" + w(user) + w(B)]];
    if (tok) Q.push([tok, "0xdd62ed3e" + w(user) + w(B)]);
    var V = await multi(c, Q); if (!V[1] || !V[2]) throw new Error("No se pudo leer el mercado de Morpho. Prueba de nuevo.");
    var bsh = U(V[0], 1), col = U(V[0], 2), tba = U(V[1], 2), tbs = U(V[1], 3), debt = bsh > 0n ? (bsh * (tba + 1n) + (tbs + 1000000n) - 1n) / (tbs + 1000000n) : 0n;
    return { col: col, bsh: bsh, debt: debt, P: U(V[2]), auth: U(V[3]) > 0n, allow: tok ? U(V[4]) : 0n };
  }
  async function zxQuote(c, sell, buy, amt, user, slipPpm, dl) {
    var u = ZXQ + "?chainId=" + c + "&sellToken=" + sell + "&buyToken=" + buy + "&buyAmount=" + amt + "&txOrigin=" + user + "&slippagePpm=" + slipPpm + "&deadline=" + dl, r = await fetch(u), j = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error((j && (j.message || j.name)) ? "0x: " + String(j.message || j.name).slice(0, 140) : "No se pudo cotizar el cambio (" + r.status + ").");
    if (j.liquidityAvailable !== true) throw new Error("No hay liquidez suficiente para este cambio. Prueba con menos cantidad.");
    var t = j.transaction || {};
    if (j.mode !== "exact-out" || String(j.buyAmount) !== String(amt) || String(t.to || "").toLowerCase() !== ZXAH || BigInt(t.value || 0) !== 0n || String(j.sellToken).toLowerCase() !== String(sell).toLowerCase() || String(j.buyToken).toLowerCase() !== String(buy).toLowerCase()) throw new Error("La cotización de 0x no cuadra. Prueba de nuevo.");
    return { maxSell: BigInt(j.maxSellAmount), est: BigInt(j.estimatedNetSellAmount || j.maxSellAmount), data: t.data, fee: j.fees && j.fees.integratorFee ? BigInt(j.fees.integratorFee.amount) : 0n, zxFee: j.fees && j.fees.zeroExFee ? BigInt(j.fees.zeroExFee.amount) : 0n };
  }
  var O36 = 10n ** 36n, WAD = 10n ** 18n;
  /* Abrir o aumentar un loop. o: { v, user, pay: "col"|"bor", amt (bigint, unidades del token que pones), L (multiplicador), slipPpm, native (pagar con ETH si el token es WETH) } */
  async function mLeverTx(o) {
    var v = o.v, c = v.chain, B = ZXB[c]; if (!B) throw new Error("Loops no disponibles en esta red.");
    var tok = o.pay === "bor" ? v.bm : v.cm, st = await mState(v, o.user, tok), Lc = BigInt(Math.round(o.L * 100)), amt = o.amt, buy, colA = 0n, loanA = 0n;
    if (o.pay === "bor") { loanA = amt; buy = amt * O36 / st.P * Lc / 100n; } else { colA = amt; buy = amt * (Lc - 100n) / 100n; }
    if (buy <= 0n) throw new Error("Cantidad demasiado pequeña.");
    var dl = Math.floor(Date.now() / 1000) + 3300, q = await zxQuote(c, v.bm, v.cm, buy, o.user, o.slipPpm || 5000, dl);
    if (q.maxSell <= loanA) throw new Error("Multiplicador demasiado bajo para pagar con " + v.bor + ".");
    var maxBor = q.maxSell - loanA, colAfter = st.col + colA + buy, debtAfter = st.debt + maxBor + (st.debt + maxBor) / 2000n, colVal = colAfter * st.P / O36;
    var ltv = colVal > 0n ? debtAfter * WAD / colVal : WAD, lltvW = BigInt(v.mp[4]), safe = lltvW * 995n / 1000n;
    if (ltv > safe) throw new Error("Con este multiplicador el préstamo quedaría demasiado cerca de la liquidación. Baja el multiplicador.");
    if (q.maxSell * O36 > buy * st.P * 115n / 100n) throw new Error("El precio del cambio se aleja demasiado del precio de Morpho. Prueba más tarde o con menos cantidad.");
    var maxLtv = ltv * 10000n / 9900n + 1n; if (maxLtv > safe) maxLtv = safe;
    var wn = o.native && String(tok).toLowerCase() === WNAT[c] ? WNAT[c] : "0x0000000000000000000000000000000000000000", sw = bytesEnc(q.data), off2 = 480 + sw.length / 2;
    var data = "0xa4cb68e2" + w(v.mp[0]) + w(v.mp[1]) + w(v.mp[2]) + w(v.mp[3]) + w(v.mp[4]) + w(colA) + w(loanA) + w(buy) + w(maxBor) + w(480) + w(maxLtv) + w(off2) + w(0) + w(dl) + w(wn) + sw + w(0);
    var txs = [], pull = colA + loanA;
    if (st.allow < pull) { if (String(tok).toLowerCase() === USDT1 && st.allow > 0n) txs.push(approveTx(tok, B, 0n)); txs.push(approveTx(tok, B, pull)); }
    if (!st.auth) txs.push({ to: MBLUE, data: "0xeecea000" + w(B) + w(1), lbl: "Permiso a Morpho" });
    txs.push({ to: B, data: data, value: wn !== "0x0000000000000000000000000000000000000000" ? "0x" + pull.toString(16) : "0x0", lbl: "Multiplicar", gas: "0x" + (1600000).toString(16) });
    txs.push({ to: MBLUE, data: "0xeecea000" + w(B) + w(0), lbl: "Quitar permiso" });
    return { txs: txs, buy: buy, maxSell: q.maxSell, est: q.est, maxBor: maxBor, colAfter: colAfter, debtAfter: debtAfter, ltv: Number(ltv) / 1e18, hf: Number(lltvW) / Number(ltv), fee: q.fee, zxFee: q.zxFee };
  }
  /* Cerrar un loop entero: vende solo la garantía necesaria para devolver toda la deuda; el resto vuelve a tu wallet */
  async function mCloseTx(o) {
    var v = o.v, c = v.chain, B = ZXB[c]; if (!B) throw new Error("Loops no disponibles en esta red.");
    var st = await mState(v, o.user); if (st.debt <= 0n) throw new Error("Este préstamo no tiene deuda; usa Retirar garantía.");
    var buf = BigInt(Math.ceil(Number(st.debt) * Math.max(0.02, (v.bApy || 0) / 100) * 4 / 8760)) + st.debt / 100000n + 1n, need = st.debt + buf, dl = Math.floor(Date.now() / 1000) + 3300;
    var q = await zxQuote(c, v.cm, v.bm, need, o.user, o.slipPpm || 5000, dl);
    if (q.maxSell > st.col) throw new Error("La garantía no alcanza para cerrar de una vez con este precio. Devuelve una parte primero.");
    var sw = bytesEnc(q.data), data = "0xfe0b5c21" + w(v.mp[0]) + w(v.mp[1]) + w(v.mp[2]) + w(v.mp[3]) + w(v.mp[4]) + w(q.maxSell) + w(need) + w(288) + w(dl) + sw;
    var txs = []; if (!st.auth) txs.push({ to: MBLUE, data: "0xeecea000" + w(B) + w(1), lbl: "Permiso a Morpho" });
    txs.push({ to: B, data: data, lbl: "Cerrar loop", gas: "0x" + (1400000).toString(16) });
    txs.push({ to: MBLUE, data: "0xeecea000" + w(B) + w(0), lbl: "Quitar permiso" });
    return { txs: txs, debt: st.debt, col: st.col, maxSell: q.maxSell, est: q.est, fee: q.fee };
  }
  /* Rendimiento neto anual de un loop a ×L: (rendimiento de la garantía) × L − (interés del préstamo) × (L − 1) */
  function loopApy(v, L) { var y = (v.stk || 0) + (v.sr || 0); return y * L - (v.bApy || 0) * (L - 1); }
  function loopMaxL(v) { return Math.max(1, Math.floor(1 / (1 - v.ltv * 0.92) * 10) / 10); }

  G.kzBorrow = { ready: true, version: "1.0.0", CHX: CHX, IDS: IDS, mm: mm, rpc: rpc, raw: raw, MAXU: MAXU, markets: markets, market: market, account: account, userPositions: userPositions,
    balance: balance, allowance: allowance, needApprove: needApprove, approveTx: approveTx, wrapTx: wrapTx, supplyTx: supplyTx, borrowTx: borrowTx, repayTx: repayTx, withdrawTx: withdrawTx,
    kamino: kamino, kamReserves: kamReserves, jupLend: jupLend, jlPositions: jlPositions, jlOperate: jlOperate, jlTx: jlTx, JMAX: JMAX, loopTx: loopTx, loopOk: loopOk, loopApy: loopApy, loopMaxL: loopMaxL, mLoops: mLoops, mMaxL: mMaxL, mLeverTx: mLeverTx, mCloseTx: mCloseTx, mFromMarket: mFromMarket, mState: mState, ZXB: ZXB, lfam: lfam, account4: account4, supply4: supply4, setCol4: setCol4, borrow4: borrow4, repay4: repay4, withdraw4: withdraw4, H7: H7, acct: acct, spender: spender, opSupply: opSupply, opBorrow: opBorrow, opRepay: opRepay, opWithdraw: opWithdraw, forkErr: function () { return FKE.slice(); }, morpho: morpho, morphoErr: function () { return MOC.err || ""; } };
})(typeof window !== "undefined" ? window : globalThis);
