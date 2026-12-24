/* Kosmara · Bitcoin
   Conectar una wallet de Bitcoin (Phantom, Xverse, UniSat u OKX), leer el saldo y firmar y enviar
   las transacciones (PSBT) que prepara Relay. Kosmara nunca toca las claves: firma siempre la wallet.
   - Saldo: API pública de mempool.space.
   - UniSat y OKX: firman, finalizan y envían ellas (signPsbt + pushPsbt).
   - Xverse: firma y envía (signPsbt con broadcast).
   - Phantom: firma; Kosmara finaliza la transacción y la envía a mempool.space. */
(function (G) {
  "use strict";
  var MS = "https://mempool.space/api";

  /* ---------- utilidades ---------- */
  function h2u(h) { h = String(h || "").replace(/^0x/i, ""); var u = new Uint8Array(h.length / 2); for (var i = 0; i < u.length; i++) u[i] = parseInt(h.substr(i * 2, 2), 16); return u; }
  function u2h(u) { var s = ""; for (var i = 0; i < u.length; i++) s += (u[i] < 16 ? "0" : "") + u[i].toString(16); return s; }
  function b2u(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function u2b(u) { var s = ""; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function toU8(x) { /* PSBT en hex, base64 o bytes → bytes */
    if (x instanceof Uint8Array) return x;
    if (x && x.buffer && typeof x.byteLength === "number") return new Uint8Array(x.buffer, x.byteOffset || 0, x.byteLength);
    if (Array.isArray(x)) return new Uint8Array(x);
    x = String(x || "").trim();
    if (/^(70736274ff)/i.test(x) && /^[0-9a-f]+$/i.test(x)) return h2u(x);
    return b2u(x);
  }
  function cat(L) { var n = 0; L.forEach(function (a) { n += a.length; }); var o = new Uint8Array(n), p = 0; L.forEach(function (a) { o.set(a, p); p += a.length; }); return o; }
  function vi(n) { if (n < 0xfd) return new Uint8Array([n]); if (n <= 0xffff) return new Uint8Array([0xfd, n & 255, n >> 8]); return new Uint8Array([0xfe, n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255]); }

  /* Lector de bytes */
  function R(u) { this.u = u; this.p = 0; }
  R.prototype.b = function (n) { if (this.p + n > this.u.length) throw new Error("PSBT incompleto"); var s = this.u.subarray(this.p, this.p + n); this.p += n; return s; };
  R.prototype.vi = function () { var f = this.b(1)[0]; if (f < 0xfd) return f; if (f === 0xfd) { var a = this.b(2); return a[0] | (a[1] << 8); } if (f === 0xfe) { var c = this.b(4); return (c[0] | (c[1] << 8) | (c[2] << 16)) + c[3] * 16777216; } var d = this.b(8); return (d[0] | (d[1] << 8) | (d[2] << 16)) + d[3] * 16777216; };
  R.prototype.vb = function () { return this.b(this.vi()); };

  /* Transacción sin firmar (formato antiguo, sin witness) */
  function parseTx(u) {
    var r = new R(u), t = { ver: r.b(4), ins: [], outs: [] }, n = r.vi(), i;
    if (n === 0) throw new Error("La transacción del PSBT viene con formato no admitido.");
    for (i = 0; i < n; i++) t.ins.push({ prev: r.b(36), script: r.vb(), seq: r.b(4) });
    var s0 = r.p, m = r.vi(); for (i = 0; i < m; i++) { r.b(8); r.vb(); }
    t.outRaw = u.subarray(s0, r.p); t.lock = r.b(4); return t;
  }
  /* Mapa de claves/valores del PSBT */
  function readMap(r) { var M = []; for (;;) { var kl = r.vi(); if (kl === 0) return M; var k = r.b(kl), v = r.vb(); M.push({ t: k[0], k: k, v: v }); } }
  function parsePsbt(u) {
    var r = new R(u), mg = r.b(5);
    if (u2h(mg) !== "70736274ff") throw new Error("No es un PSBT válido.");
    var g = readMap(r), tx0 = g.filter(function (x) { return x.t === 0; })[0]; if (!tx0) throw new Error("El PSBT no trae la transacción.");
    var tx = parseTx(tx0.v), ins = [], i;
    for (i = 0; i < tx.ins.length; i++) ins.push(readMap(r));
    return { tx: tx, ins: ins };
  }
  function get(M, t) { return M.filter(function (x) { return x.t === t; })[0]; }
  /* Script de salida de cada entrada (para saber cuáles firma el usuario) */
  function inScript(M) { var w = get(M, 1); if (!w) return null; var r = new R(w.v); r.b(8); return u2h(r.vb()); }

  /* Finaliza un PSBT ya firmado y devuelve la transacción en hex, lista para enviar */
  function finalize(u) {
    var P = parsePsbt(toU8(u)), tx = P.tx, wit = [], hasW = false;
    var ins = tx.ins.map(function (inp, i) {
      var M = P.ins[i], fs = get(M, 7), fw = get(M, 8), ss = new Uint8Array(0), w = null;
      if (fs || fw) { if (fs) ss = fs.v; if (fw) w = fw.v; }
      else {
        var tk = get(M, 0x13), ps = get(M, 2), rs = get(M, 4);
        if (tk) w = cat([vi(1), vi(tk.v.length), tk.v]);
        else if (ps && !get(M, 1) && !rs) { var pk0 = ps.k.subarray(1); ss = cat([new Uint8Array([ps.v.length]), ps.v, new Uint8Array([pk0.length]), pk0]); } /* P2PKH antiguo */
        else if (ps) { var pk = ps.k.subarray(1); w = cat([vi(2), vi(ps.v.length), ps.v, vi(pk.length), pk]); }
        else throw new Error("Falta la firma de una entrada; vuelve a firmar en tu wallet.");
        if (rs) ss = cat([new Uint8Array([rs.v.length]), rs.v]); /* P2SH-P2WPKH: el scriptSig empuja el redeemScript */
      }
      if (w) hasW = true; wit.push(w || new Uint8Array([0]));
      if (!(fs || fw) && !w && !ss.length) throw new Error("Falta la firma de una entrada.");
      return cat([inp.prev, vi(ss.length), ss, inp.seq]);
    });
    var L = [tx.ver]; if (hasW) L.push(new Uint8Array([0, 1]));
    L.push(vi(ins.length)); ins.forEach(function (x) { L.push(x); }); L.push(tx.outRaw);
    if (hasW) wit.forEach(function (x) { L.push(x); });
    L.push(tx.lock); return u2h(cat(L));
  }
  async function broadcast(hex) {
    var r = await fetch(MS + "/tx", { method: "POST", body: hex }), t = await r.text();
    if (!r.ok) throw new Error("La red de Bitcoin rechazó la transacción: " + t.slice(0, 160));
    return t.trim();
  }

  /* ---------- wallets ---------- */
  var W = [
    { id: "ph", n: "Phantom", get: function () { var p = G.phantom && G.phantom.bitcoin; return p && p.isPhantom !== false && p.requestAccounts ? p : null; } },
    { id: "xv", n: "Xverse", get: function () { return (G.XverseProviders && G.XverseProviders.BitcoinProvider) || (G.BitcoinProvider && G.BitcoinProvider.request ? G.BitcoinProvider : null); } },
    { id: "us", n: "UniSat", get: function () { return G.unisat && G.unisat.requestAccounts ? G.unisat : null; } },
    { id: "okx", n: "OKX Wallet", get: function () { return G.okxwallet && G.okxwallet.bitcoin ? G.okxwallet.bitcoin : null; } },
    { id: "lt", n: "Leather", get: function () { return G.LeatherProvider && G.LeatherProvider.request ? G.LeatherProvider : null; } },
    { id: "me", n: "Magic Eden", get: function () { var p = G.magicEden && G.magicEden.bitcoin; return p && p.isMagicEden !== false && p.connect ? p : null; } },
    { id: "bg", n: "Bitget Wallet", get: function () { return G.bitkeep && G.bitkeep.unisat && G.bitkeep.unisat.requestAccounts ? G.bitkeep.unisat : null; } },
    { id: "wc", n: "WalletConnect", get: function () { return G.KZ_WC_PID ? { wc: true } : null; } }
  ];
  /* Magic Eden usa el formato antiguo de Sats Connect: la petición va en un JWT sin firmar */
  function jwt(o) { var b = function (x) { return btoa(unescape(encodeURIComponent(JSON.stringify(x)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); }; return b({ typ: "JWT", alg: "none" }) + "." + b(o) + "."; }
  /* WalletConnect (Bitcoin): necesita el ID de proyecto de Reown en window.KZ_WC_PID */
  var WC = { p: null, acct: "" }, WCC = "bip122:000000000019d6689c085ae165831e93";
  async function wcProv() {
    if (WC.p) return WC.p;
    var M = await import("https://cdn.jsdelivr.net/npm/@walletconnect/universal-provider@2/+esm"), UP = M.default || M.UniversalProvider;
    WC.p = await UP.init({ projectId: G.KZ_WC_PID, metadata: { name: "Kosmara", description: "DeFi sin custodia", url: location.origin, icons: [location.origin + "/icons/icon-192.png"] } });
    WC.p.on("display_uri", function (u) { try { if (G.kzBtcWcUri) G.kzBtcWcUri(u); } catch (e) {} });
    return WC.p;
  }
  function wallet(id) { return W.filter(function (w) { return w.id === id; })[0] || null; }
  function list() { return W.map(function (w) { return { id: w.id, n: w.n, on: !!w.get() }; }); }
  function okAddr(a) { a = String(a || "").trim(); return /^bc1[02-9ac-hj-np-z]{11,71}$/.test(a) || /^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/.test(a); }
  async function xvReq(p, m, params) { var r = await p.request(m, params); if (r && r.error) throw new Error(r.error.message || "Xverse rechazó la petición"); return r && r.result !== undefined ? r.result : r; }

  async function connect(id) {
    var w = wallet(id), p = w && w.get(); if (!p) throw new Error((w ? w.n : "La wallet") + " no está en este navegador.");
    var a = "", pub = "", ty = "";
    if (id === "ph") {
      var L = await p.requestAccounts(), x = (L || []).filter(function (q) { return q.purpose === "payment"; })[0] || (L || []).filter(function (q) { return q.addressType === "p2wpkh"; })[0] || (L || [])[0];
      if (x) { a = x.address; pub = x.publicKey || ""; ty = x.addressType || ""; }
    } else if (id === "xv") {
      var res;
      try { res = await xvReq(p, "getAccounts", { purposes: ["payment"], message: "Kosmara quiere ver tu dirección de Bitcoin para usarla en DeFi." }); }
      catch (e) { res = await xvReq(p, "wallet_connect", { addresses: ["payment"], message: "Kosmara quiere ver tu dirección de Bitcoin para usarla en DeFi." }); }
      var A = Array.isArray(res) ? res : (res && res.addresses) || [], y = A.filter(function (q) { return q.purpose === "payment"; })[0] || A[0];
      if (y) { a = y.address; pub = y.publicKey || ""; ty = y.addressType || ""; }
    } else if (id === "us") {
      var U = await p.requestAccounts(); a = (U || [])[0] || ""; try { pub = await p.getPublicKey(); } catch (e) {}
      try { var net = await p.getNetwork(); if (net && net !== "livenet") throw new Error("Pon UniSat en la red principal de Bitcoin (livenet)."); } catch (e) { if (/livenet/.test(e.message)) throw e; }
    } else if (id === "okx") {
      var o = await p.connect(); a = (o && o.address) || ""; pub = (o && o.publicKey) || "";
    } else if (id === "bg") {
      var Bg = await p.requestAccounts(); a = (Bg || [])[0] || ""; try { pub = await p.getPublicKey(); } catch (e) {}
    } else if (id === "lt") {
      var lr = await xvReq(p, "getAddresses"), LA = (lr && lr.addresses) || [], la = LA.filter(function (q) { return q.symbol === "BTC" && q.type === "p2wpkh"; })[0] || LA.filter(function (q) { return q.symbol === "BTC"; })[0];
      if (la) { a = la.address; pub = la.publicKey || ""; ty = la.type || ""; }
    } else if (id === "me") {
      var mr = await p.connect(jwt({ purposes: ["payment", "ordinals"], message: "Kosmara quiere ver tu dirección de Bitcoin para usarla en DeFi.", network: { type: "Mainnet" } }));
      var MA = (mr && mr.addresses) || [], ma = MA.filter(function (q) { return q.purpose === "payment"; })[0] || MA[0];
      if (ma) { a = ma.address; pub = ma.publicKey || ""; }
    } else if (id === "wc") {
      var P = await wcProv(), ses = P.session;
      if (!ses) ses = await P.connect({ optionalNamespaces: { bip122: { methods: ["getAccountAddresses", "signPsbt", "sendTransfer"], chains: [WCC], events: [] } } });
      try { if (G.kzBtcWcUri) G.kzBtcWcUri(""); } catch (e) {}
      var ac = ((((ses || {}).namespaces || {}).bip122 || {}).accounts || [])[0] || ""; WC.acct = ac.split(":").pop();
      try { var gr = await P.request({ method: "getAccountAddresses", params: { account: WC.acct, intentions: ["payment"] } }, WCC); var g0 = (gr || []).filter(function (q) { return !q.intention || q.intention === "payment"; })[0]; if (g0) { a = g0.address; pub = g0.publicKey || ""; } } catch (e) {}
      if (!a) a = WC.acct;
    }
    if (!okAddr(a)) throw new Error("La wallet no devolvió una dirección de Bitcoin de la red principal.");
    return { id: id, n: w.n, a: a, pub: pub, ty: ty };
  }

  /* Saldo en BTC (confirmado y pendiente) */
  async function balance(a) {
    var j = await (await fetch(MS + "/address/" + encodeURIComponent(a))).json(), c = j.chain_stats || {}, m = j.mempool_stats || {};
    return ((c.funded_txo_sum || 0) - (c.spent_txo_sum || 0) + (m.funded_txo_sum || 0) - (m.spent_txo_sum || 0)) / 1e8;
  }
  async function price() { try { var j = await (await fetch("https://coins.llama.fi/prices/current/coingecko:bitcoin")).json(); return +((j.coins || {})["coingecko:bitcoin"] || {}).price || 0; } catch (e) { return 0; } }

  /* Firma y envía un PSBT (hex o base64) desde la dirección "addr". Devuelve el txid. */
  async function signSend(id, psbt, addr) {
    var w = wallet(id), p = w && w.get(); if (!p) throw new Error("Abre Kosmara donde tengas " + (w ? w.n : "tu wallet de Bitcoin") + ".");
    var u = toU8(psbt), P = parsePsbt(u), idx = [];
    P.ins.forEach(function (M, i) { idx.push(i); });
    if (!idx.length) throw new Error("La transacción no tiene entradas.");
    var hex = u2h(u), b64 = u2b(u);
    if (id === "us" || id === "okx" || id === "bg") {
      var s = await p.signPsbt(hex, { autoFinalized: true, toSignInputs: idx.map(function (i) { return { index: i, address: addr }; }) });
      var tid = await p.pushPsbt(s); return String(tid && tid.txid || tid);
    }
    if (id === "xv") {
      var si = {}; si[addr] = idx;
      var r = await xvReq(p, "signPsbt", { psbt: b64, signInputs: si, broadcast: true });
      if (r && r.txid) return r.txid;
      if (r && r.psbt) return await broadcast(finalize(r.psbt));
      throw new Error("Xverse no devolvió la transacción.");
    }
    if (id === "ph") {
      var sg = await p.signPSBT(u, { inputsToSign: [{ address: addr, signingIndexes: idx }] });
      return await broadcast(finalize(sg));
    }
    if (id === "lt") {
      var lr = await xvReq(p, "signPsbt", { hex: hex, network: "mainnet", broadcast: false });
      return await broadcast(finalize((lr && lr.hex) || lr));
    }
    if (id === "me") {
      var mr = await p.signTransaction(jwt({ network: { type: "Mainnet" }, message: "Kosmara: firma el envío", psbtBase64: b64, broadcast: true, inputsToSign: [{ address: addr, signingIndexes: idx }] }));
      if (mr && (mr.txId || mr.txid)) return mr.txId || mr.txid;
      if (mr && mr.psbtBase64) return await broadcast(finalize(mr.psbtBase64));
      throw new Error("Magic Eden no devolvió la transacción.");
    }
    if (id === "wc") {
      var P = await wcProv(), wr = await P.request({ method: "signPsbt", params: { account: WC.acct || addr, psbt: b64, signInputs: idx.map(function (i) { return { address: addr, index: i, sighashTypes: [1] }; }), broadcast: true } }, WCC);
      if (wr && wr.txid) return wr.txid;
      if (wr && wr.psbt) return await broadcast(finalize(wr.psbt));
      throw new Error("La wallet no devolvió la transacción.");
    }
    throw new Error("Wallet de Bitcoin no admitida.");
  }

  /* Envío simple con memo (OP_RETURN), para THORChain: solo UniSat y OKX lo hacen directamente */
  function canMemo(id) { return id === "us" || id === "okx" || id === "bg"; }
  async function sendMemo(id, to, sats, memo) {
    var w = wallet(id), p = w && w.get(); if (!p || !canMemo(id)) throw new Error("Tu wallet de Bitcoin no admite esta ruta.");
    var r = await p.sendBitcoin(to, Number(sats), { memo: memo }); return String(r && r.txid || r);
  }

  G.kzBtc = { ready: true, version: "1.1.0", list: list, connect: connect, balance: balance, price: price, signSend: signSend, finalize: finalize, broadcast: broadcast, okAddr: okAddr, canMemo: canMemo, sendMemo: sendMemo,
    CHAIN: 8253038, CUR: "bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqmql8k8", tx: "https://mempool.space/tx/", addr: "https://mempool.space/address/" };
})(typeof window !== "undefined" ? window : globalThis);
