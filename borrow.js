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
  async function gql(q, v) { var r = await fetch(AAVE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  var MK = null, MKT = 0;
  function sub(name, c) { var x = /^AaveV3(?:Ethereum|Base|Arbitrum|Optimism|BNB|Polygon|Avalanche|Gnosis|Linea|Scroll|Sonic|ZkSync|Plasma|Ink|Mantle|Soneium|Monad|Celo|Metis|XLayer)?(.*)$/.exec(name || ""); return x && x[1] ? x[1] : ""; }
  async function markets(force) {
    if (MK && !force && Date.now() - MKT < 120000) return MK;
    var Q = "query($c:[ChainId!]!){markets(request:{chainIds:$c}){name address chain{chainId} reserves(request:{reserveType:BORROW}){underlyingToken{symbol address decimals imageUrl} acceptsNative{symbol} usdExchangeRate isFrozen isPaused borrowInfo{apy{value} availableLiquidity{usd} borrowingState borrowCapReached} supplyInfo{apy{value} maxLTV{value} liquidationThreshold{value} canBeCollateral supplyCapReached TOT}}}}", d;
    try { d = await gql(Q.replace("TOT", "total{value}"), { c: IDS }); } catch (e) { d = await gql(Q.replace(" TOT", ""), { c: IDS }); }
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
    try { MK = MK.concat(await v4Markets()); } catch (e) {}
    MKT = Date.now(); return MK;
  }
  /* ---------- Aave V4 (hub y spokes): mercados por spoke, posiciones y operaciones directas en el spoke ---------- */
  var V4 = "https://api.v4.aave.com/graphql", V4C = null, H7 = "7" + "f".repeat(63);
  async function g4(q, v) { var r = await fetch(V4, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave V4: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function v4Chains() { if (!V4C) { try { V4C = ((await g4("{chains(request:{query:{filter:ALL}}){chainId isTestnet}}")).chains || []).filter(function (c) { return !c.isTestnet && CHX[c.chainId]; }).map(function (c) { return c.chainId; }); } catch (e) { V4C = [1, 8453, 43114]; } } return V4C; }
  async function v4Markets() {
    var C = await v4Chains(), d = await g4("query($r:ReservesRequest!){reserves(request:$r){onChainId canBorrow canUseAsCollateral chain{chainId} spoke{displayName address} asset{underlying{address info{symbol decimals icon}}} settings{collateralFactor{normalized}} summary{borrowApy{normalized} borrowable{amount{value} exchange{value}} supplied{amount{value} exchange{value}}} status{paused frozen active}}}", { r: { query: { chainIds: C } } }), by = {};
    (d.reserves || []).forEach(function (r) {
      var c = r.chain.chainId, k = c + ":" + r.spoke.address, u = r.asset.underlying, i = u.info || {}, sm = r.summary, ok = r.status.active && !r.status.paused && !r.status.frozen, cf = (+r.settings.collateralFactor.normalized || 0) / 100;
      var px = (+sm.supplied.amount.value > 0 ? +sm.supplied.exchange.value / +sm.supplied.amount.value : 0) || (+sm.borrowable.amount.value > 0 ? +sm.borrowable.exchange.value / +sm.borrowable.amount.value : 0);
      if (!by[k]) by[k] = { v4: true, chain: c, cn: CHX[c].n, name: "Aave V4 · " + (r.spoke.displayName || ""), sub: "V4 · " + (r.spoke.displayName || ""), pool: r.spoke.address, R: [] };
      by[k].R.push({ sym: i.symbol, asset: u.address, dec: i.decimals, img: i.icon || "", px: px, nat: i.symbol === "WETH" && CHX[c].nat === "ETH" ? "ETH" : i.symbol === "WAVAX" ? "AVAX" : "", rid: r.onChainId, bApy: +sm.borrowApy.normalized, sApy: 0, ltv: cf, lt: cf,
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
  function market(c, pool) { pool = String(pool).toLowerCase(); return (MK || []).filter(function (m) { return m.chain === c && String(m.pool).toLowerCase() === pool; })[0]; }

  /* ---------- Cuenta del usuario en un mercado (on-chain) ---------- */
  async function account(c, pool, user) {
    var h = await call(c, pool, "0xbf92857c" + w(user));
    var hf = U(h, 5);
    return { col: Number(U(h, 0)) / 1e8, debt: Number(U(h, 1)) / 1e8, avail: Number(U(h, 2)) / 1e8, lt: Number(U(h, 3)) / 1e4, ltv: Number(U(h, 4)) / 1e4, hf: hf >= MAXU / 2n ? Infinity : Number(hf) / 1e18 };
  }
  /* Depósitos y deudas del usuario en todos los mercados (API de Aave) */
  async function userPositions(user) {
    var M = await markets(), mk = M.map(function (m) { return { address: m.pool, chainId: m.chain }; });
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

  /* ---------- Comparador: otros protocolos ---------- */
  var KMC = { at: 0, L: [] }, JLC = { at: 0, L: [] }, MOC = { at: 0, L: [] };
  async function kamino() {
    if (Date.now() - KMC.at < 300000 && KMC.L.length) return KMC.L;
    var B = "https://api.kamino.finance", mk = await (await fetch(B + "/v2/kamino-market")).json(), out = [];
    mk = (mk || []).filter(function (m) { return m.isVisibleInUi !== false; }).slice(0, 10);
    await Promise.all(mk.map(async function (m) {
      try { var R = await (await fetch(B + "/kamino-market/" + m.lendingMarket + "/reserves/metrics")).json();
        (R || []).forEach(function (r) { out.push({ mk: m.name, market: m.lendingMarket, sym: r.liquidityToken, mint: r.liquidityTokenMint, bApy: +r.borrowApy * 100, ltv: +r.maxLtv, liq: (+r.totalSupplyUsd || 0) - (+r.totalBorrowUsd || 0), tvl: +r.totalSupplyUsd || null }); }); } catch (e) {}
    }));
    KMC = { at: Date.now(), L: out }; return out;
  }
  async function jupLend() {
    if (Date.now() - JLC.at < 300000 && JLC.L.length) return JLC.L;
    var V = await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/vaults")).json();
    var pick = function (v, ks) { for (var i = 0; i < ks.length; i++) if (v[ks[i]] != null && v[ks[i]] !== "") return +v[ks[i]]; return null; };
    JLC = { at: Date.now(), L: (V || []).map(function (v) {
      var s = v.supplyToken || {}, b = v.borrowToken || {}, br = pick(v, ["borrowRate", "borrowRateLiquidity", "borrowRateVault"]);
      return { id: v.id, col: s.uiSymbol || s.symbol, bor: b.uiSymbol || b.symbol, cm: s.address, bm: b.address, ci: s.logoUrl || "", bi: b.logoUrl || "", bApy: br != null ? br / 100 : null, ltv: (+v.collateralFactor || 0) / 1000, liq: null };
    }) };
    return JLC.L;
  }
  async function morpho() {
    if (Date.now() - MOC.at < 300000 && MOC.L.length) return MOC.L;
    var F = "{items{marketId lltv loanAsset{symbol} collateralAsset{symbol} state{borrowApy liquidityAssetsUsd} morphoBlue{chain{id}}}}", j = null;
    var W = ["where:{listed:true},", "where:{whitelisted:true},", ""];
    for (var i = 0; i < W.length; i++) {
      var r = await fetch("https://blue-api.morpho.org/graphql", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: "{markets(first:500," + W[i] + "orderBy:BorrowAssetsUsd,orderDirection:Desc)" + F + "}" }) });
      j = await r.json(); if (!j.errors && j.data) break; MOC.err = JSON.stringify(j.errors || r.status).slice(0, 300);
    }
    var L = (((j.data || {}).markets || {}).items || []).filter(function (m) { return m.collateralAsset && m.loanAsset && m.state; }).map(function (m) {
      return { key: m.marketId, chain: m.morphoBlue.chain.id, col: m.collateralAsset.symbol, bor: m.loanAsset.symbol, bApy: +m.state.borrowApy * 100, ltv: Number(m.lltv) / 1e18, liq: +m.state.liquidityAssetsUsd || 0 };
    });
    MOC = { at: Date.now(), L: L }; return L;
  }

  G.kzBorrow = { ready: true, version: "1.0.0", CHX: CHX, IDS: IDS, mm: mm, rpc: rpc, raw: raw, MAXU: MAXU, markets: markets, market: market, account: account, userPositions: userPositions,
    balance: balance, allowance: allowance, needApprove: needApprove, approveTx: approveTx, wrapTx: wrapTx, supplyTx: supplyTx, borrowTx: borrowTx, repayTx: repayTx, withdrawTx: withdrawTx,
    kamino: kamino, jupLend: jupLend, account4: account4, supply4: supply4, setCol4: setCol4, borrow4: borrow4, repay4: repay4, withdraw4: withdraw4, H7: H7, morpho: morpho, morphoErr: function () { return MOC.err || ""; } };
})(typeof window !== "undefined" ? window : globalThis);
