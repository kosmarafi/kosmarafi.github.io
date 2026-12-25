/* Vaults EVM de Kosmara: Aave v3 y Morpho (vaults de curadores conocidos y vaults Kosmara).
   Lee rendimientos y posiciones, y prepara las transacciones (permiso, depósito, retirada) que firma la wallet del usuario.
   Kosmara no cobra por depositar ni por retirar. Necesita evm-pos.js (kzEvmPos) para las llamadas a la red. */
(function (G) {
  "use strict";
  var AAVE = "https://api.v3.aave.com/graphql", MORPHO = "https://api.morpho.org";
  var KEY = { 1: "ETH", 56: "BSC", 8453: "BASE", 42161: "ARB", 10: "OP", 137: "POL", 9745: "PLASMA", 43114: "AVAX", 100: "GNO", 59144: "LINEA", 534352: "SCROLL", 146: "SONIC", 324: "ZKSYNC", 57073: "INK", 5000: "MANTLE", 1868: "SONEIUM", 143: "MONAD", 42220: "CELO", 1088: "METIS", 196: "XLAYER" };
  var NET = { 1: "eth", 56: "bsc", 8453: "base", 42161: "arbitrum", 10: "optimism", 137: "polygon_pos", 9745: "plasma" };
  var WETH = { 1: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", 8453: "0x4200000000000000000000000000000000000006", 10: "0x4200000000000000000000000000000000000006", 42161: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1", 56: "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c", 137: "0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270", 9745: "0x6100E367285b01F48D07953803A2d8dCA5D19873" };
  var CHN = { 1: "Ethereum", 8453: "Base", 42161: "Arbitrum", 10: "Optimism", 56: "BNB Chain", 137: "Polygon", 43114: "Avalanche", 100: "Gnosis", 59144: "Linea", 534352: "Scroll", 146: "Sonic", 324: "zkSync", 9745: "Plasma", 57073: "Ink", 5000: "Mantle", 1868: "Soneium", 143: "Monad", 42220: "Celo", 1088: "Metis", 196: "X Layer", 4326: "MegaETH" };
  var AMM = {}, A4C = null, AMK = null, AAVE_CH = [1, 8453, 42161, 10, 56, 137, 43114, 100, 59144, 534352, 146, 324, 9745, 57073, 5000, 1868, 143, 42220, 1088, 196];
  var AAVE_MK = { AaveV3Ethereum: 1, AaveV3Base: 8453, AaveV3Arbitrum: 42161, AaveV3Optimism: 10, AaveV3BNB: 56, AaveV3Polygon: 137, AaveV3Plasma: 9745, AaveV3Avalanche: 43114, AaveV3Gnosis: 100, AaveV3Linea: 59144, AaveV3Scroll: 534352, AaveV3Sonic: 146, AaveV3ZkSync: 324, AaveV3InkWhitelabel: 57073, AaveV3Ink: 57073, AaveV3Mantle: 5000, AaveV3Soneium: 1868, AaveV3Monad: 143, AaveV3Celo: 42220, AaveV3Metis: 1088, AaveV3XLayer: 196 };
  /* Vaults de Morpho elegidas (curadores Steakhouse, Gauntlet y Re7; más de ~1 M$ depositados). fee = comisión del curador en %. */
  var MV = [
    [8453, 2, "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9", "Steakhouse Prime USDC", "USDC", 6, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 0],
    [8453, 1, "0xeE8F4eC5672F09119b96Ab6fB59C27E1b7e44b61", "Gauntlet USDC Prime", "USDC", 6, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 0],
    [8453, 2, "0x050cE30b927Da55177A4914EC73480238BAD56f0", "Gauntlet USDC Prime v2", "USDC", 6, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 0],
    [8453, 2, "0xbeeff7aE5E00Aae3Db302e4B0d8C883810a58100", "Steakhouse High Yield USDC", "USDC", 6, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 5],
    [8453, 2, "0x1deEfABEe758AAbdC29a542B24ca3b75aFD56765", "Gauntlet USDC Frontier", "USDC", 6, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", 0],
    [8453, 2, "0xbeef00f0A818894a2Cf111644A5098421611100E", "Steakhouse Prime ETH", "WETH", 18, "0x4200000000000000000000000000000000000006", 5],
    [8453, 2, "0xFeFeC33668E22677c4762d0853d56245a800ff08", "Gauntlet WETH Balanced", "WETH", 18, "0x4200000000000000000000000000000000000006", 0],
    [8453, 2, "0x94Af495DE1F56Aa5576dEB17986bDCeE5Dd9778D", "Gauntlet EURC Balanced", "EURC", 6, "0x60a3E35Cc302bFA44Cb288Bc5a4F316Fdb1adb42", 0],
    [1, 2, "0xbeef088055857739C12CD3765F20b7679Def0f51", "Steakhouse Prime USDC", "USDC", 6, "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 0],
    [1, 2, "0x8c106EEDAd96553e64287A5A6839c3Cc78afA3D0", "Gauntlet USDC Prime", "USDC", 6, "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 0],
    [1, 2, "0xbeeff2C5bF38f90e3482a8b19F12E5a6D2FCa757", "Steakhouse High Yield USDC", "USDC", 6, "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 5],
    [1, 2, "0x9a1D6bd5b8642C41F25e0958129B85f8E1176F3e", "Gauntlet USDC Frontier", "USDC", 6, "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", 0],
    [1, 2, "0xbeef003C68896c7D2c3c60d363e8d71a49Ab2bf9", "Steakhouse Prime USDT", "USDT", 6, "0xdAC17F958D2ee523a2206206994597C13D831ec7", 0],
    [1, 2, "0x43fCd85E8D9D003D515f886891B7C742AC9f92da", "Gauntlet WETH Prime", "WETH", 18, "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", 0],
    [1, 2, "0xbeef0046fcab1dE47E41fB75BB3dC4Dfc94108E3", "Steakhouse Prime ETH", "WETH", 18, "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2", 5],
    [42161, 1, "0x7c574174DA4b2be3f705c6244B4BfA0815a8B3Ed", "Gauntlet USDC Prime", "USDC", 6, "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", 10],
    [42161, 1, "0x5c0C306Aaa9F877de636f4d5822cA9F2E81563BA", "Steakhouse High Yield USDC", "USDC", 6, "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", 10],
    [10, 2, "0x3d63934715b6D4c4DFbBC1a00Fe2A2145079DD76", "Re7 WETH", "WETH", 18, "0x4200000000000000000000000000000000000006", 10],
  ].map(function (x) { return { chain: x[0], ver: x[1], vault: x[2], name: x[3], sym: x[4], dec: x[5], asset: x[6], cfee: x[7] }; });
  /* Vaults Kosmara (envoltorio Fee Wrapper de Morpho sobre una vault V2). Vacío hasta que se desplieguen:
     { chain, vault (dirección del envoltorio), name, sym, dec, asset, under (vault de debajo), kfee (comisión de Kosmara en %) } */
  var KZ = [
    { chain: 8453, vault: "0x6C10bf4e658C1e247f84d2190Ee59f26e9723919", name: "Kosmara USDC", sym: "USDC", dec: 6, asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", under: "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9", kfee: 10 },
  ];

  var SEL = { approve: "0x095ea7b3", allowance: "0xdd62ed3e", balanceOf: "0x70a08231", supply: "0x617ba037", withdrawAave: "0x69328dec",
    deposit4626: "0x6e553f65", withdraw4626: "0xb460af94", redeem4626: "0xba087652", convertToAssets: "0x07a2d13a", wrap: "0xd0e30db0" };
  function w(x) { var h = typeof x === "bigint" ? x.toString(16) : /^0x/i.test(String(x)) ? String(x).slice(2) : BigInt(x).toString(16); return h.toLowerCase().padStart(64, "0"); }
  function U(hex) { return hex && hex !== "0x" ? BigInt(hex.slice(0, 66)) : 0n; }
  function dstr(raw, dec) { raw = BigInt(raw); var s = raw.toString().padStart(dec + 1, "0"), i = s.slice(0, s.length - dec), f = s.slice(s.length - dec).replace(/0+$/, ""); return f ? i + "." + f : i; }
  function hx(v) { return "0x" + BigInt(v || 0).toString(16); }
  /* Datos públicos de vaults a través de la caché del worker de Kosmara (al instante); si falla, directo */
  var KZC = "https://kosmara-points.kosmarafi.workers.dev/cache";
  async function cres(u, b) {
    try { var r = await fetch(KZC, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ u: u, b: b == null ? null : b }) }); if (r.ok) { var t = await r.json(); return { ok: true, status: 200, json: async function () { return t; } }; } } catch (e) {}
    return fetch(u, b == null ? { headers: { accept: "application/json" } } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
  }
  async function gqlC(q, v) { var r = await cres(AAVE, { query: q, variables: v }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function gql(q, v) { var r = await fetch(AAVE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function mo(p) { var r = await cres(MORPHO + p); if (!r.ok) throw new Error("Morpho HTTP " + r.status); return r.json(); }
  async function calls(chain, L) { return G.kzEvmPos._calls(KEY[chain], L); }

  /* ---------- Rendimientos ---------- */
  var AM = null; /* mercados de Aave: { chainId: { market, reserves: { assetLower: reserva } } } */
  async function aaveMarkets() {
    var d = await gqlC("{markets(request:{chainIds:[" + AAVE_CH.join(",") + "]}){name address chain{chainId} reserves(request:{reserveType:SUPPLY}){underlyingToken{symbol address decimals imageUrl} aToken{address} acceptsNative{symbol} permitSupported isFrozen isPaused size{usd} usdExchangeRate supplyInfo{apy{value} supplyCapReached}}}}");
    var M = {}, out = [];
    (d.markets || []).forEach(function (m) {
      var c = m.chain.chainId; if (!KEY[c]) return; var core = AAVE_MK[m.name] === c, x = /^AaveV3(?:Ethereum|Base|Arbitrum|Optimism|BNB|Polygon|Plasma|Avalanche|Gnosis|Linea|Scroll|Sonic|ZkSync|Ink|Mantle|Soneium|Monad|Celo|Metis|XLayer)?(.*)$/.exec(m.name || ""), sub = core ? "" : (x && x[1] ? x[1] : m.name);
      var R0 = { market: m.address, reserves: {} }; if (core) M[c] = R0; AMM[String(m.address).toLowerCase()] = R0;
      (m.reserves || []).forEach(function (r) {
        var t = r.underlyingToken || {}, it = { pr: "Aave", chain: c, market: m.address, asset: t.address, sym: t.symbol, dec: t.decimals, img: t.imageUrl || "", aToken: r.aToken && r.aToken.address,
          native: r.acceptsNative ? r.acceptsNative.symbol : "", permit: !!r.permitSupported, apy: +r.supplyInfo.apy.value * 100, tvl: +r.size.usd, px: +r.usdExchangeRate || 0, capped: !!r.supplyInfo.supplyCapReached, off: r.isFrozen || r.isPaused,
          name: "Aave v3" + (sub ? " · " + sub : ""), sub: sub, key: core ? t.address : m.address + ":" + t.address };
        R0.reserves[String(t.address).toLowerCase()] = it;
        if (!it.off && !it.capped && it.tvl >= 1e5 && it.apy >= 0.01) out.push(it);
      });
    });
    AM = M;
    /* Aave V4: reservas de cada spoke (Main, Lido, EtherFi…) en las redes donde Kosmara deposita */
    try {
      var d4 = await g4C("query($r:ReservesRequest!){reserves(request:$r){id onChainId canSupply status{paused frozen active} chain{chainId} spoke{displayName address} asset{underlying{address info{symbol decimals icon}}} summary{supplyApy{normalized} supplied{exchange{value}} suppliable{amount{value}}}}}", { r: { query: { chainIds: Object.keys(KEY).map(Number) } } });
      (d4.reserves || []).forEach(function (r) {
        var u = r.asset.underlying, i = u.info || {}, c = r.chain.chainId, tvl = +r.summary.supplied.exchange.value || 0, ap = +r.summary.supplyApy.normalized || 0;
        if (!KEY[c] || !r.canSupply || r.status.paused || r.status.frozen || !r.status.active || tvl < 1e5 || ap < 0.01) return;
        if (r.summary.suppliable && !(+r.summary.suppliable.amount.value > 0)) return;
        out.push({ pr: "Aave", v4: true, chain: c, rid: r.onChainId, reserveId: r.id, spoke: r.spoke.address, market: r.spoke.address, asset: u.address, sym: i.symbol, dec: i.decimals, img: i.icon || "", native: "", apy: ap, tvl: tvl, px: 0,
          name: "Aave V4 · " + (r.spoke.displayName || ""), sub: "V4 · " + (r.spoke.displayName || ""), key: "v4:" + r.spoke.address + ":" + r.onChainId });
      });
    } catch (e) {}
    return out;
  }
  /* API de Aave V4 */
  async function g4C(q, v) { var r = await cres("https://api.v4.aave.com/graphql", { query: q, variables: v }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave V4: " + ((j.errors && j.errors[0] && j.errors[0].message) || "HTTP " + r.status)); return j.data; }
  async function g4(q, v) { var r = await fetch("https://api.v4.aave.com/graphql", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error((j.errors && j.errors[0] && j.errors[0].message) || "Aave V4"); return j.data; }
  /* "1.234" con dec decimales -> BigInt en unidades mínimas */
  function draw(v, dec) { var s = String(v || "0").split("."), f = (s[1] || "").slice(0, dec).padEnd(dec, "0"); return BigInt((s[0] || "0") + f); }
  var PX = {};
  async function price(chain, asset) { var k = chain + ":" + asset; if (PX[k] && Date.now() - PX[k].t < 600000) return PX[k].v; try { var j = await mo("/v0/tokens/" + k + "/price"), v = +(j.data && j.data.price) || 0; PX[k] = { v: v, t: Date.now() }; return v; } catch (e) { return PX[k] ? PX[k].v : 0; } }
  async function vaultStat(v) {
    var s = v.chain + ":" + v.vault, pre = v.ver === 1 ? "/v0/vaults-v1/" : "/v1/vaults-v2/";
    var R = await Promise.all([mo(pre + s + "/state").catch(function () { return {}; }), mo(pre + s + "/apy-averages?lookback=seven_days").catch(function () { return {}; }), price(v.chain, v.asset)]);
    var st = R[0].data || {}, ap = R[1].data || {}, ta = Number(st.total_assets || 0) / Math.pow(10, v.dec);
    /* Vault Kosmara recién creada: si Morpho aún no la indexa, rendimiento = el de la vault de debajo menos la comisión, y depósitos leídos de la red */
    if (v.under && ap.apy == null) {
      var u = await mo("/v1/vaults-v2/" + v.chain + ":" + v.under + "/apy-averages?lookback=seven_days").catch(function () { return {}; });
      if (u.data && u.data.apy != null) ap = { apy: u.data.apy * (1 - (v.kfee || 0) / 100) };
    }
    if (v.under) { try { ta = Number(U((await calls(v.chain, [[v.vault, "0x01e1d114"]]))[0])) / Math.pow(10, v.dec); } catch (e) {} }
    return Object.assign({}, v, { pr: v.kfee != null ? "Kosmara" : "Morpho", apy: ap.apy != null ? ap.apy * 100 : null, tvl: ta * (R[2] || 0), px: R[2] || 0 });
  }
  /* TVL leído directamente de la red (totalAssets), para actualizarlo justo después de un depósito o retirada */
  async function tvlOf(v) { var ta = Number(U((await calls(v.chain, [[v.vault, "0x01e1d114"]]))[0])) / Math.pow(10, v.dec), px = v.px || await price(v.chain, v.asset); return ta * (px || 0); }
  /* Fluid (Instadapp) Lending: sus fTokens son vaults ERC-4626 normales (depositar, retirar, historial y ganancias igual que Morpho) */
  var FLC = null;
  async function fluidVaults() {
    if (FLC && Date.now() - FLC.t < 300000) return FLC.L;
    var out = [];
    await Promise.all([1, 8453, 42161, 56, 137, 9745].filter(function (c) { return KEY[c]; }).map(async function (c) {
      try { var r = await cres("https://api.fluid.instadapp.io/v2/lending/" + c + "/tokens"), j = await r.json(), L = Array.isArray(j) ? j : (j && j.data) || [];
        L.forEach(function (t) { var a = t.asset || {}, dec = +a.decimals || +t.decimals || 18, px = +a.price || 0, tvl = Number(t.totalAssets || 0) / Math.pow(10, dec) * px, apy = (+t.totalRate || (+t.supplyRate || 0) + (+t.rewardsRate || 0)) / 100;
          if (t.isNativeUnderlying || !t.address || !t.assetAddress || tvl < 1e6 || !(apy >= 0.3)) return;
          out.push({ pr: "Fluid", chain: c, vault: t.address, name: "Fluid " + (a.symbol || ""), sym: a.symbol || "", dec: dec, asset: t.assetAddress, img: a.logoUrl || "", apy: apy, tvl: tvl, px: px, cfee: 0 }); });
      } catch (e) {}
    }));
    FLC = { t: Date.now(), L: out }; return out;
  }
  async function morphoVaults() { return (await Promise.all(MV.concat(KZ).map(function (v) { return vaultStat(v).catch(function () { return null; }); }))).filter(function (x) { return x && x.apy != null && x.apy > 0; }); }

  /* ---------- Posiciones del usuario ---------- */
  var VD = {}; /* detalle de vaults fuera de la lista */
  function find(chain, vault) { vault = String(vault).toLowerCase(); return MV.concat(KZ).filter(function (v) { return v.chain === chain && v.vault.toLowerCase() === vault; })[0]; }
  async function positions(owner) {
    var out = [];
    /* Aave: depósitos y préstamos en todos los mercados y redes que tiene Aave (no solo en los que se puede depositar desde Kosmara). */
    var A = (async function () {
      if (!AM) await aaveMarkets();
      if (!AMK) { var dm = await gql("{markets(request:{chainIds:[" + AAVE_CH.join(",") + "]}){name address chain{chainId}}}"); AMK = (dm.markets || []).map(function (m) { return { address: m.address, chainId: m.chain.chainId, name: m.name }; }); }
      var mk = AMK.map(function (m) { return { address: m.address, chainId: m.chainId }; }), nm = {};
      AMK.forEach(function (m) { nm[m.chainId + ":" + m.address.toLowerCase()] = m.name; });
      var mn = function (m) { var n = nm[m.chain.chainId + ":" + String(m.address).toLowerCase()] || "", x = /AaveV3(?:Ethereum|Base|Arbitrum|Optimism|BNB|Polygon|Avalanche|Gnosis|Linea|Scroll|Sonic|ZkSync|Plasma|Ink|Mantle|Soneium|Monad|Celo|Metis|XLayer|MegaETH)?(.*)$/.exec(n); return "Aave v3" + (x && x[1] ? " " + x[1] : ""); };
      var S1 = gql("query($r:UserSuppliesRequest!){userSupplies(request:$r){market{address chain{chainId}} currency{symbol address decimals imageUrl} balance{amount{value raw} usd} apy{value}}}", { r: { markets: mk, user: owner } }).then(function (d) {
        (d.userSupplies || []).forEach(function (x) {
          var c = x.market.chain.chainId, mm = AMM[String(x.market.address).toLowerCase()], own = !!mm, r = own && mm.reserves[String(x.currency.address).toLowerCase()] || {};
          if (!(+x.balance.amount.value > 0)) return;
          out.push({ pr: "Aave", chain: c, market: x.market.address, asset: x.currency.address, sym: x.currency.symbol, dec: x.currency.decimals, img: x.currency.imageUrl || "", native: r.native || "",
            amt: +x.balance.amount.value, raw: x.balance.amount.raw, usd: +x.balance.usd, apy: +x.apy.value * 100, key: r.key || "", name: mn(x.market), cn: CHN[c] || "", ro: !own });
        });
      });
      var S2 = gql("query($r:UserBorrowsRequest!){userBorrows(request:$r){market{address chain{chainId}} currency{symbol address decimals imageUrl} debt{amount{value} usd} apy{value}}}", { r: { markets: mk, user: owner } }).then(function (d) {
        (d.userBorrows || []).forEach(function (x) {
          if (!(+x.debt.amount.value > 0)) return;
          var c = x.market.chain.chainId;
          out.push({ pr: "Aave", kind: "borrow", ro: true, chain: c, market: x.market.address, asset: x.currency.address, sym: x.currency.symbol, dec: x.currency.decimals, img: x.currency.imageUrl || "",
            amt: +x.debt.amount.value, usd: +x.debt.usd, apy: +x.apy.value * 100, name: mn(x.market), cn: CHN[c] || "" });
        });
      }).catch(function () {});
      await S1; await S2;
    })().catch(function (e) { out.err = (out.err || []).concat(["Aave"]); });
    /* Aave V4 (hubs y spokes, API propia): depósitos y préstamos, solo lectura */
    var A4 = (async function () {
      var E4 = "https://api.v4.aave.com/graphql", g4 = async function (q, v) { var r = await fetch(E4, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, variables: v }) }), j = await r.json(); if (!r.ok || j.errors) throw new Error("Aave V4"); return j.data; };
      if (!A4C) { try { A4C = ((await g4("{chains(request:{query:{filter:ALL}}){chainId isTestnet}}")).chains || []).filter(function (c) { return !c.isTestnet; }).map(function (c) { return c.chainId; }); } catch (e) { A4C = [1, 8453, 43114, 5042]; } }
      var rq = { r: { query: { userChains: { user: owner, chainIds: A4C } } } };
      var R = await Promise.all([
        g4("query($r:UserSuppliesRequest!){userSupplies(request:$r){reserve{onChainId chain{chainId name} spoke{displayName address} summary{supplyApy{normalized} rewards{__typename ... on MerklBorrowReward{userEffectiveDiscountApy{normalized} userEligible endDate} ... on MerklSupplyReward{userEffectiveExtraApy{normalized} userEligible endDate}}}} isCollateral balance{amount{value} exchange{value} token{address info{symbol decimals}}} interest{exchange{value}} isCollateral}}", rq),
        g4("query($r:UserPositionsRequest!){userPositions(request:$r){spoke{displayName chain{chainId name}} netBalance{current{value}} totalSupplied{current{value}} totalDebt{current{value}} netApy{normalized} netAccruedInterest{value} healthFactor{current}}}", { r: { user: owner, filter: { chainIds: A4C } } }).catch(function () { return {}; }),
        g4("query($r:UserBorrowsRequest!){userBorrows(request:$r){reserve{chain{chainId name} spoke{displayName} summary{borrowApy{normalized} rewards{__typename ... on MerklBorrowReward{userEffectiveDiscountApy{normalized} userEligible endDate} ... on MerklSupplyReward{userEffectiveExtraApy{normalized} userEligible endDate}}}} debt{amount{value} exchange{value} token{address info{symbol decimals}}} interest{exchange{value}}}}", rq).catch(function () { return {}; })]);
      /* Recompensas de Merkl que aplican a este usuario: suman al rendimiento del depósito o rebajan el interés del préstamo */
      var rw = function (x, k) { var t = 0, end = ""; (x.reserve.summary.rewards || []).forEach(function (r) { var v = r[k]; if (r.userEligible && v && +v.normalized > 0) { t += +v.normalized; end = end || r.endDate || ""; } }); return { v: t, end: end }; };
      (R[0].userSupplies || []).forEach(function (x) { var b = x.balance, t = b.token, i = t.info || {}; if (!(+b.amount.value > 0)) return;
        out.push({ pr: "Aave", v4: true, col: !!x.isCollateral, name: "Aave V4 · " + (x.reserve.spoke.displayName || ""), ro: !KEY[x.reserve.chain.chainId], rid: x.reserve.onChainId, spoke: x.reserve.spoke.address, key: "v4:" + x.reserve.spoke.address + ":" + x.reserve.onChainId, raw: draw(b.amount.value, i.decimals).toString(), native: "", chain: x.reserve.chain.chainId, cn: x.reserve.chain.name, asset: t.address, sym: i.symbol, dec: i.decimals, amt: +b.amount.value, usd: +b.exchange.value, apy: +x.reserve.summary.supplyApy.normalized, name: "Aave V4 · " + (x.reserve.spoke.displayName || ""), col: !!x.isCollateral });
        var e = rw(x, "userEffectiveExtraApy"), o = out[out.length - 1]; o.int = x.interest ? +x.interest.exchange.value : null; if (e.v > 0) { o.base = o.apy; o.rw = e.v; o.rwEnd = e.end; o.apy = o.base + e.v; } });
      /* Resumen de cada posición de V4 (balance, APY, intereses netos, factor de salud) */
      out.v4 = (R[1].userPositions || []).filter(function (p) { return +p.totalSupplied.current.value > 0 || +p.totalDebt.current.value > 0; }).map(function (p) {
        return { name: "Aave V4 · " + (p.spoke.displayName || ""), chain: p.spoke.chain.chainId, cn: p.spoke.chain.name, net: +p.netBalance.current.value, sup: +p.totalSupplied.current.value, debt: +p.totalDebt.current.value,
          apy: p.netApy ? +p.netApy.normalized : null, acc: p.netAccruedInterest ? +p.netAccruedInterest.value : null, hf: p.healthFactor && p.healthFactor.current != null ? +p.healthFactor.current : null }; });
      (R[2].userBorrows || []).forEach(function (x) { var b = x.debt, t = b.token, i = t.info || {}; if (!(+b.amount.value > 0)) return;
        out.push({ pr: "Aave", v4: true, ro: true, kind: "borrow", chain: x.reserve.chain.chainId, cn: x.reserve.chain.name, asset: t.address, sym: i.symbol, dec: i.decimals, amt: +b.amount.value, usd: +b.exchange.value, apy: +x.reserve.summary.borrowApy.normalized, name: "Aave V4 · " + (x.reserve.spoke.displayName || "") });
        var e = rw(x, "userEffectiveDiscountApy"), o = out[out.length - 1]; o.int = x.interest ? +x.interest.exchange.value : null; if (e.v > 0) { o.base = o.apy; o.rw = e.v; o.rwEnd = e.end; o.apy = Math.max(0, o.base - e.v); } });
    })().catch(function () { out.err = (out.err || []).concat(["Aave V4"]); });
    var M = (async function () {
      var R = await Promise.all([mo("/v0/vaults-v1/users/" + owner + "/positions?limit=100"), mo("/v0/vaults-v2/users/" + owner + "/positions?limit=100")]);
      var L = [];
      R.forEach(function (j, i) { (j.data || []).forEach(function (p) { if (p.chain_id !== 56 && BigInt(p.shares || 0) > 0n) L.push({ ver: i + 1, chain: p.chain_id, vault: p.vault_address, shares: p.shares, assets: p.assets }); }); });
      await Promise.all(L.map(async function (p) {
        var v = find(p.chain, p.vault);
        /* Las vaults Kosmara se leen de la red más abajo; aquí se saltan para no salir dos veces */
        if (v && v.kfee != null) return;
        if (!v) { var k = p.chain + ":" + p.vault; if (!VD[k]) { var d = (await mo((p.ver === 1 ? "/v0/vaults-v1/" : "/v0/vaults-v2/") + k)).data || {}; VD[k] = { chain: p.chain, ver: p.ver, vault: p.vault, name: d.name || "Vault", sym: (d.asset || {}).symbol || "", dec: (d.asset || {}).decimals || 18, asset: (d.asset || {}).address }; } v = VD[k]; }
        var px = await price(p.chain, v.asset), amt = Number(p.assets) / Math.pow(10, v.dec);
        out.push(Object.assign({}, v, { pr: "Morpho", shares: p.shares, amt: amt, usd: amt * px, ro: !KEY[p.chain] }));
      }));
    })().catch(function () { out.err = (out.err || []).concat(["Morpho"]); });
    /* Vaults Kosmara: la API de Morpho no las incluye en las posiciones, se leen de la red */
    var K = Promise.all(KZ.map(async function (v) {
      var r = await calls(v.chain, [[v.vault, SEL.balanceOf + w(owner)]]), sh = U(r[0]); if (sh <= 0n) return;
      var a = U((await calls(v.chain, [[v.vault, SEL.convertToAssets + w(sh)]]))[0]), px = await price(v.chain, v.asset), amt = Number(a) / Math.pow(10, v.dec);
      out.push(Object.assign({}, v, { pr: "Kosmara", shares: sh.toString(), amt: amt, usd: amt * px }));
    })).catch(function () {});
    /* Recompensas de Merkl pendientes de reclamar (las de Aave y cualquier otra campaña) */
    var MK = (async function () {
      var j = [].concat.apply([], await Promise.all([1, 8453, 42161, 10, 56, 43114].map(function (c) { return fetch("https://api.merkl.xyz/v4/users/" + owner + "/rewards?chainId=" + c).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); }))), T = {};
      (Array.isArray(j) ? j : []).forEach(function (c) { (c.rewards || []).forEach(function (x) { var t = x.token || {}, d = Math.pow(10, t.decimals || 18), cl = (Number(x.amount) - Number(x.claimed)) / d, pe = Number(x.pending || 0) / d; if (cl <= 0 && pe <= 0) return;
        var k = (c.chain && c.chain.id) + ":" + t.address, o = T[k] || (T[k] = { sym: t.symbol, chain: c.chain && c.chain.id, amt: 0, pend: 0, px: +t.price || 0 }); o.amt += cl; o.pend += pe; }); });
      out.mk = Object.keys(T).map(function (k) { var o = T[k]; o.usd = o.amt * o.px; o.pusd = o.pend * o.px; return o; }).filter(function (o) { return o.usd >= 0.01 || o.pusd >= 0.01; }).sort(function (a, b) { return b.usd - a.usd; });
    })().catch(function () {});
    /* Fluid: se lee de la red cuánto tiene el usuario en cada fToken */
    var FP = (async function () {
      var L = await fluidVaults(), by = {}; L.forEach(function (v) { (by[v.chain] = by[v.chain] || []).push(v); });
      await Promise.all(Object.keys(by).map(async function (c) { c = +c; var vs = by[c], r = await calls(c, vs.map(function (v) { return [v.vault, SEL.balanceOf + w(owner)]; }));
        var has = vs.map(function (v, i) { return { v: v, sh: U(r[i]) }; }).filter(function (x) { return x.sh > 0n; }); if (!has.length) return;
        var a = await calls(c, has.map(function (x) { return [x.v.vault, SEL.convertToAssets + w(x.sh)]; }));
        has.forEach(function (x, i) { var amt = Number(U(a[i])) / Math.pow(10, x.v.dec); out.push(Object.assign({}, x.v, { shares: x.sh.toString(), amt: amt, usd: amt * (x.v.px || 0) })); }); }));
    })().catch(function () { out.err = (out.err || []).concat(["Fluid"]); });
    await Promise.all([A, A4, M, K, MK, FP]);
    return out;
  }

  /* ---------- Transacciones ---------- */
  function approveData(spender, amt) { return SEL.approve + w(spender) + w(amt); }
  async function allowance(chain, token, owner, spender) { return U((await calls(chain, [[token, SEL.allowance + w(owner) + w(spender)]]))[0]); }
  async function balance(chain, token, owner) { return U((await calls(chain, [[token, SEL.balanceOf + w(owner)]]))[0]); }
  /* Depósito: devuelve { spender, to, data, value } (spender = a quién hay que dar permiso; vacío si se paga en nativo) */
  async function depositTx(it, owner, raw, useNative) {
    raw = BigInt(raw);
    if (it.v4) return { spender: it.spoke, token: it.asset, to: it.spoke, data: "0x852a56a5" + w(it.rid) + w(raw) + w(owner), value: "0x0" };
    if (it.pr === "Aave") {
      if (!useNative) return { spender: it.market, token: it.asset, to: it.market, data: SEL.supply + w(it.asset) + w(raw) + w(owner) + w(0), value: "0x0" };
      var d = await gql("query($r:SupplyRequest!){supply(request:$r){__typename ...on TransactionRequest{to data value} ...on ApprovalRequired{originalTransaction{to data value}} ...on InsufficientBalanceError{required{value}}}}",
        { r: { market: it.market, chainId: it.chain, sender: owner, amount: { native: dstr(raw, 18) } } });
      var s = d.supply; if (s.__typename === "InsufficientBalanceError") throw new Error("No tienes saldo suficiente.");
      var t = s.__typename === "ApprovalRequired" ? s.originalTransaction : s; return { spender: "", to: t.to, data: t.data, value: hx(t.value) };
    }
    return { spender: it.vault, token: it.asset, to: it.vault, data: SEL.deposit4626 + w(raw) + w(owner), value: "0x0" };
  }
  /* Retirada: pct 1-100. Devuelve una lista de pasos [{to,data,value,why}] */
  async function withdrawTxs(p, owner, pct, toNative) {
    if (p.v4) { var mx = pct >= 100, r4 = mx ? 0n : BigInt(p.raw) * BigInt(pct) / 100n; return [{ to: p.spoke, data: "0x0ad58d2f" + w(p.rid) + (mx ? "7" + "f".repeat(63) : w(r4)) + w(owner), value: "0x0" }]; }
    if (p.pr === "Aave") {
      var max = pct >= 100, raw = max ? 0n : BigInt(p.raw) * BigInt(pct) / 100n;
      if (!toNative) return [{ to: p.market, data: SEL.withdrawAave + w(p.asset) + (max ? "f".repeat(64) : w(raw)) + w(owner), value: "0x0" }];
      var v = max ? { max: true } : { exact: dstr(raw, p.dec) };
      var d = await gql("query($r:WithdrawRequest!){withdraw(request:$r){__typename ...on TransactionRequest{to data value} ...on ApprovalRequired{approval{to data} originalTransaction{to data value}} ...on InsufficientBalanceError{required{value}}}}",
        { r: { market: p.market, chainId: p.chain, sender: owner, amount: { native: { value: v } } } });
      var s = d.withdraw; if (s.__typename === "InsufficientBalanceError") throw new Error("No hay suficiente para retirar.");
      if (s.__typename === "ApprovalRequired") return [{ to: s.approval.to, data: s.approval.data, value: "0x0", why: "permiso" }, { to: s.originalTransaction.to, data: s.originalTransaction.data, value: hx(s.originalTransaction.value) }];
      return [{ to: s.to, data: s.data, value: hx(s.value) }];
    }
    var sh = await balance(p.chain, p.vault, owner);
    if (pct >= 100) return [{ to: p.vault, data: SEL.redeem4626 + w(sh) + w(owner) + w(owner), value: "0x0" }];
    return [{ to: p.vault, data: SEL.redeem4626 + w(sh * BigInt(pct) / 100n) + w(owner) + w(owner), value: "0x0" }];
  }

  /* ---------- Historial de APY (7, 30 o 90 días) y lo ganado por el usuario ---------- */
  /* RPC con estado histórico (los públicos de publicnode no lo dan en todas las redes) y segundos por bloque */
  var HR = { 1: ["https://mainnet.gateway.tenderly.co", "https://eth.drpc.org", "https://rpc.mevblocker.io"], 8453: ["https://base.gateway.tenderly.co", "https://mainnet.base.org", "https://base.drpc.org"], 10: ["https://mainnet.optimism.io", "https://optimism.gateway.tenderly.co", "https://optimism.drpc.org"], 42161: ["https://arbitrum.gateway.tenderly.co", "https://arbitrum-one.public.blastapi.io"] };
  var BT = { 1: 12, 8453: 0.2, 10: 2, 42161: 0.29 }, BS = { 1: "https://eth.blockscout.com", 8453: "https://base.blockscout.com", 10: "https://optimism.blockscout.com", 42161: "https://arbitrum.blockscout.com" };
  async function hrpc(chain, body) {
    var CK = chain === 1 ? 3 : 8; if (body.length > CK) { var acc = []; for (var c0 = 0; c0 < body.length; c0 += CK) acc = acc.concat(await hrpc(chain, body.slice(c0, c0 + CK)).catch(function () { return body.slice(c0, c0 + CK).map(function () { return null; }); })); if (acc.every(function (x) { return x == null; })) throw new Error("Sin RPC"); return acc; }
    var L = HR[chain] || [], o = body.map(function () { return null; }), got = false;
    for (var i = 0; i < L.length; i++) {
      var miss = body.filter(function (b, k) { return o[k] == null; }); if (!miss.length) break;
      try { var r = await fetch(L[i], { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(miss) }), j = await r.json(); if (!Array.isArray(j)) continue;
        j.forEach(function (x) { if (x && !x.error && x.result != null) { var k = body.findIndex(function (b) { return b.id === x.id; }); if (k >= 0) { o[k] = x.result; got = true; } } }); } catch (e) {}
    }
    if (!got) throw new Error("Sin RPC");
    return o;
  }
  var AH = {}, BTM = {};
  /* Puntos {t (ms), apy (%)} de la vault en los últimos d días; avg = rendimiento medio del periodo */
  async function apyHist(p, d) {
    var k = (p.pr === "Aave" ? p.chain + ":" + p.market + ":" + p.asset : p.chain + ":" + p.vault) + ":" + d;
    if (AH[k] && Date.now() - AH[k].t < 1800000) return AH[k].v;
    var out = null;
    if (p.pr === "Aave" && !p.v4) {
      var win = d <= 7 ? "LAST_WEEK" : d <= 30 ? "LAST_MONTH" : "LAST_SIX_MONTHS", cut = Date.now() - d * 864e5;
      var r = await gql("query($r:SupplyAPYHistoryRequest!){supplyAPYHistory(request:$r){date avgRate{value}}}", { r: { chainId: p.chain, market: p.market, underlyingToken: p.asset, window: win } });
      var P = (r.supplyAPYHistory || []).map(function (x) { return { t: Date.parse(x.date), apy: +x.avgRate.value * 100 }; }).filter(function (x) { return x.t >= cut && isFinite(x.apy); }).sort(function (a, b) { return a.t - b.t; });
      if (P.length > 60) { var st = Math.ceil(P.length / 60), Q = []; for (var i = 0; i < P.length; i += st) { var g = P.slice(i, i + st); Q.push({ t: g[g.length - 1].t, apy: g.reduce(function (s, x) { return s + x.apy; }, 0) / g.length }); } P = Q; }
      out = { pts: P, avg: P.length ? P.reduce(function (s, x) { return s + x.apy; }, 0) / P.length : null };
    } else if (p.vault && HR[p.chain]) {
      var n = d <= 7 ? 7 : d <= 30 ? 15 : 18, step = d / n, b = await hrpc(p.chain, [{ jsonrpc: "2.0", id: 0, method: "eth_getBlockByNumber", params: ["latest", false] }]), B = Number(BigInt(b[0].number)), T1 = Number(BigInt(b[0].timestamp)), one = w(10n ** 18n);
      /* segundos por bloque medidos en la propia red (Base y otras han cambiado su tiempo de bloque) */
      var bt = BTM[p.chain];
      if (!bt) { var back = Math.round(86400 / BT[p.chain]), b2 = await hrpc(p.chain, [{ jsonrpc: "2.0", id: 0, method: "eth_getBlockByNumber", params: ["0x" + Math.max(1, B - back).toString(16), false] }]); bt = (T1 - Number(BigInt(b2[0].timestamp))) / back; if (!(bt > 0)) bt = BT[p.chain]; BTM[p.chain] = bt; }
      var pts = [], now = T1 * 1000;
      for (var j = n; j >= 0; j--) pts.push({ t: now - j * step * 864e5, b: Math.max(1, Math.round(B - j * step * 86400 / bt)), lo: [0, 0], hi: [B, T1] });
      /* El tiempo de bloque cambia con los años: cada punto se ajusta a su fecha con falsa posición entre dos bloques conocidos */
      for (var it2 = 0; it2 < 7; it2++) {
        var bb = await hrpc(p.chain, pts.map(function (x, i) { return { jsonrpc: "2.0", id: i, method: "eth_getBlockByNumber", params: ["0x" + x.b.toString(16), false] }; })), moved = false;
        pts.forEach(function (x, i) { if (!bb[i]) return; var ts = Number(BigInt(bb[i].timestamp)), tg = x.t / 1000; x.ts = ts; if (Math.abs(ts - tg) < 3 * 3600) { x.ok = true; return; }
          if (ts < tg) x.lo = [x.b, ts]; else x.hi = [x.b, ts];
          var nb = x.lo[1] ? Math.round(x.lo[0] + (tg - x.lo[1]) * (x.hi[0] - x.lo[0]) / ((x.hi[1] - x.lo[1]) || 1)) : Math.round(x.b + (tg - ts) / bt);
          if (x.lo[1] && (nb <= x.lo[0] || nb >= x.hi[0])) nb = Math.round((x.lo[0] + x.hi[0]) / 2);
          nb = Math.max(1, Math.min(B, nb)); if (nb !== x.b) { x.b = nb; moved = true; } });
        if (!moved) break;
      }
      pts = pts.filter(function (x) { return x.ok; });
      pts.forEach(function (x) { if (x.ts) x.t = x.ts * 1000; });
      var res = [];
      for (var c = 0; c < pts.length; c += 8) {
        var part = pts.slice(c, c + 8);
        res = res.concat(await hrpc(p.chain, part.map(function (x, i) { return { jsonrpc: "2.0", id: i, method: "eth_call", params: [{ to: p.vault, data: SEL.convertToAssets + one }, "0x" + x.b.toString(16)] }; })));
      }
      var pp = pts.map(function (x, i) { return { t: x.t, v: Number(U(res[i])) }; }).filter(function (x) { return x.v > 0; }), P2 = [];
      for (var q = 1; q < pp.length; q++) { var dd = (pp[q].t - pp[q - 1].t) / 864e5, g2 = pp[q].v / pp[q - 1].v; if (dd < step * 0.4) continue; P2.push({ t: pp[q].t, apy: (Math.pow(g2, 365 / dd) - 1) * 100 }); }
      var tot = pp.length > 1 ? (Math.pow(pp[pp.length - 1].v / pp[0].v, 365 / ((pp[pp.length - 1].t - pp[0].t) / 864e5)) - 1) * 100 : null;
      out = { pts: P2, avg: tot };
    }
    if (out) AH[k] = { t: Date.now(), v: out };
    return out;
  }
  async function bsj(chain, path) { var r = await fetch(BS[chain] + path, { headers: { accept: "application/json" } }); if (!r.ok) throw new Error("Blockscout " + r.status); return r.json(); }
  var ER = {};
  /* Lo ganado en la vault: valor actual − (depositado − retirado), en unidades del token. null si no se puede saber con seguridad */
  async function earned(p, owner) {
    owner = String(owner).toLowerCase();
    var k = owner + ":" + (p.pr === "Aave" ? p.chain + ":" + p.market + ":" + p.asset : p.chain + ":" + p.vault);
    if (ER[k] && Date.now() - ER[k].t < 600000) return ER[k].v;
    var dep = 0, wd = 0, first = 0, v = null;
    if (p.pr === "Aave" && !p.v4) {
      var cur = null, a = String(p.asset).toLowerCase(), more = true, pages = 0;
      while (more && pages < 4) {
        var r = await gql("query($r:UserTransactionHistoryRequest!){userTransactionHistory(request:$r){items{__typename ... on UserSupplyTransaction{amount{amount{value}} reserve{underlyingToken{address}} timestamp} ... on UserWithdrawTransaction{amount{amount{value}} reserve{underlyingToken{address}} timestamp}} pageInfo{next}}}",
          { r: { market: p.market, chainId: p.chain, user: owner, filter: ["SUPPLY", "WITHDRAW"], orderBy: { date: "ASC" }, pageSize: "FIFTY", cursor: cur } });
        var h = r.userTransactionHistory || {};
        (h.items || []).forEach(function (x) { if (!x.reserve || String(x.reserve.underlyingToken.address).toLowerCase() !== a) return; var am = +x.amount.amount.value || 0, t = Date.parse(x.timestamp) || 0;
          if (x.__typename === "UserSupplyTransaction") { dep += am; if (!first || t < first) first = t; } else wd += am; });
        cur = h.pageInfo && h.pageInfo.next; more = !!cur; pages++;
      }
      if (dep > 0 && !more && p.amt - (dep - wd) > -0.005 * dep) v = { earn: p.amt - (dep - wd), dep: dep, wd: wd, since: first };
    } else if (p.vault && BS[p.chain]) {
      var vt = String(p.vault).toLowerCase(), as = String(p.asset).toLowerCase(), Z = "0x0000000000000000000000000000000000000000";
      var j = await bsj(p.chain, "/api/v2/addresses/" + owner + "/token-transfers?type=ERC-20&token=" + vt), T = j.items || [], ok = !j.next_page_params, txs = {};
      T.forEach(function (x) { var f = String((x.from || {}).hash).toLowerCase(), to = String((x.to || {}).hash).toLowerCase(), h = x.transaction_hash || x.tx_hash;
        if (f === Z && to === owner) txs[h] = "in"; else if (to === Z && f === owner) txs[h] = "out"; else ok = false;
        var t = Date.parse(x.timestamp) || 0; if (t && (!first || t < first)) first = t; });
      var H = Object.keys(txs);
      if (ok && H.length && H.length <= 30) {
        for (var i = 0; i < H.length; i++) {
          var tt = (await bsj(p.chain, "/api/v2/transactions/" + H[i] + "/token-transfers?type=ERC-20")).items || [], s = 0;
          tt.forEach(function (x) { var ta = String((x.token || {}).address_hash || (x.token || {}).address || "").toLowerCase(); if (ta !== as) return;
            var f = String((x.from || {}).hash).toLowerCase(), to = String((x.to || {}).hash).toLowerCase(), am = Number((x.total || {}).value || 0) / Math.pow(10, p.dec);
            if (txs[H[i]] === "in" && to === vt) s += am; if (txs[H[i]] === "out" && f === vt) s += am; });
          if (!(s > 0)) { ok = false; break; }
          if (txs[H[i]] === "in") dep += s; else wd += s;
        }
        if (ok && dep > 0 && p.amt - (dep - wd) > -0.005 * dep) v = { earn: p.amt - (dep - wd), dep: dep, wd: wd, since: first };
      }
    }
    ER[k] = { t: Date.now(), v: v };
    return v;
  }
  function wrapTx(chain, raw) { return { to: WETH[chain], data: SEL.wrap, value: hx(raw) }; }

  G.kzVault = { ready: true, version: "1.0.0", KEY: KEY, NET: NET, WETH: WETH, MV: MV, KZ: KZ, aaveMarkets: aaveMarkets, morphoVaults: morphoVaults, fluidVaults: fluidVaults, tvlOf: tvlOf, positions: positions,
    depositTx: depositTx, withdrawTxs: withdrawTxs, apyHist: apyHist, earned: earned, wrapTx: wrapTx, approveData: approveData, allowance: allowance, balance: balance, dstr: dstr, price: price, aave: function () { return AM; } };
})(typeof window !== "undefined" ? window : globalThis);
