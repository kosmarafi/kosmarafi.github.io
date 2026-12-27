/* Kosmara · TRON (v1.0.0)
   Conectar una wallet de TRON (TronLink, OKX, Bitget o cualquiera que se integre como TronLink),
   leer saldos de TRX y USDT, y firmar envíos simples (TRX o un token TRC-20) a una dirección.
   Kosmara nunca ve tus claves: la wallet construye, firma y emite cada envío. */
(function () {
  "use strict";
  var USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", NATIVE = "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb", GRID = "https://api.trongrid.io";
  var W = {
    tl: { n: "TronLink", site: "https://www.tronlink.org", get: function () { return window.tronLink && !window.tronLink.isOKExWallet ? window.tronLink : null; } },
    okx: { n: "OKX Wallet", site: "https://www.okx.com/web3", get: function () { return window.okxwallet && window.okxwallet.tronLink; } },
    bg: { n: "Bitget Wallet", site: "https://web3.bitget.com", get: function () { return window.bitkeep && (window.bitkeep.tronLink || (window.bitkeep.tronWeb ? { tronWeb: window.bitkeep.tronWeb } : null)); } },
    any: { n: "Otra wallet de TRON", site: "https://www.tronlink.org", get: function () { return window.tronLink || (window.tronWeb ? { tronWeb: window.tronWeb } : null); } }
  };
  var cur = null;
  function okAddr(a) { return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(a || "")); }
  function tw(id) { var p = W[id] && W[id].get(); var t = p && (p.tronWeb || window.tronWeb); if (!t) throw new Error("No se encuentra la wallet de TRON. Ábrela o desbloquéala y vuelve a intentarlo."); return t; }
  function list() { return Object.keys(W).map(function (k) { var on = false; try { on = !!W[k].get(); } catch (e) {} return { id: k, n: W[k].n, on: on, site: W[k].site }; }).filter(function (w, i, L) { return w.id !== "any" || (w.on && !L.some(function (x) { return x.id !== "any" && x.on; })); }); }
  async function connect(id) {
    var p = W[id] && W[id].get(); if (!p) throw new Error(W[id] ? "No se encuentra " + W[id].n + " en este navegador." : "Wallet no admitida.");
    if (p.request) { var r = await p.request({ method: "tron_requestAccounts" }); if (r && r.code && r.code !== 200) throw new Error(r.code === 4001 ? "Has rechazado la conexión." : "La wallet no se ha conectado (" + (r.message || r.code) + ")."); }
    var t = p.tronWeb || window.tronWeb, a = "";
    for (var i = 0; i < 20 && !(t && t.defaultAddress && t.defaultAddress.base58); i++) { await new Promise(function (z) { setTimeout(z, 250); }); t = p.tronWeb || window.tronWeb; }
    a = t && t.defaultAddress && t.defaultAddress.base58;
    if (!okAddr(a)) throw new Error("Desbloquea tu wallet de TRON y vuelve a intentarlo.");
    cur = id; return a;
  }
  /* Saldos: TRX y USDT, en unidades (6 decimales los dos) */
  async function balance(addr) {
    var out = { trx: 0, usdt: 0 };
    try {
      var j = await (await fetch(GRID + "/v1/accounts/" + encodeURIComponent(addr))).json(), d = (j && j.data && j.data[0]) || {};
      out.trx = Number(d.balance || 0) / 1e6;
      (d.trc20 || []).forEach(function (o) { if (o[USDT] != null) out.usdt = Number(o[USDT]) / 1e6; });
    } catch (e) {
      try { var t = tw(cur); out.trx = Number(await t.trx.getBalance(addr)) / 1e6; } catch (z) {}
    }
    return out;
  }
  /* Envío simple a una dirección: TRX (token vacío o NATIVE) o un TRC-20. Devuelve el id de la transacción. */
  async function send(id, token, to, raw, from) {
    if (!okAddr(to)) throw new Error("Dirección de destino de TRON no válida.");
    var t = tw(id || cur), me = from || (t.defaultAddress && t.defaultAddress.base58), tx;
    if (!okAddr(me)) throw new Error("Conecta tu wallet de TRON.");
    if (!token || token === NATIVE) tx = await t.transactionBuilder.sendTrx(to, Number(raw), me);
    else {
      var r = await t.transactionBuilder.triggerSmartContract(token, "transfer(address,uint256)", { feeLimit: 50000000, callValue: 0 },
        [{ type: "address", value: to }, { type: "uint256", value: String(raw) }], me);
      if (!r || !r.result || !r.result.result || !r.transaction) throw new Error("La wallet no pudo preparar el envío del token.");
      tx = r.transaction;
    }
    /* Seguridad: lo que se firma tiene que ser exactamente el envío pedido */
    var c = (((tx.raw_data || {}).contract || [])[0] || {}), v = (c.parameter || {}).value || {};
    var H = function (a) { a = String(a || ""); return (okAddr(a) ? t.address.toHex(a) : a).toLowerCase().replace(/^0x/, ""); };
    var hexTo = H(to), hexMe = H(me), hexTk = token && token !== NATIVE ? H(token) : "";
    if (H(v.owner_address) !== hexMe) throw new Error("La transacción de TRON no sale de tu wallet. Operación detenida.");
    if (!token || token === NATIVE) { if (c.type !== "TransferContract" || H(v.to_address) !== hexTo || Number(v.amount) !== Number(raw)) throw new Error("La transacción de TRON no coincide con el envío. Operación detenida."); }
    else { var dt = String(v.data || "").toLowerCase(); if (c.type !== "TriggerSmartContract" || H(v.contract_address) !== hexTk || dt.slice(0, 8) !== "a9059cbb" || dt.slice(32, 72) !== hexTo.slice(2).padStart(40, "0") || BigInt("0x" + dt.slice(72, 136)) !== BigInt(raw) || Number(v.call_value || 0) !== 0) throw new Error("La transacción de TRON no coincide con el envío. Operación detenida."); }
    var sg = await t.trx.sign(tx);
    var res = await t.trx.sendRawTransaction(sg);
    if (!res || !(res.result || res.txid)) throw new Error("La red TRON rechazó el envío" + (res && res.code ? " (" + res.code + ")" : "") + ".");
    return res.txid || (res.transaction && res.transaction.txID) || sg.txID;
  }
  window.kzTron = { version: "1.0.0", USDT: USDT, NATIVE: NATIVE, list: list, connect: connect, balance: balance, send: send, okAddr: okAddr, tx: "https://tronscan.org/#/transaction/", out: function () { cur = null; } };
})();
