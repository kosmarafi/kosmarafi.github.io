/* Burbuja de Kosmara: acceso a los Puntos (Temporada 1). La ayuda y el soporte están en otras partes de la interfaz.
   Los puntos los cuenta el Worker de points-worker/ (Cloudflare). Mientras PTS_API esté vacío, se muestran las reglas
   y el aviso de que las operaciones ya cuentan desde el inicio de la temporada. */
(function () {
  "use strict";
  var MAIL = "kosmara.soporte@gmail.com";
  var PTS_API = "https://kosmara-points.kosmarafi.workers.dev"; /* URL del Worker de puntos, p. ej. https://kosmara-points.<usuario>.workers.dev */
  var SEASON = { n: 1, start: "9 de diciembre de 2026" };
  var SITE = "https://kosmarafi.github.io/";

  /* ---------- Referidos: ?ref=DIRECCION o ?ref=CODIGO (creadores) se guarda la primera vez ---------- */
  var isAddr = function (a) { return typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a); };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  try { var rq = new URLSearchParams(location.search).get("ref"); if (rq && !ls("kz_ref")) { if (isAddr(rq) || /^0x[0-9a-fA-F]{40}$/.test(rq)) ls("kz_ref", rq); else if (/^[a-z0-9_-]{2,24}$/i.test(rq)) ls("kz_ref", rq.toLowerCase()); } } catch (e) {}

  var css = "#kzh{position:fixed;right:14px;bottom:calc(78px + min(env(safe-area-inset-bottom,0px),4px));z-index:45;width:52px;height:52px;border-radius:50%;border:1px solid rgba(20,241,149,.55);background:radial-gradient(circle at 30% 25%,#1f6b5a,#0b2a26);color:#eafff6;display:grid;place-items:center;box-shadow:0 6px 22px rgba(0,0,0,.45);cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#kzh svg{width:32px;height:32px}#kzh:focus-visible{outline:2px solid #14f195;outline-offset:3px}" +
    "#kzhp{position:fixed;right:10px;left:10px;bottom:calc(140px + min(env(safe-area-inset-bottom,0px),4px));z-index:46;max-width:420px;margin-left:auto;max-height:min(72vh,600px);display:flex;flex-direction:column;background:rgba(9,24,23,.97);border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);overflow:hidden}" +
    "#kzhp[hidden]{display:none}#kzhp .kzp-hd{display:flex;align-items:center;gap:10px;padding:12px 12px 8px}#kzhp .kzp-hd button.kzp-x{background:none;border:0;color:#cfe;font-size:22px;line-height:1;padding:2px 6px;cursor:pointer}" +
    "#kzhp input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:12px;color:#fff;padding:10px 12px;font:inherit;font-size:14px}#kzhp input:focus{outline:none;border-color:rgba(20,241,149,.6)}" +
    "#kzhp .kzp-bd{overflow-y:auto;padding:4px 14px 14px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}" +
    "#kzhp a{color:#14f195}" +
    "#kzhp .kzp-card{background:linear-gradient(180deg,rgba(20,241,149,.12),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px;font-size:14px;line-height:1.5;color:#e9f3f1}" +
    "#kzhp .kzp-big{font-size:30px;font-weight:800;color:#fff;letter-spacing:-.5px;line-height:1.1}#kzhp .kzp-mut{color:#9fb7b2;font-size:12.5px}" +
    "#kzhp .kzp-row{margin:0;border:0;border-radius:0;background:none;box-shadow:none;min-height:0;display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.07)}#kzhp .kzp-row:first-child{border-top:0}#kzhp .kzp-row b{color:#fff;font-weight:600}" +
    "#kzhp .kzp-pill{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:999px;background:rgba(20,241,149,.16);color:#7dffc9;border:1px solid rgba(20,241,149,.35)}" +
    "#kzhp .kzp-btn{display:block;width:100%;box-sizing:border-box;text-align:center;background:#14f195;color:#032019;border:0;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-decoration:none}#kzhp .kzp-btn.kzp-sec{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.16)}" +
    "#kzhp .kzp-ref{display:flex;gap:6px;margin-top:8px}#kzhp .kzp-ref input{font-size:12px;padding:8px 10px}#kzhp .kzp-ref button{flex:none;width:auto;padding:8px 12px}" +
    "#kzhp ol{margin:6px 0 0;padding-left:22px}#kzhp ol li{padding:2px 0}#kzhp ol li.kzp-me{color:#7dffc9;font-weight:700}" +
    "#kzhp details summary{cursor:pointer;font-weight:600;color:#fff}#kzhp ul{margin:6px 0 0;padding-left:18px}#kzhp ul li{padding:2px 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  /* La estrella siempre justo encima de la barra de abajo (algunos navegadores de wallets, como Phantom abierto desde otra app, cambian su altura) */
  function kzhPos() {
    var b = document.querySelector("nav.bar"), k = document.getElementById("kzh"), pp = document.getElementById("kzhp");
    if (!b || !k) return;
    var r = b.getBoundingClientRect(), h = Math.max(0, (window.innerHeight || document.documentElement.clientHeight) - r.top);
    if (!(h > 20 && h < 260)) return;
    k.style.bottom = (h + 12) + "px";
    if (pp) pp.style.bottom = (h + 74) + "px";
  }
  window.addEventListener("resize", kzhPos);
  try { if (window.visualViewport) visualViewport.addEventListener("resize", kzhPos); } catch (e) {}
  setInterval(kzhPos, 1500); setTimeout(kzhPos, 300);

  var btn = document.createElement("button");
  btn.id = "kzh"; btn.type = "button"; btn.setAttribute("aria-label", "Mis puntos de Kosmara"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#f5b82e"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#a8670c" stroke-width="1.1"/><path d="M9.6 7.4v9.2M9.6 12.3l4.9-4.9M10.9 11l4.2 5.6" fill="none" stroke="#5c3405" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var pn = document.createElement("div");
  pn.id = "kzhp"; pn.hidden = true; pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "Puntos de Kosmara");
  pn.innerHTML = '<div class="kzp-hd"><b style="flex:1;font-size:16px">Puntos</b><button type="button" class="kzp-x" data-h="x" aria-label="Cerrar">×</button></div><div class="kzp-bd" id="kzhb" aria-live="polite"></div>';
  document.body.appendChild(btn); document.body.appendChild(pn);
  var bd = pn.querySelector("#kzhb");

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nf(n) { return (Math.round(+n || 0)).toLocaleString("es-ES"); }
  function short(a) { return a ? a.slice(0, 4) + "…" + a.slice(-4) : ""; }
  function wallet() { try { return (window.S && (window.S.pk || window.S.eaddr)) || ""; } catch (e) { return ""; } }
  function evmW() { try { return (window.S && window.S.pk && window.S.eaddr) || ""; } catch (e) { return ""; } }
  var ME2 = { w: "", at: 0, d: null };
  function loadEvm(e) {
    if (!PTS_API || !e) { ME2 = { w: "", at: 0, d: null }; return Promise.resolve(); }
    if (ME2.w === e && Date.now() - ME2.at < 60000) return Promise.resolve();
    return register(e).then(function () { return fetch(PTS_API + "/me?w=" + e); }).then(function (r) { return r.json(); })
      .then(function (j) { ME2 = { w: e, at: Date.now(), d: j && !j.error ? j : null }; }).catch(function () { ME2 = { w: e, at: Date.now(), d: null }; });
  }
  function card(h) { var d = document.createElement("div"); d.className = "kzp-card"; d.innerHTML = h; bd.appendChild(d); return d; }

  /* ---------- Puntos ---------- */
  var RULES_HTML = "<details><summary>¿Cómo funciona?</summary><ul>" +
    "<li><b>Swap</b> (Solana y redes EVM, también el autoswap): 1 punto por cada dólar (desde 10 $).</li>" +
    "<li><b>Posiciones de liquidez</b> abiertas desde Kosmara (Orca, Raydium, Meteora y redes EVM: Uniswap, PancakeSwap, Sushi, Aerodrome, Velodrome y Aero): 1 punto por cada 10 $ y día. ×2 si está en rango y ×1,5 a partir de 30 días.</li>" +
    "<li><b>Bóvedas Kosmara: ×2</b>. 1 punto por cada 10 $ y día, multiplicado por 2. Desde 20 $. Ahora en Base; iremos abriendo una en cada red.</li>" +
    "<li><b>Otras bóvedas</b> (Aave, Morpho, Jupiter Earn) en las que entres desde Kosmara, también pagando con otro token o red: 1 punto por cada 10 $ y día mientras sigan dentro. Desde 20 $.</li>" +
    "<li><b>Préstamos</b> pedidos desde Kosmara (Aave, Spark, Morpho, Jupiter Lend): 1 punto por cada 10 $ prestados y día, solo si la salud del préstamo es 1,3 o más.</li>" +
    "<li><b>Invitar</b>: te llevas el 10 % de los puntos de quien invites, sin quitárselos.</li>" +
    "<li>Tope de 5.000 puntos al día por swaps. Las trampas (cambios de ida y vuelta, wallets duplicadas) se excluyen.</li>" +
    "<li>Al cerrar la temporada, los puntos se convertirán en tokens KORA de forma proporcional. Las cantidades se anunciarán antes del reparto. KORA es un token de Solana: si usas una wallet EVM, vincula tu wallet de Solana aquí.</li>" +
    "</ul><p class='kzp-mut'>Cuenta lo que haces desde Kosmara: lo de otras webs no suma. Si retiras o devuelves, deja de sumar esa parte. Los puntos no se compran ni se venden y no tienen valor económico por sí mismos.</p></details>";
  var ME = { w: "", at: 0, d: null, err: "" }, TOP = { at: 0, d: null }, REG = {};

  function refLink(w) { return SITE + "?ref=" + w; }
  function register(w) {
    if (!PTS_API || !w || REG[w]) return Promise.resolve();
    REG[w] = 1;
    var ref = ls("kz_ref"); if (ref === w) ref = "";
    return fetch(PTS_API + "/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ w: w, ref: ref || undefined }) }).catch(function () { REG[w] = 0; });
  }
  function loadMe(w, force) {
    if (!PTS_API || !w) return Promise.resolve();
    if (!force && ME.w === w && Date.now() - ME.at < 60000) return Promise.resolve();
    return register(w).then(function () { return fetch(PTS_API + "/me?w=" + w); }).then(function (r) { return r.json(); })
      .then(function (j) { ME = { w: w, at: Date.now(), d: j, err: j && j.error ? j.error : "" }; })
      .catch(function () { ME = { w: w, at: Date.now(), d: null, err: "No se pudo cargar el contador. Prueba en un rato." }; });
  }
  function loadTop() {
    if (!PTS_API || Date.now() - TOP.at < 120000) return Promise.resolve();
    return fetch(PTS_API + "/top").then(function (r) { return r.json(); }).then(function (j) { TOP = { at: Date.now(), d: j }; }).catch(function () {});
  }
  function points() {
    bd.innerHTML = "";
    var w = wallet();
    var head = '<span class="kzp-pill">Temporada ' + SEASON.n + "</span> <span class='kzp-mut'>desde el " + esc(SEASON.start) + "</span>";
    if (!w) {
      card(head + '<p style="margin:8px 0 10px">Gana puntos usando Kosmara: swaps y posiciones de liquidez en Solana, y <b>×2 en las Bóvedas Kosmara</b>. Al final de la temporada se convertirán en tokens KORA.</p><button type="button" class="kzp-btn" data-h="conn">Conectar wallet</button>');
      card(RULES_HTML);
      return;
    }
    if (!PTS_API) {
      card(head + '<p style="margin:8px 0 0">Tu wallet <b>' + esc(short(w)) + "</b> ya está participando. Cada operación que hagas desde Kosmara queda marcada en la blockchain y contará desde el inicio de la temporada.</p><p class='kzp-mut' style='margin:6px 0 0'>El contador se activará muy pronto. Aquí verás tus puntos, tu puesto y la clasificación.</p>");
      refCard(w, null);
      card(RULES_HTML);
      return;
    }
    var box = card(head + '<p class="kzp-mut" style="margin:8px 0 0">Cargando tus puntos…</p>');
    Promise.all([loadMe(w), loadTop(), loadEvm(evmW())]).then(function () {
      if (pn.hidden) return;
      bd.innerHTML = "";
      var d = ME.d;
      if (!d || ME.err) { card(head + '<p style="margin:8px 0 0">' + esc(ME.err || "No se pudo cargar el contador.") + "</p>"); card(RULES_HTML); return; }
      var pos = d.positions || [], inR = pos.filter(function (p) { return p.in_range; }).length;
      var e2 = ME2.d && ME2.w === evmW() ? ME2.d : null, vt = d.vault || (e2 && e2.vault) || null, extra = e2 ? (+e2.total || 0) : 0;
      var HK = { je: "Jupiter Earn", jl: "Préstamos (Jupiter Lend)", evv: "Bóvedas (Aave, Morpho)", evb: "Préstamos (Aave, Spark, Morpho)" }, hRows = ((d.holds || []).concat(e2 && e2.holds || [])).filter(function (h) { return h.pts > 0 || h.cap > 0; }).map(function (h) { return '<div class="kzp-row"><span>' + esc(HK[h.kind] || h.kind) + '</span><b>' + nf(h.pts) + "</b></div>"; }).join("");
      var hPts = ((d.holds || []).concat(e2 && e2.holds || [])).reduce(function (a, h) { return a + (+h.pts || 0); }, 0);
      var vRow = vt ? '<div class="kzp-row"><span>Bóveda Kosmara ×2' + (vt.usd > 0 ? " (" + nf(vt.usd) + " $)" : "") + '</span><b>' + nf(vt.pts) + "</b></div>" : "";
      card(head + '<div class="kzp-big" style="margin-top:8px">' + nf((+d.total || 0) + extra) + ' <span style="font-size:15px;font-weight:600;color:#9fb7b2">puntos</span></div>' +
        '<div class="kzp-mut" style="margin:2px 0 8px">' + (d.rank ? "Puesto #" + nf(d.rank) + (TOP.d ? " de " + nf(TOP.d.wallets) : "") : "Aún sin puntos: haz tu primer swap o abre una posición") + "</div>" +
        '<div class="kzp-row"><span>Swaps</span><b>' + nf(d.swap) + '</b></div><div class="kzp-row"><span>Posiciones de liquidez</span><b>' + nf(Math.max(0, (+d.lp || 0) + (e2 ? +e2.lp || 0 : 0) - (vt ? +vt.pts || 0 : 0) - hPts)) + '</b></div>' + vRow + hRows + '<div class="kzp-row"><span>Invitados (' + nf(d.invited) + ')</span><b>' + nf((+d.ref || 0) + (e2 ? +e2.ref || 0 : 0)) + "</b></div>" +
        (e2 ? '<p class="kzp-mut" style="margin:6px 0 0">Incluye tu wallet EVM ' + esc(short(evmW())) + " (cuenta aparte en la clasificación).</p>" : "") +
        (pos.length ? '<div class="kzp-row"><span>Posiciones que suman</span><b>' + pos.length + " · " + inR + " en rango</b></div>" : "") +
        (d.flagged ? '<p class="kzp-mut" style="margin:6px 0 0">Esta wallet está en revisión. Si crees que es un error, escríbenos a ' + MAIL + '.</p>' : "") +
        '<p class="kzp-mut" style="margin:8px 0 0">Los swaps se suman en unas horas; las posiciones, bóvedas y préstamos, una vez al día.</p>');
      linkCard(d, e2);
      card('<b style="color:#ffd166">×2 en las Bóvedas Kosmara</b><div class="kzp-mut">Lo que deposites en una Bóveda Kosmara suma el doble de puntos. Ahora en Base; iremos abriendo una en cada red.</div>');
      refCard(w, d);
      creatorCard(d.creator || (e2 && e2.creator));
      if (TOP.d && TOP.d.top && TOP.d.top.length) {
        card("<details><summary>Clasificación</summary><ol>" + TOP.d.top.slice(0, 10).map(function (r) { return '<li class="' + (r.w === w ? "kzp-me" : "") + '">' + esc(short(r.w)) + " · " + nf(r.total) + "</li>"; }).join("") + "</ol></details>");
      }
      card(RULES_HTML);
    });
    void box;
  }
  /* Wallet EVM → wallet de Solana donde recibirá el KORA (firman las dos; no cuesta nada) */
  function linkCard(d, e2) {
    var ev = (window.S && window.S.eaddr) || "", sp = (window.S && window.S.pk) || "", info = e2 || (ev && !sp ? d : null);
    if (!ev || !info) return;
    if (info.sol) return card('<b>KORA de tu wallet EVM</b><div class="kzp-mut">✅ Los KORA de ' + esc(short(ev)) + " llegarán a tu wallet de Solana " + esc(short(info.sol)) + ".</div>" + (sp && sp !== info.sol ? '<button type="button" class="kzp-btn" style="margin-top:8px" data-h="link">Cambiar a ' + esc(short(sp)) + "</button>" : ""));
    card('<b>Vincula tu wallet de Solana</b><div class="kzp-mut">KORA es un token de Solana. Para recibir los KORA de los puntos de ' + esc(short(ev)) + ", vincula tu wallet de Solana. Firmas un mensaje con cada wallet; no cuesta nada.</div>" +
      (sp ? '<button type="button" class="kzp-btn" style="margin-top:8px" data-h="link">Vincular ' + esc(short(sp)) + "</button>" : '<div class="kzp-mut" style="margin-top:6px">Conecta también tu wallet de Solana (Phantom) para vincularla.</div>') + '<div class="kzp-mut" id="kzlk" style="margin-top:6px"></div>');
  }
  function b64(u) { return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(u)))); }
  async function linkGo(b) {
    var S = window.S || {}, ev = S.eaddr, sp = S.pk, out = document.getElementById("kzlk") || b;
    try {
      if (!ev || !sp || !S.ev || !S.sw || !S.sw.p || !S.sw.p.signMessage) throw new Error("Conecta las dos wallets para vincularlas.");
      var t = Date.now(), m1 = "Kosmara · puntos\nWallet: " + ev + "\nVincular: " + sp + "\nFecha: " + t, m2 = "Kosmara · puntos\nWallet: " + sp + "\nVincular: " + ev + "\nFecha: " + t;
      b.disabled = true; out.textContent = "Firma en tu wallet EVM…";
      var hx = "0x" + Array.from(new TextEncoder().encode(m1)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""), s1 = await S.ev.request({ method: "personal_sign", params: [hx, ev] });
      out.textContent = "Ahora firma en tu wallet de Solana…";
      var r2 = await S.sw.p.signMessage(new TextEncoder().encode(m2), "utf8"), s2 = b64(r2 && r2.signature ? r2.signature : r2);
      var r = await fetch(PTS_API + "/link", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ w: ev, sol: sp, msg: m1, sig: s1, msg2: m2, sig2: s2 }) }), j = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(j.error || "No disponible ahora.");
      ME2.at = 0; ME.at = 0; points();
    } catch (e) { b.disabled = false; out.textContent = String((e && e.message) || e).replace(/^Error: /, ""); }
  }
  /* Panel de creador: sale si la wallet conectada es la de un creador dado de alta */
  function creatorCard(c) {
    if (!c) return;
    var $ = function (x) { return (+x || 0).toLocaleString("es-ES", { style: "currency", currency: "USD", maximumFractionDigits: 2 }); }, R = function (a, b) { return '<div class="kzp-row"><span>' + a + "</span><b>" + b + "</b></div>"; };
    card("<b>Tu panel de creador</b><div class='kzp-mut'>Ganas el " + Math.round(c.pct * 100) + " % de las comisiones de quien entre con tu enlace, durante " + Math.round(c.days / 30) + " meses desde que entra.</div>" +
      '<div class="kzp-ref"><input type="text" readonly value="' + esc(SITE + "?ref=" + c.code) + '" aria-label="Tu enlace de creador"><button type="button" class="kzp-btn" data-h="copyc">Copiar</button></div>' +
      R("Usuarios que has traído", nf(c.users)) + R("Han operado", nf(c.active)) + R("Volumen", $(c.vol)) + R("Comisiones generadas", $(c.fee)) + R("Has ganado", $(c.earned)) + R("Pagado", $(c.paid)) + R("Pendiente de cobro", $(c.owed)) +
      R("Últimos 30 días", $(c.d30.earned) + " · " + nf(c.d30.active) + " activos") +
      (c.months && c.months.length ? "<details><summary>Por meses</summary>" + c.months.map(function (m) { return R(esc(m.m), $(m.earned) + " · " + $(m.vol) + " vol."); }).join("") + "</details>" : "") +
      "<div class='kzp-mut' style='margin-top:6px'>Se paga en USDC cada mes. Las cifras se actualizan en unas horas.</div>");
  }
  function refCard(w, d) {
    card("<b>Invita y gana el 10 %</b><div class='kzp-mut'>Comparte tu enlace. Te llevas el 10 % de los puntos de quien entre con él, sin quitarle nada.</div>" +
      '<div class="kzp-ref"><input type="text" readonly value="' + esc(refLink(w)) + '" aria-label="Tu enlace de invitación"><button type="button" class="kzp-btn" data-h="copy">Copiar</button></div>');
  }

  /* ---------- eventos ---------- */
  function open() { pn.hidden = false; btn.setAttribute("aria-expanded", "true"); points(); bd.scrollTop = 0; }
  function close() { pn.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", function () { if (pn.hidden) open(); else close(); });
  pn.addEventListener("click", function (e) {
    var b = e.target.closest("[data-h]"); if (!b) return; var h = b.getAttribute("data-h");
    if (h === "x") return close();
    if (h === "link") { linkGo(b); return; }
    if (h === "conn") { close(); var c = document.getElementById("bConn"); if (c) c.click(); return; }
    if (h === "copy" || h === "copyc") {
      var w = wallet(), t = h === "copyc" ? b.previousElementSibling.value : refLink(w), done = function () { b.textContent = "¡Copiado!"; setTimeout(function () { b.textContent = "Copiar"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { var i = b.previousElementSibling; i.select(); });
      else { var i2 = b.previousElementSibling; i2.select(); try { document.execCommand("copy"); done(); } catch (x) {} }
      return;
    }
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pn.hidden) { close(); btn.focus(); } });
  /* Se oculta mientras hay una ventana abierta (formularios de depósito, wallets…), para no tapar botones.
     Además registra la wallet en el contador en cuanto se conecta y refresca la pestaña de puntos si cambia. */
  var lastW = "";
  setInterval(function () {
    var m = document.querySelector(".m:not([hidden]),#sheet:not([hidden]),.kzc"); btn.style.display = m ? "none" : ""; if (m && !pn.hidden) close();
    var w = wallet();
    if (w !== lastW) { lastW = w; if (w) register(w); if (!pn.hidden) points(); }
  }, 600);
})();
