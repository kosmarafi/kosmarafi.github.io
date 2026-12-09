/* Burbuja de Kosmara: Puntos (Temporada 1), Ayuda (preguntas frecuentes) y Soporte. Respuestas escritas a mano, sin IA.
   Los puntos los cuenta el Worker de points-worker/ (Cloudflare). Mientras PTS_API esté vacío, se muestran las reglas
   y el aviso de que las operaciones ya cuentan desde el inicio de la temporada. */
(function () {
  "use strict";
  var MAIL = "kosmara.soporte@gmail.com";
  var PTS_API = ""; /* URL del Worker de puntos, p. ej. https://kosmara-points.<usuario>.workers.dev */
  var SEASON = { n: 1, start: "9 de diciembre de 2026" };
  var SITE = "https://kosmarafi.github.io/";

  /* ---------- Referidos: ?ref=DIRECCION se guarda la primera vez ---------- */
  var isAddr = function (a) { return typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a); };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  try { var rq = new URLSearchParams(location.search).get("ref"); if (isAddr(rq) && !ls("kz_ref")) ls("kz_ref", rq); } catch (e) {}

  var T = [
    ["pts", "Puntos"], ["start", "Empezar"], ["fees", "Comisiones"], ["vault", "Vaults"], ["pool", "Pools"], ["swap", "Swap"], ["safe", "Seguridad"]
  ];
  /* [tema, pregunta, respuesta, palabras extra para el buscador] */
  var Q = [
    ["pts", "¿Cómo consigo puntos?", "Usando Kosmara en Solana: cada swap suma 1 punto por dólar (desde 10 $), y cada posición de Orca abierta desde Kosmara suma 1 punto por cada 10 $ y día, el doble si está en rango y ×1,5 a partir de 30 días. Si invitas a alguien, te llevas el 10 % de sus puntos sin quitárselos.", "puntos ganar conseguir sumar airdrop"],
    ["pts", "¿Para qué sirven los puntos?", "Al cerrar cada temporada, los puntos se convertirán en tokens Kosmic de forma proporcional: cuantos más puntos tengas respecto al total, mayor parte te tocará. Las cantidades se anunciarán antes del reparto. Los puntos no se compran ni se venden y no tienen valor económico por sí mismos.", "kosmic token airdrop canjear valor"],
    ["pts", "¿Desde cuándo cuentan?", "Desde el " + SEASON.start + ", inicio de la Temporada 1. Las operaciones hechas desde Kosmara llevan una marca en la blockchain, así que cuentan aunque el contador se actualice más tarde.", "temporada inicio cuando cuenta"],
    ["pts", "¿Cada cuánto se actualizan?", "Los swaps se suman en unas horas. Las posiciones suman una vez al día por cada día completo abierta, según su valor y si están en rango ese día.", "actualizar tarda contador"],
    ["pts", "¿Hay límites?", "Sí, para que sea justo: los swaps de menos de 10 $ no puntúan, los swaps suman como mucho 5.000 puntos al día por wallet y las posiciones de menos de 20 $ no puntúan. Las wallets que hagan trampas (por ejemplo, cambios de ida y vuelta solo para sumar) se excluyen.", "limite tope trampa maximo minimo"],
    ["pts", "¿Qué cuenta y qué no, de momento?", "Ahora cuentan los swaps en Solana y las posiciones de Orca abiertas desde Kosmara. Las vaults, los préstamos, Raydium, Meteora y las redes EVM se añadirán más adelante; te avisaremos.", "vault raydium ethereum evm cuenta"],

    ["start", "¿Qué es Kosmara?", "Kosmara es una app para usar DeFi desde un solo sitio: pools de liquidez, swaps y vaults en Solana, Ethereum, Base, Arbitrum, Optimism y BNB Chain. No guarda tus fondos: todo pasa entre tu wallet y el protocolo de destino (Orca, Raydium, Meteora, Aave, Morpho, Jupiter…).", "que es app"],
    ["start", "¿Qué wallet necesito?", "Para Solana: Phantom, Trust, OKX o Coinbase Wallet. Para Ethereum y las demás redes: MetaMask, Rabby, Trust, OKX o Coinbase Wallet. Phantom sirve para las dos. Pulsa «Conectar» arriba a la derecha.", "conectar metamask phantom rabby"],
    ["start", "¿Puedo ver una wallet sin conectarla?", "Sí. En Portafolio puedes pegar cualquier dirección pública para ver sus tokens, posiciones y vaults en modo lectura. No se puede firmar nada desde ahí.", "vigilar direccion publica ver"],
    ["start", "Mis datos no se actualizan", "Las posiciones se refrescan solas cada pocos segundos y las pools cada 5 minutos. Para actualizar todo al momento, arrastra la pantalla hacia abajo desde arriba del todo.", "actualizar recargar refrescar saldo"],

    ["fees", "¿Cuánto cobra Kosmara?", "Swap en la misma red: 0,2 %. Swap entre redes: 0,3 %. Ver, abrir y gestionar pools: gratis (si usas el autoswap al crear la posición, 0,2 % del cambio). Vaults: depositar y retirar es gratis; el autoswap cuesta 0,2 % en la misma red y 0,3 % entre redes. Las comisiones ya van incluidas en el precio que ves antes de firmar.", "precio coste cuanto fee comision comisiones cobra"],
    ["fees", "¿Qué es la comisión de red?", "Es lo que cobra la propia blockchain por procesar tu transacción (el «gas»). No es de Kosmara. En Solana, Base o Arbitrum suele ser de céntimos; en Ethereum puede ser bastante más.", "gas red fee"],
    ["fees", "¿Cuánto cobrará la Vault Kosmara?", "El 10 % del rendimiento que generes; tú te quedas el 90 %. Nunca se cobra sobre tu capital: si no ganas, no pagas. Depositar y retirar sigue siendo gratis. Aún no está abierta.", "vault kosmara 10"],

    ["vault", "¿Qué es una vault?", "Depositas un solo token (por ejemplo USDC) y ganas intereses que pagan quienes piden prestado. No hay rango ni NFT, y lo retiras cuando quieras. El rendimiento es variable.", "que es vault deposito interes"],
    ["vault", "¿Qué diferencia hay entre Aave y Morpho?", "En Aave tu depósito va a un fondo común muy grande. En Morpho depositas en una vault gestionada por un curador profesional (Steakhouse, Gauntlet, Re7…), que reparte el dinero entre varios mercados de préstamo para buscar más rendimiento con un riesgo controlado.", "aave morpho curador diferencia"],
    ["vault", "¿Puedo depositar con otro token o desde otra red?", "Sí. En «Pagas con» eliges cualquier token que tengas y Kosmara hace el autoswap antes de depositar. Desde otra red EVM va por LI.FI; desde Solana va por THORChain (a vaults de Ethereum y BNB Chain). Si llega a otra red, necesitas un poco de ETH o BNB allí para el gas del depósito.", "autoswap otra red solana pagar con"],
    ["vault", "¿Cuántas firmas tengo que hacer?", "Kosmara te lo dice antes de empezar. Normalmente entre 1 y 3: el permiso del token (solo si hace falta), el cambio si usas autoswap y el depósito. Si tu wallet permite agrupar operaciones, todo va en una sola confirmación.", "firmas confirmaciones permiso"],
    ["vault", "¿Qué es el «permiso» de un token?", "En Ethereum y redes parecidas, antes de que un protocolo pueda mover un token tuyo, tienes que autorizarlo. Kosmara pide solo la cantidad exacta. Si marcas «Permiso permanente», los siguientes depósitos de ese token necesitan una firma menos; puedes quitarlo cuando quieras desde tu wallet.", "approve aprobar permiso permanente"],
    ["vault", "¿Por qué cambia el rendimiento?", "Depende de cuánto se pide prestado en cada momento: si hay mucha demanda sube, y si no, baja. Por eso el APY mostrado es orientativo y no está garantizado.", "apy apr rendimiento cambia baja"],
    ["vault", "¿Dónde veo mis depósitos?", "En Portafolio → Vaults. Ahí ves lo depositado, su valor y el rendimiento, y puedes depositar más o retirar (gratis).", "retirar ver depositos portafolio"],

    ["pool", "¿Qué es una pool de liquidez concentrada?", "Aportas dos tokens dentro de un rango de precios y ganas parte de las comisiones de cada cambio que pasa por ese rango. Cuanto más estrecho el rango, más comisiones ganas por dólar, pero más fácil es salirte de él.", "pool liquidez rango concentrada"],
    ["pool", "¿Qué pasa si el precio sale de mi rango?", "Tu posición deja de ganar comisiones y queda toda en uno de los dos tokens. Tus fondos siguen ahí: puedes esperar a que el precio vuelva, o cerrar y abrir otra posición con un rango nuevo.", "fuera de rango"],
    ["pool", "¿Qué es la pérdida impermanente?", "Si el precio de los dos tokens cambia mucho, al retirar puedes tener menos valor que si los hubieras guardado sin más. Las comisiones ganadas la compensan en parte o del todo. Se llama «impermanente» porque desaparece si el precio vuelve al punto de partida.", "perdida impermanente il"],
    ["pool", "¿Qué es la auto-composición?", "Reinvierte solas las comisiones que gana tu posición, sin que tengas que firmar cada vez. Eliges desde qué cantidad en dólares y cada cuántas horas. Ahora funciona con posiciones de Orca: actívala en el menú de la posición.", "autocompound auto compound reinvertir"],
    ["pool", "¿Qué es el autoswap al crear una posición?", "Si solo tienes uno de los dos tokens, Kosmara cambia la parte necesaria para que puedas abrir la posición con uno solo. Ese cambio tiene una comisión de Kosmara del 0,2 %.", "autoswap posicion un token"],

    ["swap", "¿Qué es el deslizamiento?", "Es cuánto aceptas que el precio empeore entre que ves la cotización y se ejecuta el cambio. Si se supera, la transacción no se hace y no pierdes nada (salvo la comisión de red en algunas redes).", "slippage deslizamiento"],
    ["swap", "¿Cuánto tarda un swap entre redes?", "Normalmente entre 1 y 20 minutos, según las redes. Se hace con THORChain, que te envía el resultado a tu dirección de destino. Para importes muy pequeños las comisiones fijas pesan mucho: fíjate en el mínimo recomendado.", "entre redes thorchain tarda tiempo bridge"],
    ["swap", "¿Puedo entrar con cualquier token?", "Sí. Si THORChain no admite tu token, Kosmara lo cambia primero al nativo de su red (SOL, ETH o BNB), sin comisión de Kosmara en ese paso, y después lo envía. Son dos firmas.", "cualquier token entrada"],
    ["swap", "Me dice que no hay ruta", "No hay liquidez suficiente para ese par o ese importe. Prueba con otra cantidad, otro token de salida o vuelve a intentarlo en un rato.", "no hay ruta error"],

    ["safe", "¿Me pedirá Kosmara la frase semilla?", "Nunca. Kosmara jamás te pedirá tu frase semilla ni tu clave privada, ni por la app ni por email ni por redes. Si alguien te la pide en nombre de Kosmara, es una estafa.", "frase semilla seed clave privada estafa"],
    ["safe", "¿Kosmara puede mover mis fondos?", "No. Cada operación la revisas y la firmas tú en tu wallet. Kosmara no guarda fondos ni tiene acceso a tus claves.", "custodia fondos seguro"],
    ["safe", "¿Es seguro? ¿Está auditado?", "Kosmara no tiene contratos propios: usa los de protocolos conocidos y auditados (Orca, Raydium, Meteora, Aave, Morpho, Jupiter, THORChain…). Aun así, DeFi tiene riesgos: fallos de contratos, cambios bruscos de precio o pérdida impermanente. Empieza con importes pequeños.", "auditoria riesgo seguro"],
    ["safe", "¿Kosmara me da consejos de inversión?", "No. Kosmara muestra datos y te deja operar, pero nada de lo que ves es una recomendación de inversión. Decide siempre con tu propio criterio.", "consejo asesoramiento recomendacion"],
  ];

  var css = "#kzh{position:fixed;right:14px;bottom:calc(78px + min(env(safe-area-inset-bottom,0px),4px));z-index:45;width:52px;height:52px;border-radius:50%;border:1px solid rgba(20,241,149,.55);background:radial-gradient(circle at 30% 25%,#1f6b5a,#0b2a26);color:#eafff6;display:grid;place-items:center;box-shadow:0 6px 22px rgba(0,0,0,.45);cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    "#kzh svg{width:24px;height:24px}#kzh:focus-visible{outline:2px solid #14f195;outline-offset:3px}" +
    "#kzhp{position:fixed;right:10px;left:10px;bottom:calc(140px + min(env(safe-area-inset-bottom,0px),4px));z-index:46;max-width:420px;margin-left:auto;max-height:min(72vh,600px);display:flex;flex-direction:column;background:rgba(9,24,23,.97);border:1px solid rgba(255,255,255,.14);border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);overflow:hidden}" +
    "#kzhp[hidden]{display:none}#kzhp .hd{display:flex;align-items:center;gap:10px;padding:12px 12px 8px}#kzhp .hd button.x{background:none;border:0;color:#cfe;font-size:22px;line-height:1;padding:2px 6px;cursor:pointer}" +
    "#kzhp .tb{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:rgba(255,255,255,.06);border-radius:12px;padding:3px}" +
    "#kzhp .tb button{background:none;border:0;color:#bcd;border-radius:9px;padding:8px 4px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}#kzhp .tb button[aria-selected=true]{background:rgba(20,241,149,.18);color:#fff;box-shadow:inset 0 0 0 1px rgba(20,241,149,.45)}" +
    "#kzhp .sr{padding:0 14px 10px}#kzhp .sr[hidden]{display:none}#kzhp input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14);border-radius:12px;color:#fff;padding:10px 12px;font:inherit;font-size:14px}#kzhp input:focus{outline:none;border-color:rgba(20,241,149,.6)}" +
    "#kzhp .bd{overflow-y:auto;padding:4px 14px 14px;display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain}" +
    "#kzhp .bt{align-self:flex-start;max-width:88%;background:rgba(255,255,255,.08);border-radius:14px 14px 14px 4px;padding:10px 12px;font-size:14px;line-height:1.5;color:#e9f3f1}" +
    "#kzhp .us{align-self:flex-end;max-width:85%;background:rgba(20,241,149,.18);border:1px solid rgba(20,241,149,.35);border-radius:14px 14px 4px 14px;padding:8px 12px;font-size:14px;color:#fff}" +
    "#kzhp .ops{display:flex;flex-wrap:wrap;gap:6px}#kzhp .ops button{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);color:#fff;border-radius:999px;padding:7px 11px;font:inherit;font-size:13px;cursor:pointer;text-align:left}" +
    "#kzhp .ops button.q{border-radius:12px;width:100%}#kzhp .ops button:hover{border-color:rgba(20,241,149,.6)}#kzhp a{color:#14f195}" +
    "#kzhp .card{background:linear-gradient(180deg,rgba(20,241,149,.12),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px;font-size:14px;line-height:1.5;color:#e9f3f1}" +
    "#kzhp .big{font-size:30px;font-weight:800;color:#fff;letter-spacing:-.5px;line-height:1.1}#kzhp .mut{color:#9fb7b2;font-size:12.5px}" +
    "#kzhp .row{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid rgba(255,255,255,.07)}#kzhp .row:first-child{border-top:0}#kzhp .row b{color:#fff;font-weight:600}" +
    "#kzhp .pill{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:999px;background:rgba(20,241,149,.16);color:#7dffc9;border:1px solid rgba(20,241,149,.35)}" +
    "#kzhp .btn{display:block;width:100%;box-sizing:border-box;text-align:center;background:#14f195;color:#032019;border:0;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-decoration:none}#kzhp .btn.sec{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.16)}" +
    "#kzhp .ref{display:flex;gap:6px;margin-top:8px}#kzhp .ref input{font-size:12px;padding:8px 10px}#kzhp .ref button{flex:none;width:auto;padding:8px 12px}" +
    "#kzhp ol{margin:6px 0 0;padding-left:22px}#kzhp ol li{padding:2px 0}#kzhp ol li.me{color:#7dffc9;font-weight:700}" +
    "#kzhp details summary{cursor:pointer;font-weight:600;color:#fff}#kzhp ul{margin:6px 0 0;padding-left:18px}#kzhp ul li{padding:2px 0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var btn = document.createElement("button");
  btn.id = "kzh"; btn.type = "button"; btn.setAttribute("aria-label", "Puntos, ayuda y soporte"); btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg>';
  var pn = document.createElement("div");
  pn.id = "kzhp"; pn.hidden = true; pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "Puntos, ayuda y soporte");
  pn.innerHTML = '<div class="hd"><div class="tb" role="tablist"><button type="button" role="tab" data-tab="pts" aria-selected="true">Puntos</button><button type="button" role="tab" data-tab="faq" aria-selected="false">Ayuda</button><button type="button" role="tab" data-tab="sup" aria-selected="false">Soporte</button></div><button type="button" class="x" data-h="x" aria-label="Cerrar">×</button></div>' +
    '<div class="sr" hidden><input type="search" id="kzhq" placeholder="Busca: comisiones, vaults, puntos…" autocomplete="off"></div><div class="bd" id="kzhb" aria-live="polite"></div>';
  document.body.appendChild(btn); document.body.appendChild(pn);
  var bd = pn.querySelector("#kzhb"), inp = pn.querySelector("#kzhq"), sr = pn.querySelector(".sr"), tab = "pts";

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function nf(n) { return (Math.round(+n || 0)).toLocaleString("es-ES"); }
  function short(a) { return a ? a.slice(0, 4) + "…" + a.slice(-4) : ""; }
  function wallet() { try { return (window.S && window.S.pk) || ""; } catch (e) { return ""; } }
  function bot(h) { var d = document.createElement("div"); d.className = "bt"; d.innerHTML = h; bd.appendChild(d); return d; }
  function card(h) { var d = document.createElement("div"); d.className = "card"; d.innerHTML = h; bd.appendChild(d); return d; }
  function user(t) { var d = document.createElement("div"); d.className = "us"; d.textContent = t; bd.appendChild(d); }
  function ops(list, cls) { var d = document.createElement("div"); d.className = "ops"; d.innerHTML = list.map(function (o) { return '<button type="button" class="' + (cls || "") + '" data-h="' + esc(o[0]) + '">' + esc(o[1]) + "</button>"; }).join(""); bd.appendChild(d); }
  function down() { bd.scrollTop = bd.scrollHeight; }

  /* ---------- Puntos ---------- */
  var RULES_HTML = "<details><summary>¿Cómo funciona?</summary><ul>" +
    "<li><b>Swap</b>: 1 punto por cada dólar (desde 10 $).</li>" +
    "<li><b>Posición en Orca</b>: 1 punto por cada 10 $ y día. ×2 si está en rango y ×1,5 a partir de 30 días.</li>" +
    "<li><b>Invitar</b>: te llevas el 10 % de los puntos de quien invites, sin quitárselos.</li>" +
    "<li>Tope de 5.000 puntos al día por swaps. Las trampas (cambios de ida y vuelta, wallets duplicadas) se excluyen.</li>" +
    "<li>Al cerrar la temporada, los puntos se convertirán en tokens Kosmic de forma proporcional. Las cantidades se anunciarán antes del reparto.</li>" +
    "</ul><p class='mut'>Por ahora cuentan Solana y Orca. Vaults, préstamos, Raydium y redes EVM llegarán más adelante. Los puntos no se compran ni se venden y no tienen valor económico por sí mismos.</p></details>";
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
    var head = '<span class="pill">Temporada ' + SEASON.n + "</span> <span class='mut'>desde el " + esc(SEASON.start) + "</span>";
    if (!w) {
      card(head + '<p style="margin:8px 0 10px">Gana puntos usando Kosmara: swaps y posiciones de liquidez en Solana. Al final de la temporada se convertirán en tokens Kosmic.</p><button type="button" class="btn" data-h="conn">Conectar wallet de Solana</button>');
      card(RULES_HTML);
      return;
    }
    if (!PTS_API) {
      card(head + '<p style="margin:8px 0 0">Tu wallet <b>' + esc(short(w)) + "</b> ya está participando. Cada operación que hagas desde Kosmara queda marcada en la blockchain y contará desde el inicio de la temporada.</p><p class='mut' style='margin:6px 0 0'>El contador se activará muy pronto. Aquí verás tus puntos, tu puesto y la clasificación.</p>");
      refCard(w, null);
      card(RULES_HTML);
      return;
    }
    var box = card(head + '<p class="mut" style="margin:8px 0 0">Cargando tus puntos…</p>');
    Promise.all([loadMe(w), loadTop()]).then(function () {
      if (tab !== "pts" || pn.hidden) return;
      bd.innerHTML = "";
      var d = ME.d;
      if (!d || ME.err) { card(head + '<p style="margin:8px 0 0">' + esc(ME.err || "No se pudo cargar el contador.") + "</p>"); card(RULES_HTML); return; }
      var pos = d.positions || [], inR = pos.filter(function (p) { return p.in_range; }).length;
      card(head + '<div class="big" style="margin-top:8px">' + nf(d.total) + ' <span style="font-size:15px;font-weight:600;color:#9fb7b2">puntos</span></div>' +
        '<div class="mut" style="margin:2px 0 8px">' + (d.rank ? "Puesto #" + nf(d.rank) + (TOP.d ? " de " + nf(TOP.d.wallets) : "") : "Aún sin puntos: haz tu primer swap o abre una posición") + "</div>" +
        '<div class="row"><span>Swaps</span><b>' + nf(d.swap) + '</b></div><div class="row"><span>Posiciones de liquidez</span><b>' + nf(d.lp) + '</b></div><div class="row"><span>Invitados (' + nf(d.invited) + ')</span><b>' + nf(d.ref) + "</b></div>" +
        (pos.length ? '<div class="row"><span>Posiciones que suman</span><b>' + pos.length + " · " + inR + " en rango</b></div>" : "") +
        (d.flagged ? '<p class="mut" style="margin:6px 0 0">Esta wallet está en revisión. Si crees que es un error, escríbenos desde Soporte.</p>' : "") +
        '<p class="mut" style="margin:8px 0 0">Los swaps se suman en unas horas y las posiciones una vez al día.</p>');
      refCard(w, d);
      if (TOP.d && TOP.d.top && TOP.d.top.length) {
        card("<details><summary>Clasificación</summary><ol>" + TOP.d.top.slice(0, 10).map(function (r) { return '<li class="' + (r.w === w ? "me" : "") + '">' + esc(short(r.w)) + " · " + nf(r.total) + "</li>"; }).join("") + "</ol></details>");
      }
      card(RULES_HTML);
    });
    void box;
  }
  function refCard(w, d) {
    card("<b>Invita y gana el 10 %</b><div class='mut'>Comparte tu enlace. Te llevas el 10 % de los puntos de quien entre con él, sin quitarle nada.</div>" +
      '<div class="ref"><input type="text" readonly value="' + esc(refLink(w)) + '" aria-label="Tu enlace de invitación"><button type="button" class="btn" data-h="copy">Copiar</button></div>');
  }

  /* ---------- Ayuda (preguntas frecuentes) ---------- */
  function topics() { ops(T.map(function (t) { return ["t:" + t[0], t[1]]; })); }
  function start() { bd.innerHTML = ""; bot("Hola. Elige un tema o escribe tu duda arriba."); topics(); }
  function topic(k) { var t = T.filter(function (x) { return x[0] === k; })[0]; user(t[1]); ops(Q.map(function (q, i) { return q[0] === k ? ["q:" + i, q[1]] : null; }).filter(Boolean), "q"); down(); }
  function answer(i) { var q = Q[i]; user(q[1]); bot(esc(q[2])); var rel = Q.map(function (x, j) { return x[0] === q[0] && j !== i ? ["q:" + j, x[1]] : null; }).filter(Boolean).slice(0, 3);
    if (rel.length) ops(rel, "q"); ops([["m", "Ver todos los temas"], ["tab:sup", "Hablar con soporte"]]); down(); }
  function search(v) {
    var w = norm(v).split(/\s+/).filter(function (x) { return x.length > 2; });
    if (!w.length) return start();
    var words = function (t) { return norm(t).split(/[^a-z0-9]+/).filter(function (y) { return y.length > 2; }); };
    var hit = function (L, x) { return L.some(function (y) { return y.indexOf(x) === 0 || (y.length > 3 && x.indexOf(y) === 0); }); };
    var R = Q.map(function (q, i) { var A = words(q[1] + " " + q[3]), B = words(q[2]), s = 0; w.forEach(function (x) { s += hit(A, x) ? 3 : hit(B, x) ? 1 : 0; }); return [i, s]; })
      .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    R = R.filter(function (x) { return x[1] >= R[0][1] / 2 && x[1] >= 2; }).slice(0, 5);
    bd.innerHTML = "";
    if (!R.length) { bot('No encuentro una respuesta para eso. Escríbenos a <a href="' + mailto("Duda Kosmara") + '">' + MAIL + "</a> y te contestamos."); topics(); return; }
    bot("Esto es lo que he encontrado:"); ops(R.map(function (x) { return ["q:" + x[0], Q[x[0]][1]]; }), "q");
  }

  /* ---------- Soporte ---------- */
  function mailto(subj) {
    var w = wallet(), body = "Hola, equipo de Kosmara:\n\n[Cuéntanos qué ha pasado]\n\n" + (w ? "Mi wallet (dirección pública): " + w + "\n" : "") + "Enlace de la transacción (si lo tienes): \n";
    return "mailto:" + MAIL + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
  }
  function support() {
    bd.innerHTML = "";
    card("<b>¿Necesitas ayuda?</b><p style='margin:6px 0 10px'>Escríbenos y te contestamos lo antes posible. Si es sobre una operación, incluye el enlace de la transacción (el botón «Ver ↗» que aparece al terminar).</p>" +
      '<a class="btn" href="' + mailto("Soporte Kosmara") + '">Escribir a soporte</a><p class="mut" style="margin:8px 0 0;text-align:center">' + MAIL + "</p>");
    card("<b>Antes de escribir</b><p style='margin:6px 0 10px'>Muchas dudas ya tienen respuesta en Ayuda: comisiones, firmas, rangos, vaults y puntos.</p>" + '<button type="button" class="btn sec" data-h="tab:faq">Ver preguntas frecuentes</button>');
    card("<b>Tu seguridad</b><p style='margin:6px 0 0'>Kosmara nunca te pedirá tu frase semilla ni tu clave privada, ni por email ni por redes. Solo escribimos desde " + MAIL + ".</p>");
    card('<a href="' + mailto("Puntos de Kosmara") + '">Problema con mis puntos</a> · <a href="' + mailto("Propuesta para Kosmara") + '">Enviar una idea</a>');
  }

  /* ---------- pestañas y eventos ---------- */
  function show(t) {
    tab = t;
    pn.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === t ? "true" : "false"); });
    sr.hidden = t !== "faq";
    if (t === "pts") points(); else if (t === "faq") { inp.value = ""; start(); } else support();
    bd.scrollTop = 0;
  }
  function open() { pn.hidden = false; btn.setAttribute("aria-expanded", "true"); show(tab); }
  function close() { pn.hidden = true; btn.setAttribute("aria-expanded", "false"); }
  btn.addEventListener("click", function () { if (pn.hidden) open(); else close(); });
  pn.addEventListener("click", function (e) {
    var tb = e.target.closest("[data-tab]"); if (tb) return show(tb.getAttribute("data-tab"));
    var b = e.target.closest("[data-h]"); if (!b) return; var h = b.getAttribute("data-h");
    if (h === "x") return close();
    if (h === "m") { inp.value = ""; return start(); }
    if (h.indexOf("tab:") === 0) return show(h.slice(4));
    if (h === "conn") { close(); var c = document.getElementById("bConn"); if (c) c.click(); return; }
    if (h === "copy") {
      var w = wallet(), t = refLink(w), done = function () { b.textContent = "¡Copiado!"; setTimeout(function () { b.textContent = "Copiar"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { var i = b.previousElementSibling; i.select(); });
      else { var i2 = b.previousElementSibling; i2.select(); try { document.execCommand("copy"); done(); } catch (x) {} }
      return;
    }
    if (h.indexOf("t:") === 0) return topic(h.slice(2)); if (h.indexOf("q:") === 0) return answer(+h.slice(2));
  });
  var tm = null; inp.addEventListener("input", function () { clearTimeout(tm); tm = setTimeout(function () { search(inp.value); }, 250); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !pn.hidden) { close(); btn.focus(); } });
  /* Se oculta mientras hay una ventana abierta (formularios de depósito, wallets…), para no tapar botones.
     Además registra la wallet en el contador en cuanto se conecta y refresca la pestaña de puntos si cambia. */
  var lastW = "";
  setInterval(function () {
    var m = document.querySelector(".m:not([hidden]),#sheet:not([hidden]),.kzc"); btn.style.display = m ? "none" : ""; if (m && !pn.hidden) close();
    var w = wallet();
    if (w !== lastW) { lastW = w; if (w) register(w); if (!pn.hidden && tab === "pts") points(); }
  }, 600);
})();
