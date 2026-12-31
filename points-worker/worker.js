/* Kosmara · contador de puntos (Cloudflare Worker + base de datos D1).
 *
 * Qué hace:
 *  - La web registra la wallet conectada (POST /register) y muestra sus puntos (GET /me) y la clasificación (GET /top).
 *  - Cada hora (Cron Trigger) revisa en la cadena las transacciones de esas wallets que llevan la marca
 *    «kosmara» (programa Memo) y suma puntos:
 *      · Swap: 1 punto por cada dólar movido. El volumen se calcula a partir de la comisión de Kosmara
 *        (0,2 %) que llega a la cuenta de cobro, así que no se puede inflar desde fuera.
 *      · Posición de liquidez en Orca abierta desde Kosmara: 1 punto por cada 10 $ y día;
 *        x2 si está en rango y x1,5 a partir de 30 días abierta. El valor se lee de la cadena cada día.
 *      · Referidos: quien invita recibe el 10 % de los puntos de sus invitados (sin quitárselos a ellos).
 *  - Límites contra abusos: volumen mínimo por swap, tope diario de puntos por swaps, valor mínimo
 *    por posición y wallets marcadas a mano (GET /admin/flag).
 *
 * Variables (Settings → Variables and Secrets):
 *  HELIUS_RPC      (secreto) URL completa del RPC de Helius con su clave, SIN restricción de dominio.
 *  ALLOWED_ORIGIN  https://kosmarafi.github.io
 *  ADMIN_KEY       (secreto) clave larga para /admin/flag
 *  SEASON_START    fecha de inicio de la temporada, p. ej. 2026-12-09
 *  /cache: caché de datos públicos de mercado (préstamos y vaults) para que la web cargue al instante.
 *  RELAY_API_KEY   (secreto) clave de Relay para POST /relay/quote (depósitos desde Solana o Bitcoin en una firma y direcciones de depósito de BTC)
 *  ZEROX_API_KEY   (secreto) clave de 0x para GET /zx/quote (loops de Morpho en redes EVM)
 *  POST /kam/{deposit|borrow|repay|withdraw} y /kam/kv/{deposit|withdraw}: transacciones de Kamino Lend y Kamino Earn (la API de Kamino no admite llamadas desde el navegador)
 * Enlace a la base de datos D1 con el nombre DB (ver schema.sql y LEEME.md).
 */

const FEE_TO = "7ZeR8DKhdDDXsYHk5oBWPvf9edAzF6cvaJBmuJsry9Uw"; // cuenta KOSMARA SOL (comisiones de swap)
const FEE_RATE = 0.002; // 0,2 %
const WHIRLPOOL = "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc";
const SOL_MINT = "So11111111111111111111111111111111111111112";
const STABLE = { EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 1, Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 1 };

const RULES = {
  swapPerUsd: 1, // puntos por dólar de swap
  swapMinUsd: 10, // swaps más pequeños no puntúan
  swapDailyCap: 5000, // máximo de puntos por swaps al día y wallet
  lpUsdPerPoint: 10, // 1 punto por cada 10 $ y día
  lpInRange: 2,
  lpLongDays: 30,
  lpLongMult: 1.5,
  lpMinUsd: 20, // posiciones más pequeñas no puntúan
  refShare: 0.1, // 10 % para quien invita
  vaultUsdPerPoint: 10, // Bóveda Kosmara: 1 punto por cada 10 $ y día…
  vaultMult: 2, // …con ×2
  vaultMinUsd: 20,
};
/* Bóveda Kosmara (Base): ERC-4626 sobre Morpho, activo USDC (6 decimales) */
const KZ_VAULT = "0x6C10bf4e658C1e247f84d2190Ee59f26e9723919";
const VAULTS_PER_RUN = 100;
const WALLETS_PER_RUN = 12; // límite de peticiones del plan gratuito (50 por ejecución)
const POSITIONS_PER_RUN = 100;
const DAY = 86400;

/* ---------- utilidades ---------- */
const now = () => Math.floor(Date.now() / 1000);
/* ---------- Métricas (volumen y comisiones de cada operación) y referidos de creadores ----------
 * Cada comisión que el contador comprueba se apunta en la tabla fees. Si la wallet entró por el enlace de un creador
 * (?ref=CODIGO) hace menos de CREATOR_DAYS días, se le apunta su parte (CREATOR_PCT de la comisión) en la misma fila. */
const CREATOR_PCT = 0.25, CREATOR_DAYS = 365;
let FEET = false;
async function feeTable(env) {
  if (FEET) return;
  for (const q of ["CREATE TABLE IF NOT EXISTS fees (sig TEXT PRIMARY KEY, w TEXT, kind TEXT, vol REAL, fee REAL, code TEXT, cut REAL DEFAULT 0, ts INTEGER)",
    "CREATE INDEX IF NOT EXISTS fees_ts ON fees(ts)", "CREATE INDEX IF NOT EXISTS fees_code ON fees(code)",
    "CREATE TABLE IF NOT EXISTS creators (code TEXT PRIMARY KEY, w TEXT, name TEXT, pct REAL, days INTEGER, paid REAL DEFAULT 0, created INTEGER)"]) await env.DB.prepare(q).run();
  FEET = true;
}
async function feeAdd(env, sig, w, kind, vol, fee, ts) {
  try {
    if (!(fee > 0) || !w) return;
    await feeTable(env);
    let code = null, cut = 0;
    const r = await env.DB.prepare("SELECT c.code, c.pct, c.days, x.created FROM wallets x JOIN creators c ON c.w = x.ref WHERE x.w=?1 AND x.flagged=0").bind(w).first();
    if (r && (ts || now()) - (r.created || 0) <= (r.days || CREATOR_DAYS) * 86400) { code = r.code; cut = fee * (r.pct != null ? r.pct : CREATOR_PCT); }
    await env.DB.prepare("INSERT OR IGNORE INTO fees (sig, w, kind, vol, fee, code, cut, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)").bind(sig, w, kind, vol || 0, fee, code, cut, ts || now()).run();
  } catch (e) {}
}
/* Cifras de un creador (las ve él en su panel y Cristian en /admin/stats) */
async function creatorStats(env, c) {
  const t = now(), a = await env.DB.prepare("SELECT COUNT(*) AS n FROM wallets WHERE ref=?1 AND flagged=0").bind(c.w).first();
  const s = await env.DB.prepare("SELECT COALESCE(SUM(vol),0) AS vol, COALESCE(SUM(fee),0) AS fee, COALESCE(SUM(cut),0) AS cut, COUNT(DISTINCT w) AS act FROM fees WHERE code=?1").bind(c.code).first();
  const s30 = await env.DB.prepare("SELECT COALESCE(SUM(vol),0) AS vol, COALESCE(SUM(cut),0) AS cut, COUNT(DISTINCT w) AS act FROM fees WHERE code=?1 AND ts>?2").bind(c.code, t - 30 * 86400).first();
  const m = (await env.DB.prepare("SELECT strftime('%Y-%m', ts, 'unixepoch') AS m, SUM(vol) AS vol, SUM(cut) AS cut, COUNT(DISTINCT w) AS act FROM fees WHERE code=?1 GROUP BY m ORDER BY m DESC LIMIT 12").bind(c.code).all()).results || [];
  const r2 = (x) => Math.round((+x || 0) * 100) / 100;
  return { code: c.code, name: c.name || c.code, pct: c.pct != null ? c.pct : CREATOR_PCT, days: c.days || CREATOR_DAYS, users: a.n, active: s.act, vol: r2(s.vol), fee: r2(s.fee), earned: r2(s.cut), paid: r2(c.paid), owed: r2(s.cut - (c.paid || 0)),
    d30: { vol: r2(s30.vol), earned: r2(s30.cut), active: s30.act }, months: m.map((x) => ({ m: x.m, vol: r2(x.vol), earned: r2(x.cut), active: x.act })) };
}
const isCode = (x) => /^[a-z0-9_-]{2,24}$/.test(String(x || ""));
const today = () => new Date().toISOString().slice(0, 10);
const isSol = (a) => typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
const isEvm = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
const isAddr = (a) => isSol(a) || isEvm(a);
const normW = (a) => (isEvm(a) ? a.toLowerCase() : a);

/* Comisión de Kosmara en Relay: 20 bps (0,2 %) del importe de entrada; se acumula en USDC de Base y se reclama desde esta wallet. */
const RELAY_FEE_TO = "0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154", RELAY_FEE_BPS = 20;
function cors(env, res) {
  const h = new Headers(res.headers);
  h.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN || "*");
  h.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  h.set("Access-Control-Allow-Headers", "content-type");
  h.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers: h });
}
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json" } });

/* ---------- Caché de datos de mercado (tipos de préstamo, reservas, vaults) ----------
   La web pide aquí los datos públicos de los protocolos en vez de ir a cada API: se guardan en la caché de Cloudflare
   y se sirven al instante; si tienen más de 2 min, se sirve la copia y se renueva por detrás (hasta 30 min).
   Solo hosts de la lista, solo lecturas públicas (eth_call y consultas GraphQL de mercado, nunca de un usuario). */
const DC_HOSTS = new Set(["api.v3.aave.com", "api.v4.aave.com", "blue-api.morpho.org", "api.morpho.org", "api.kamino.finance", "lite-api.jup.ag", "api.fluid.instadapp.io",
  "eth.drpc.org", "arb1.arbitrum.io", "mainnet.base.org", "mainnet.optimism.io", "bsc-dataseed.binance.org", "api.avax.network", "polygon-rpc.com", "rpc.plasma.to",
  "rpc.gnosischain.com", "rpc.linea.build", "rpc.scroll.io", "rpc.mantle.xyz", "rpc.soniclabs.com", "mainnet.era.zksync.io", "forno.celo.org", "andromeda.metis.io",
  "rpc-gel.inkonchain.com", "rpc.soneium.org", "rpc.monad.xyz", "rpc.xlayer.tech"]);
const DC_FRESH = 120, DC_MAX = 1800;
async function dcKey(s) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return "https://kz-cache.local/" + [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join(""); }
async function dcFetch(u, b) {
  const r = await fetch(u, b == null ? { headers: { accept: "application/json" } } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
  const t = await r.text();
  if (!r.ok) throw new Error("HTTP " + r.status);
  JSON.parse(t); /* solo se guarda JSON válido */
  return t;
}
async function dataCache(req, ctx) {
  let o; try { o = await req.json(); } catch (e) { return json({ message: "Petición no válida" }, 400); }
  let url; try { url = new URL(String(o.u || "")); } catch (e) { return json({ message: "URL no válida" }, 400); }
  const host = url.hostname, b = o.b == null ? null : o.b, bs = b == null ? "" : JSON.stringify(b);
  if (url.protocol !== "https:" || !(DC_HOSTS.has(host) || host.endsWith(".publicnode.com"))) return json({ message: "Host no permitido" }, 403);
  if (bs.length > 200000) return json({ message: "Demasiado grande" }, 413);
  const L = Array.isArray(b) ? b : b ? [b] : [];
  if (L.some((x) => x && x.jsonrpc && x.method !== "eth_call")) return json({ message: "Solo lecturas" }, 403);
  if (!L.some((x) => x && x.jsonrpc) && /userSupplies|userBorrows|userPositions|userMarketState|"user"|"owner"/i.test(bs)) return json({ message: "Datos de usuario: no se guardan" }, 403);
  if (/\/users?\/|positions\?|obligations/i.test(url.pathname + url.search)) return json({ message: "Datos de usuario: no se guardan" }, 403);
  const key = new Request(await dcKey(url.href + "|" + bs)), cache = caches.default, hit = await cache.match(key);
  const save = async () => { const t = await dcFetch(url.href, b); await cache.put(key, new Response(t, { headers: { "content-type": "application/json", "cache-control": "max-age=" + DC_MAX, "x-at": String(Date.now()) } })); return t; };
  if (hit) {
    const age = (Date.now() - Number(hit.headers.get("x-at") || 0)) / 1000;
    if (age > DC_FRESH && ctx) ctx.waitUntil(save().catch(() => {}));
    return new Response(hit.body, { headers: { "content-type": "application/json", "x-kz-cache": age > DC_FRESH ? "stale" : "hit" } });
  }
  try { return new Response(await save(), { headers: { "content-type": "application/json", "x-kz-cache": "miss" } }); }
  catch (e) { return json({ message: String(e.message || e) }, 502); }
}

async function rpc(env, method, params) {
  const r = await fetch(env.HELIUS_RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(method + ": " + (j.error.message || "error"));
  return j.result;
}
// Varias llamadas en una sola petición HTTP (cuenta como una sola para el límite del plan gratuito).
async function rpcBatch(env, calls) {
  if (!calls.length) return [];
  const body = calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: c[0], params: c[1] }));
  const r = await fetch(env.HELIUS_RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error("El RPC no admite lotes");
  const out = [];
  for (const x of j) out[x.id] = x.error ? null : x.result;
  return out;
}

async function prices(mints) {
  const ids = [...new Set(mints)].filter(Boolean);
  const P = {};
  for (const m of ids) if (STABLE[m]) P[m] = 1;
  const ask = ids.filter((m) => !P[m]);
  if (ask.length) {
    try {
      const r = await fetch("https://lite-api.jup.ag/price/v3?ids=" + ask.slice(0, 50).join(","));
      const j = await r.json();
      for (const m of ask) if (j[m] && j[m].usdPrice) P[m] = +j[m].usdPrice;
    } catch (e) {}
  }
  return P;
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58(bytes) {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let s = "";
  while (n > 0n) {
    s = B58[Number(n % 58n)] + s;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    s = "1" + s;
  }
  return s;
}
const u128 = (d, o) => {
  let v = 0n;
  for (let i = 15; i >= 0; i--) v = (v << 8n) + BigInt(d[o + i]);
  return v;
};
const i32 = (d, o) => new DataView(d.buffer, d.byteOffset).getInt32(o, true);

/* ---------- puntos ---------- */
async function addPoints(env, w, kind, pts) {
  if (!(pts > 0)) return;
  const col = kind === "swap" ? "swap" : "lp";
  await env.DB.prepare(`UPDATE wallets SET ${col}=${col}+?1 WHERE w=?2`).bind(pts, w).run();
  const row = await env.DB.prepare("SELECT ref FROM wallets WHERE w=?1").bind(w).first();
  if (row && row.ref) await env.DB.prepare("UPDATE wallets SET refp=refp+?1 WHERE w=?2 AND flagged=0").bind(pts * RULES.refShare, row.ref).run();
}

/* Lee las transacciones nuevas de una wallet y apunta swaps y posiciones abiertas desde Kosmara */
async function scanWallet(env, wr, solUsd) {
  const opt = { limit: 100 };
  if (wr.last_sig) opt.until = wr.last_sig;
  const sigs = (await rpc(env, "getSignaturesForAddress", [wr.w, opt])) || [];
  const mine = sigs.filter((s) => !s.err && s.memo && /kosmara:v1/.test(s.memo) && (s.blockTime || 0) >= (wr.since || 0));
  if (sigs.length) await env.DB.prepare("UPDATE wallets SET last_sig=?1 WHERE w=?2").bind(sigs[0].signature, wr.w).run();
  if (!mine.length) return;
  const txs = await rpcBatch(env, mine.map((s) => ["getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 1, commitment: "confirmed" }]]));
  for (let i = 0; i < mine.length; i++) {
    const tx = txs[i];
    if (!tx || (tx.meta && tx.meta.err)) continue;
    const sig = mine[i].signature;
    const seen = await env.DB.prepare("SELECT 1 FROM events WHERE sig=?1").bind(sig).first();
    if (seen) continue;
    const all = [].concat(tx.transaction.message.instructions || [], ...((tx.meta && tx.meta.innerInstructions) || []).map((x) => x.instructions || []));
    // 1) comisión de Kosmara → volumen del swap
    let lam = 0;
    for (const ix of all) {
      const p = ix.parsed;
      if (ix.program === "system" && p && p.type === "transfer" && p.info && p.info.destination === FEE_TO && p.info.source === wr.w) lam += +p.info.lamports || 0;
    }
    let pts = 0, usd = 0, kind = "tx";
    const feeL = lam, memo = String(mine[i].memo || "");
    /* Depósito en una bóveda (Jupiter Earn, 0,1 %) o préstamo (Jupiter Lend, 0,1 %): puntos por día sobre lo que entró desde Kosmara */
    if (lam > 0 && solUsd > 0 && /kosmara:v1:(vault:dep|borrow)/.test(memo)) {
      const hk = /borrow/.test(memo) ? "jl" : "je";
      usd = ((lam / 1e9) * solUsd) / 0.001; kind = hk === "jl" ? "borrow" : "vault";
      await holdAdd(env, wr.w, hk, usd, mine[i].blockTime || now());
      lam = 0;
    }
    if (lam > 0 && solUsd > 0) {
      kind = "swap";
      usd = ((lam / 1e9) * solUsd) / FEE_RATE;
      if (usd >= RULES.swapMinUsd) {
        const d = today();
        const cur = await env.DB.prepare("SELECT day, day_swap FROM wallets WHERE w=?1").bind(wr.w).first();
        const used = cur && cur.day === d ? cur.day_swap : 0;
        pts = Math.max(0, Math.min(usd * RULES.swapPerUsd, RULES.swapDailyCap - used));
        await env.DB.prepare("UPDATE wallets SET day=?1, day_swap=?2 WHERE w=?3").bind(d, used + pts, wr.w).run();
      }
    }
    // 2) posición de Orca creada en esta transacción (cuenta nueva del programa Whirlpool de 216 bytes)
    for (const ix of all) {
      const p = ix.parsed;
      if (ix.program !== "system" || !p || p.type !== "createAccount" || !p.info) continue;
      const sp = +p.info.space, dex = p.info.owner === WHIRLPOOL && sp === 216 ? "orca" : p.info.owner === RAYCL && sp < 400 ? "ray" : p.info.owner === DLMM && sp >= 8120 && sp < 10000 ? "met" : "";
      if (dex) {
        kind = kind === "swap" ? "swap+lp" : "lp";
        const t = mine[i].blockTime || now();
        await posCols(env);
        await env.DB.prepare("INSERT OR IGNORE INTO positions (pos, w, opened, last_acc, dex) VALUES (?1, ?2, ?3, ?3, ?4)").bind(p.info.newAccount, wr.w, t, dex).run();
      }
    }
    await env.DB.prepare("INSERT OR IGNORE INTO events (sig, w, kind, usd, pts, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(sig, wr.w, kind, usd, pts, mine[i].blockTime || now()).run();
    if (feeL > 0 && solUsd > 0) await feeAdd(env, sig, wr.w, kind === "swap+lp" ? "swap" : kind, usd, (feeL / 1e9) * solUsd, mine[i].blockTime || now());
    if (pts > 0) await addPoints(env, wr.w, "swap", pts);
  }
}

/* ---------- Puntos v2 ----------
 * Posiciones de liquidez abiertas desde Kosmara (Orca, Raydium y Meteora): 1 punto por cada 10 $ y día, ×2 en rango, ×1,5 desde 30 días.
 * Bóvedas de otros (Jupiter Earn, Aave, Morpho) y préstamos (Jupiter Lend, Aave, Morpho, Spark) hechos desde Kosmara:
 * 1 punto por cada 10 $ y día sobre lo que entró desde Kosmara (se calcula por la comisión pagada) y que sigue dentro;
 * los préstamos solo si la salud es ≥ 1,3. Si retiras o devuelves, lo que cuenta baja y ya no vuelve a subir. */
let POSCOLS = false, HOLDT = false;
async function posCols(env) { if (POSCOLS) return; try { await env.DB.prepare("ALTER TABLE positions ADD COLUMN dex TEXT DEFAULT 'orca'").run(); } catch (e) {} POSCOLS = true; }
async function holdTable(env) { if (HOLDT) return; await env.DB.prepare("CREATE TABLE IF NOT EXISTS holds (k TEXT PRIMARY KEY, w TEXT, kind TEXT, cap REAL DEFAULT 0, opened INTEGER, last_acc INTEGER, usd REAL DEFAULT 0, pts REAL DEFAULT 0)").run(); HOLDT = true; }
async function holdAdd(env, w, kind, usd, t) {
  if (!(usd > 0)) return; await holdTable(env);
  await env.DB.prepare("INSERT INTO holds (k, w, kind, cap, opened, last_acc) VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT(k) DO UPDATE SET cap=cap+?4").bind(kind + ":" + w, w, kind, usd, t).run();
}
/* Puntos de swap con el tope diario (lo usan los swaps de Solana y los de redes EVM) */
async function swapAdd(env, w, usd) {
  if (!(usd >= RULES.swapMinUsd)) return 0;
  const d = today(), cur = await env.DB.prepare("SELECT day, day_swap FROM wallets WHERE w=?1").bind(w).first(), used = cur && cur.day === d ? cur.day_swap : 0;
  const pts = Math.max(0, Math.min(usd * RULES.swapPerUsd, RULES.swapDailyCap - used));
  await env.DB.prepare("UPDATE wallets SET day=?1, day_swap=?2 WHERE w=?3").bind(d, used + pts, w).run();
  if (pts > 0) await addPoints(env, w, "swap", pts);
  return pts;
}
const u64 = (d, o) => new DataView(d.buffer, d.byteOffset).getBigUint64(o, true);
function clAmounts(L, sp, lo, hi) { const sa = Math.pow(1.0001, lo / 2), sb = Math.pow(1.0001, hi / 2); let a = 0, b = 0; if (sp <= sa) a = (L * (sb - sa)) / (sa * sb); else if (sp >= sb) b = L * (sb - sa); else { a = (L * (sb - sp)) / (sp * sb); b = L * (sp - sa); } return [a, b]; }
/* Una vez al día por posición: lee su valor y si está en rango, y suma los puntos de los días completos */
async function accruePositions(env) {
  await posCols(env);
  const t = now();
  const { results } = await env.DB.prepare("SELECT p.pos, p.w, p.opened, p.last_acc, p.dex FROM positions p JOIN wallets w ON w.w=p.w WHERE p.closed=0 AND w.flagged=0 AND p.last_acc<=?1 LIMIT ?2").bind(t - DAY, POSITIONS_PER_RUN).all();
  if (!results.length) return;
  const pa = (await rpc(env, "getMultipleAccounts", [results.map((r) => r.pos), { encoding: "base64" }])).value;
  const P = [];
  results.forEach((r, i) => {
    const a = pa[i];
    if (!a) return P.push({ r, closed: true });
    const d = b64(a.data[0]);
    if (a.owner === WHIRLPOOL && d.length >= 96) P.push({ r, k: "orca", pool: b58(d.slice(8, 40)), liq: u128(d, 72), lo: i32(d, 88), hi: i32(d, 92) });
    else if (a.owner === RAYCL && d.length >= 97) P.push({ r, k: "ray", pool: b58(d.slice(41, 73)), liq: u128(d, 81), lo: i32(d, 73), hi: i32(d, 77) });
    else if (a.owner === DLMM && d.length >= 7920) P.push({ r, k: "met", pool: b58(d.slice(8, 40)), lo: i32(d, 7912), hi: i32(d, 7916), d });
    else P.push({ r, closed: true });
  });
  const pools = [...new Set(P.filter((x) => x.pool).map((x) => x.pool))];
  const W = {};
  if (pools.length) {
    const wa = (await rpc(env, "getMultipleAccounts", [pools, { encoding: "base64" }])).value;
    pools.forEach((k, i) => {
      const a = wa[i]; if (!a) return; const d = b64(a.data[0]);
      if (a.owner === WHIRLPOOL) W[k] = { sp: Number(u128(d, 65)) / 2 ** 64, tick: i32(d, 81), mA: b58(d.slice(101, 133)), mB: b58(d.slice(181, 213)) };
      else if (a.owner === RAYCL) W[k] = { sp: Number(u128(d, 253)) / 2 ** 64, tick: i32(d, 269), mA: b58(d.slice(73, 105)), mB: b58(d.slice(105, 137)), dA: d[233], dB: d[234] };
      else if (a.owner === DLMM) W[k] = { act: i32(d, 76), mA: b58(d.slice(88, 120)), mB: b58(d.slice(120, 152)) };
    });
  }
  /* Meteora: lo tuyo en cada bin = tus participaciones / las totales del bin × lo que hay en el bin (cuentas bin_array) */
  const BA = {}, bak = [];
  for (const x of P) if (x.k === "met" && W[x.pool]) for (let ix = Math.floor(x.lo / 70); ix <= Math.floor(x.hi / 70); ix++) {
    const id = x.pool + ":" + ix; if (BA[id] !== undefined) continue; BA[id] = null;
    const ib = new Uint8Array(8); new DataView(ib.buffer).setBigInt64(0, BigInt(ix), true);
    bak.push([id, await pda([new TextEncoder().encode("bin_array"), b58dec(x.pool), ib], DLMM)]);
  }
  if (bak.length) { const ba = (await rpc(env, "getMultipleAccounts", [bak.map((z) => z[1]), { encoding: "base64" }])).value || []; bak.forEach((z, i) => { if (ba[i]) BA[z[0]] = b64(ba[i].data[0]); }); }
  const mints = [...new Set(Object.values(W).flatMap((w) => [w.mA, w.mB]))];
  const DEC = {};
  if (mints.length) {
    const ma = (await rpc(env, "getMultipleAccounts", [mints, { encoding: "base64" }])).value;
    mints.forEach((m, i) => { if (ma[i]) DEC[m] = b64(ma[i].data[0])[44]; });
  }
  const PX = await prices(mints);
  for (const x of P) {
    const r = x.r;
    if (x.closed) { await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(r.pos).run(); continue; }
    const w = W[x.pool];
    const days = Math.floor((t - r.last_acc) / DAY);
    if (!w || days < 1) continue;
    let a = 0, b = 0, inRange = false;
    if (x.k === "met") {
      let empty = true;
      for (let bin = x.lo; bin <= x.hi; bin++) {
        const sh = u128(x.d, 72 + 16 * (bin - x.lo)); if (sh === 0n) continue; empty = false;
        const ix = Math.floor(bin / 70), bd = BA[x.pool + ":" + ix]; if (!bd) continue;
        const o = 56 + (bin - ix * 70) * 144, sup = u128(bd, o + 32); if (sup === 0n) continue;
        a += Number((u64(bd, o) * sh) / sup); b += Number((u64(bd, o + 8) * sh) / sup);
      }
      if (empty) { await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(r.pos).run(); continue; }
      inRange = w.act >= x.lo && w.act <= x.hi;
    } else {
      if (x.liq === 0n && x.k === "ray") { await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(r.pos).run(); continue; }
      [a, b] = clAmounts(Number(x.liq), w.sp, x.lo, x.hi);
      inRange = w.tick >= x.lo && w.tick < x.hi;
    }
    const dA = w.dA != null ? w.dA : DEC[w.mA] ?? 9, dB = w.dB != null ? w.dB : DEC[w.mB] ?? 6;
    const usd = (a / 10 ** dA) * (PX[w.mA] || 0) + (b / 10 ** dB) * (PX[w.mB] || 0);
    const long = t - r.opened >= RULES.lpLongDays * DAY;
    const pts = usd >= RULES.lpMinUsd ? (usd / RULES.lpUsdPerPoint) * days * (inRange ? RULES.lpInRange : 1) * (long ? RULES.lpLongMult : 1) : 0;
    await env.DB.prepare("UPDATE positions SET last_acc=last_acc+?1, usd=?2, in_range=?3, pts=pts+?4 WHERE pos=?5").bind(days * DAY, usd, inRange ? 1 : 0, pts, r.pos).run();
    if (pts > 0) await addPoints(env, r.w, "lp", pts);
  }
}
/* Lo que hay ahora en bóvedas y préstamos de una wallet (para los puntos diarios) */
async function measureSol(w, kinds, use) {
  const out = {};
  if (kinds.je) { use(); const L = await (await fetch("https://lite-api.jup.ag/lend/v1/earn/positions?users=" + w)).json(); let u = 0;
    (Array.isArray(L) ? L : []).forEach((p) => { const tk = p.token || {}, as = tk.asset || {}, dec = +tk.decimals || +as.decimals || 6; u += (+p.underlyingAssets || +p.underlyingBalance || 0) / Math.pow(10, dec) * (+as.price || 0); }); out.je = { usd: u }; }
  if (kinds.jl) { use(); const L = await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/positions?users=" + w)).json(); let du = 0, hf = Infinity;
    (Array.isArray(L) ? L : []).forEach((p) => { if (p.isLiquidated) return; const v = p.vault || {}, s = v.supplyToken || {}, b = v.borrowToken || {}, lt = (+v.liquidationThreshold || 0) / 1000;
      const cu = (+p.supply || 0) / Math.pow(10, +s.decimals || 0) * (+s.price || 0), d = (+p.borrow || 0) / Math.pow(10, +b.decimals || 0) * (+b.price || 0); if (d > 0) { du += d; if (lt > 0) hf = Math.min(hf, cu * lt / d); } }); out.jl = { usd: du, hf }; }
  return out;
}
const MOP = "vaultPositions{state{assetsUsd}} marketPositions{healthFactor state{borrowAssetsUsd}}";
async function measureEvm(w, kinds, use, G) {
  const out = {}; let sup = 0, bor = 0, hf = Infinity;
  if (!G.mk) { use(); G.mk = ((await gql(AAVE3, "query{markets(request:{chainIds:[" + AL_CHAINS.join(",") + "]}){address name chain{chainId} reserves{underlyingToken{symbol address} supplyInfo{apy{value}} size{usd}}}}")).markets) || []; }
  const mkl = "[" + G.mk.map((m) => '{address:"' + m.address + '",chainId:' + m.chain.chainId + "}").join(",") + "]";
  use(); const D0 = await gql(AAVE3, 'query{s:userSupplies(request:{markets:' + mkl + ',user:"' + w + '"}){balance{usd}} b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} debt{usd}}}');
  (D0.s || []).forEach((x) => { sup += +((x.balance || {}).usd || 0); });
  const dk = {}; (D0.b || []).forEach((x) => { const u = +((x.debt || {}).usd || 0); if (u > 0) { bor += u; dk[x.market.chain.chainId + ":" + x.market.address.toLowerCase()] = x.market; } });
  const MD = Object.values(dk).slice(0, 10);
  if (kinds.evb && MD.length) { use(); const H = await gql(AAVE3, "query{" + MD.map((m, i) => "m" + i + ':userMarketState(request:{market:"' + m.address + '",chainId:' + m.chain.chainId + ',user:"' + w + '"}){healthFactor}').join(" ") + "}");
    MD.forEach((m, i) => { const h = (H["m" + i] || {}).healthFactor; if (h != null) hf = Math.min(hf, +h); }); }
  try { use(); const j = await (await fetch("https://blue-api.morpho.org/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: 'query{a:userByAddress(address:"' + w + '",chainId:1){' + MOP + '} b:userByAddress(address:"' + w + '",chainId:8453){' + MOP + "}}" }) })).json(), Dm = j.data || {};
    ["a", "b"].forEach((al) => { const u = Dm[al] || {}; (u.vaultPositions || []).forEach((v) => { sup += +((v.state || {}).assetsUsd || 0); }); (u.marketPositions || []).forEach((p) => { const bu = +((p.state || {}).borrowAssetsUsd || 0); if (bu > 0.5) { bor += bu; if (p.healthFactor != null) hf = Math.min(hf, +p.healthFactor); } }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
  if (kinds.evb) { try { use(); const h = (await evmRaw(AL_RPC[1], [{ to: SPARK_POOL, data: "0xbf92857c" + w.slice(2).toLowerCase().padStart(64, "0") }]))[0], Wd = wordsOf(h);
    if (Wd.length >= 6) { const d = Number(BigInt("0x" + Wd[1])) / 1e8; if (d > 0) { bor += d; hf = Math.min(hf, Number(BigInt("0x" + Wd[5])) / 1e18); } } } catch (e) { if (String(e && e.message) === "budget") throw e; } }
  out.evv = { usd: sup }; out.evb = { usd: bor, hf };
  return out;
}
async function accrueHolds(env, budget) {
  await holdTable(env);
  const t = now();
  const { results } = await env.DB.prepare("SELECT h.k, h.w, h.kind, h.cap, h.last_acc FROM holds h JOIN wallets w ON w.w=h.w WHERE w.flagged=0 AND h.cap>0 AND h.last_acc<=?1 ORDER BY h.last_acc LIMIT 30").bind(t - DAY).all();
  if (!results.length) return { holds: 0 };
  let left = budget || 14; const use = () => { if (left <= 0) throw new Error("budget"); left--; }, G = {}, BYW = {};
  results.forEach((r) => { (BYW[r.w] = BYW[r.w] || []).push(r); });
  let n = 0;
  for (const w of Object.keys(BYW)) {
    if (left < 3) break;
    const L = BYW[w], kinds = {}; L.forEach((r) => { kinds[r.kind] = 1; });
    let M = null;
    try { M = isEvm(w) ? await measureEvm(w, kinds, use, G) : await measureSol(w, kinds, use); } catch (e) { if (String(e && e.message) === "budget") break; continue; }
    for (const r of L) {
      const m = M[r.kind]; if (!m) continue;
      const days = Math.floor((t - r.last_acc) / DAY); if (days < 1) continue;
      const cur = m.usd || 0, val = Math.min(r.cap, cur), healthy = !(r.kind === "jl" || r.kind === "evb") || !(m.hf < 1.3);
      const pts = val >= RULES.lpMinUsd && healthy ? (val / RULES.lpUsdPerPoint) * days : 0;
      await env.DB.prepare("UPDATE holds SET last_acc=last_acc+?1, usd=?2, cap=?3, pts=pts+?4 WHERE k=?5").bind(days * DAY, cur, Math.min(r.cap, cur), pts, r.k).run();
      if (pts > 0) await addPoints(env, r.w, "lp", pts);
      n++;
    }
  }
  return { holds: n, left };
}
/* Comprobación de una operación EVM hecha desde Kosmara: la comisión de Kosmara tiene que estar en la propia transacción */
/* Contrato oficial de Morpho para loops con 0x (ZeroExLeverageBundlesV1), por red */
const ZX_BUNDLE = { 1: "0x6E9Ad40D9340B6115354b219eB77e438B9F48D60", 8453: "0xb693602B277174b5D5808395820885d4C5Ae75FB", 42161: "0xe9c4452E0714e59bdDC0474fF81794187c21c898", 10: "0xf5Ca1102fd22114880A1aF3f4232965202deb69a", 137: "0x91F08A83ED2797a7b13a9bDb3Ad78E736f9e2B01" };
const EV_RCV = "0xfb6db00f8dc3909c11ae836e7d8d249869d4a154", EV_LLAMA = { 1: "ethereum", 8453: "base", 42161: "arbitrum", 10: "optimism", 56: "bsc", 137: "polygon", 9745: "plasma" };
const EV_BORROW = ["0xb3d084820fb1a9decffb176436bd02558d15fac9b0ddfed8c465bc7359d7dce0", "0x9b1bfa7fa9ee420a16e124f794c35ac9f90472acc99140eb2f6447c714cad8eb", "0x570954540bed6b1304a87dfe815a5eda4a648f7097a16240dcd85c9b5fd42a43"];
const EV_VAULT = ["0x2b627736bca15cd5381dcf80b0bf11fd197d01a037c52b927a881a10fb73ba61", "0xdcbc1c05240f31ff3ad067ef1ee35ce4997762752e3a095284754544f4c709d7"];
const EV_TR = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
async function evCheck(env, w, chain, hash) {
  const k = "evm:" + chain + ":" + hash.toLowerCase();
  if (await env.DB.prepare("SELECT 1 FROM events WHERE sig=?1").bind(k).first()) return { ok: true, seen: true };
  const r = await fetch(AL_RPC[chain], { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_getTransactionReceipt", params: [hash] }) }), j = await r.json(), rc = j.result;
  if (!rc) return { ok: false, pending: true };
  const from = String(rc.from || "").toLowerCase(), to = String(rc.to || "").toLowerCase();
  if (rc.status !== "0x1" || (from !== w && to !== w)) { await env.DB.prepare("INSERT OR IGNORE INTO events (sig, w, kind, usd, pts, ts) VALUES (?1, ?2, 'x', 0, 0, ?3)").bind(k, w, now()).run(); return { ok: false }; }
  const pad = "0x" + EV_RCV.slice(2).padStart(64, "0"), fees = {};
  (rc.logs || []).forEach((l) => { if (l.topics && l.topics[0] === EV_TR && String(l.topics[2] || "").toLowerCase() === pad && l.data && l.data !== "0x") { const a = String(l.address).toLowerCase(); fees[a] = (fees[a] || 0n) + BigInt(l.data.slice(0, 66)); } });
  const np = await evPosFromReceipt(env, w, chain, rc);
  const toks = Object.keys(fees); let feeUsd = 0;
  if (toks.length && EV_LLAMA[chain]) { const C = (await (await fetch("https://coins.llama.fi/prices/current/" + toks.map((a) => EV_LLAMA[chain] + ":" + a).join(","))).json()).coins || {};
    toks.forEach((a) => { const c = C[EV_LLAMA[chain] + ":" + a]; if (c && c.price && c.decimals != null) feeUsd += Number(fees[a]) / Math.pow(10, c.decimals) * c.price; }); }
  const tops = new Set((rc.logs || []).map((l) => (l.topics || [])[0]));
  let kind = "tx", usd = 0, pts = 0;
  if (feeUsd > 0) {
    if (EV_BORROW.some((x) => tops.has(x))) { kind = "borrow"; usd = feeUsd / 0.001; await holdAdd(env, w, "evb", usd, now()); }
    else if (EV_VAULT.some((x) => tops.has(x))) { kind = "vault"; usd = feeUsd / 0.001; await holdAdd(env, w, "evv", usd, now()); }
    else { kind = "swap"; usd = feeUsd / FEE_RATE; pts = await swapAdd(env, w, usd); }
  }
  await env.DB.prepare("INSERT OR IGNORE INTO events (sig, w, kind, usd, pts, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(k, w, kind, usd, pts, now()).run();
  if (feeUsd > 0) await feeAdd(env, k, w, kind, usd, feeUsd, now());
  return { ok: true, kind, usd: Math.round(usd * 100) / 100, pts, positions: np };
}
/* ---------- Operaciones por Relay (pagar con cualquier token y red) ----------
 * La web avisa con el número de operación de Relay; el contador la consulta en Relay (con la clave de Kosmara) y solo cuenta si terminó
 * y lleva la comisión de Kosmara. Volumen = comisión de Kosmara / 0,2 %. Bóveda o préstamo: se apunta a la wallet que lo recibe. */
async function rlCheck(env, id, kind) {
  const k = "rl:" + id.toLowerCase();
  if (await env.DB.prepare("SELECT 1 FROM events WHERE sig=?1").bind(k).first()) return { ok: true, seen: true };
  if (!env.RELAY_API_KEY) return { ok: false };
  const r = await fetch("https://api.relay.link/requests/v3?id=" + encodeURIComponent(id), { headers: { "x-api-key": String(env.RELAY_API_KEY).trim() } }), j = await r.json().catch(() => ({}));
  const q = (j.requests || [])[0];
  if (!q) return { ok: false, pending: true };
  if (q.status !== "success") return { ok: false, pending: /pending|waiting|delayed|submitted/.test(String(q.status)) };
  const d = q.data || {}, af = d.appFees || {}, L = [].concat(Array.isArray(af) ? af : af.actual || af.quoted || []);
  let feeUsd = 0; L.forEach((f) => { if (String(f.recipient || "").toLowerCase() === RELAY_FEE_TO.toLowerCase()) feeUsd += +f.amountUsd || +f.amountUsdCurrent || 0; });
  const user = normW(String(q.user || "")), rcpt = normW(String(q.recipient || ""));
  let out = { kind: "tx", usd: 0, pts: 0 };
  if (feeUsd > 0) {
    const usd = feeUsd / (RELAY_FEE_BPS / 10000), t = now();
    if ((kind === "vault" || kind === "borrow") && isEvm(rcpt)) {
      await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, created) VALUES (?1, ?2)").bind(rcpt, t).run();
      await holdAdd(env, rcpt, kind === "borrow" ? "evb" : "evv", usd, t); out = { kind, usd, pts: 0, w: rcpt };
    } else {
      const w = (await env.DB.prepare("SELECT w FROM wallets WHERE w=?1 AND flagged=0").bind(user).first()) ? user : isAddr(rcpt) ? rcpt : user;
      if (isAddr(w)) { await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, created) VALUES (?1, ?2)").bind(w, t).run(); out = { kind: "swap", usd, pts: await swapAdd(env, w, usd), w }; }
    }
  }
  await env.DB.prepare("INSERT OR IGNORE INTO events (sig, w, kind, usd, pts, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(k, out.w || user || "", out.kind, out.usd, out.pts, now()).run();
  if (feeUsd > 0) await feeAdd(env, k, out.w || user || "", out.kind, out.usd, feeUsd, now());
  return Object.assign({ ok: true }, out);
}
/* ---------- Posiciones de liquidez en redes EVM (Uniswap v3, PancakeSwap v3, Sushi, Aerodrome, Velodrome y Aero) ----------
 * Se apuntan cuando la web avisa de la transacción que crea la posición (NFT nuevo a tu wallet en un gestor conocido) y suman
 * como las de Solana: 1 punto por cada 10 $ y día, ×2 en rango y ×1,5 a partir de 30 días. */
const EV_NPM = {
  1: { "0xc36442b4a4522e871399cd717abdd847ab11fe88": 0, "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364": 0, "0x2214a42d8e2a1d20635c2cb0664422c528b6a432": 0, "0x4857db576ee0e45f10525ec59527bfd10beec60b": 1 },
  56: { "0x7b8a01b39d58278b5de7e48c8449c9f4f5170613": 0, "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364": 0, "0xf70c086618dcf2b1a461311275e00d6b722ef914": 0 },
  8453: { "0x03a520b32c04bf3beef7beb72e919cf822ed34f1": 0, "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364": 0, "0x80c7dd17b01855a6d2347444a0fcc36136a314de": 0, "0x827922686190790b37229fd06084350e74485b72": 1, "0xa990c6a764b73bf43cee5bb40339c3322fb9d55f": 1, "0x4857db576ee0e45f10525ec59527bfd10beec60b": 1 },
  42161: { "0xc36442b4a4522e871399cd717abdd847ab11fe88": 0, "0x46a15b0b27311cedf172ab29e4f4766fbe7f4364": 0, "0xf0cbce1942a68beb3d1b73f0dd86c8dcc363ef49": 0, "0x4857db576ee0e45f10525ec59527bfd10beec60b": 1 },
  10: { "0xc36442b4a4522e871399cd717abdd847ab11fe88": 0, "0x1af415a1eba07a4986a52b6f2e7de7003d82231e": 0, "0x416b433906b1b72fa758e166e239c43d68dc6f29": 1, "0x4857db576ee0e45f10525ec59527bfd10beec60b": 1 },
};
const ZERO32 = "0x" + "0".repeat(64);
async function evPosFromReceipt(env, w, chain, rc) {
  const N = EV_NPM[chain] || {}, pad = "0x" + w.slice(2).padStart(64, "0"); let n = 0;
  for (const l of rc.logs || []) {
    const a = String(l.address || "").toLowerCase(), tp = l.topics || [];
    if (N[a] === undefined || tp[0] !== EV_TR || tp.length < 4 || tp[1] !== ZERO32 || String(tp[2]).toLowerCase() !== pad) continue;
    const id = BigInt(tp[3]).toString();
    await posCols(env);
    await env.DB.prepare("INSERT OR IGNORE INTO positions (pos, w, opened, last_acc, dex) VALUES (?1, ?2, ?3, ?3, 'evm')").bind(chain + ":" + a + ":" + id, w, now()).run();
    n++;
  }
  return n;
}
const pad64 = (x) => (typeof x === "bigint" ? x.toString(16) : String(x).replace(/^0x/, "").toLowerCase()).padStart(64, "0");
const sI = (h, bits) => { let v = BigInt("0x" + (h || "0")); const m = 1n << BigInt(bits); v &= m - 1n; return v >= m >> 1n ? v - m : v; };
async function accrueEvmPos(env, budget) {
  await posCols(env);
  const t = now();
  const { results } = await env.DB.prepare("SELECT p.pos, p.w, p.opened, p.last_acc FROM positions p JOIN wallets w ON w.w=p.w WHERE p.closed=0 AND p.dex='evm' AND w.flagged=0 AND p.last_acc<=?1 ORDER BY p.last_acc LIMIT 40").bind(t - DAY).all();
  if (!results.length) return { evpos: 0 };
  let left = budget || 8; const use = () => { if (left <= 0) throw new Error("budget"); left--; };
  const BYC = {}; results.forEach((r) => { const [c, npm, id] = r.pos.split(":"); (BYC[c] = BYC[c] || []).push({ r, c: +c, npm, id: BigInt(id), slip: (EV_NPM[c] || {})[npm] === 1 }); });
  let done = 0;
  for (const c of Object.keys(BYC)) {
    if (left < 4 || !AL_RPC[c]) break;
    const L = BYC[c];
    try {
      use(); const npms = [...new Set(L.map((x) => x.npm))];
      const r1 = await evmRaw(AL_RPC[c], L.map((x) => ({ to: x.npm, data: "0x99fbab88" + pad64(x.id) })).concat(npms.map((m) => ({ to: m, data: "0xc45a0155" }))));
      const FAC = {}; npms.forEach((m, i) => { FAC[m] = "0x" + (wordsOf(r1[L.length + i])[0] || "").slice(24); });
      const live = [];
      for (let i = 0; i < L.length; i++) { const Wd = wordsOf(r1[i]), x = L[i];
        if (Wd.length < 12) { await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(x.r.pos).run(); continue; }
        x.t0 = "0x" + Wd[2].slice(24); x.t1 = "0x" + Wd[3].slice(24); x.fs = sI(Wd[4], 24); x.lo = Number(sI(Wd[5], 24)); x.hi = Number(sI(Wd[6], 24)); x.liq = BigInt("0x" + Wd[7]);
        if (x.liq === 0n) { await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(x.r.pos).run(); continue; } live.push(x); }
      if (!live.length) continue;
      use(); const r2 = await evmRaw(AL_RPC[c], live.map((x) => ({ to: FAC[x.npm], data: (x.slip ? "0x28af8d0b" : "0x1698ee82") + pad64(x.t0) + pad64(x.t1) + pad64(BigInt.asUintN(256, x.fs)) })));
      live.forEach((x, i) => { x.pool = "0x" + (wordsOf(r2[i])[0] || "").slice(24); });
      const pools = [...new Set(live.map((x) => x.pool))], toks = [...new Set(live.flatMap((x) => [x.t0, x.t1]))];
      use(); const r3 = await evmRaw(AL_RPC[c], pools.map((p) => ({ to: p, data: "0x3850c7bd" })).concat(toks.map((tk) => ({ to: tk, data: "0x313ce567" }))));
      const SP = {}, DC = {}; pools.forEach((p, i) => { const Wd = wordsOf(r3[i]); if (Wd.length >= 2) SP[p] = { sp: Number(BigInt("0x" + Wd[0])) / 2 ** 96, tick: Number(sI(Wd[1], 24)) }; });
      toks.forEach((tk, i) => { DC[tk] = Number(BigInt(r3[pools.length + i] || "0x12")); });
      let PX = {}; if (EV_LLAMA[c]) { use(); PX = (await (await fetch("https://coins.llama.fi/prices/current/" + toks.map((a) => EV_LLAMA[c] + ":" + a).join(","))).json()).coins || {}; }
      for (const x of live) {
        const s = SP[x.pool], days = Math.floor((t - x.r.last_acc) / DAY); if (!s || days < 1) continue;
        const [a, b] = clAmounts(Number(x.liq), s.sp, x.lo, x.hi), p0 = (PX[EV_LLAMA[c] + ":" + x.t0] || {}).price || 0, p1 = (PX[EV_LLAMA[c] + ":" + x.t1] || {}).price || 0;
        const usd = a / 10 ** DC[x.t0] * p0 + b / 10 ** DC[x.t1] * p1, inRange = s.tick >= x.lo && s.tick < x.hi, long = t - x.r.opened >= RULES.lpLongDays * DAY;
        const pts = usd >= RULES.lpMinUsd ? (usd / RULES.lpUsdPerPoint) * days * (inRange ? RULES.lpInRange : 1) * (long ? RULES.lpLongMult : 1) : 0;
        await env.DB.prepare("UPDATE positions SET last_acc=last_acc+?1, usd=?2, in_range=?3, pts=pts+?4 WHERE pos=?5").bind(days * DAY, usd, inRange ? 1 : 0, pts, x.r.pos).run();
        if (pts > 0) await addPoints(env, x.r.w, "lp", pts); done++;
      }
    } catch (e) { if (String(e && e.message) === "budget") break; }
  }
  return { evpos: done, left };
}
/* Mensaje firmado para vincular wallets: "Kosmara · puntos\nWallet: X\nVincular: Y\nFecha: t" (válido 10 min) */
async function linkSigned(w, msg, sig, other) {
  msg = String(msg || ""); sig = String(sig || "");
  const m = /^Kosmara · puntos\nWallet: (\S+)\nVincular: (\S+)\nFecha: (\d+)$/.exec(msg);
  if (!m || m[1].toLowerCase() !== w.toLowerCase() || m[2].toLowerCase() !== String(other).toLowerCase() || Math.abs(Date.now() - Number(m[3])) > 600000) return false;
  const bytes = new TextEncoder().encode(msg);
  if (isEvm(w)) { const pre = new TextEncoder().encode("\x19Ethereum Signed Message:\n" + bytes.length), all = new Uint8Array(pre.length + bytes.length); all.set(pre); all.set(bytes, pre.length); return ecrecover(keccak(all), sig) === w.toLowerCase(); }
  try { const key = await crypto.subtle.importKey("raw", b58dec(w), { name: "Ed25519" }, false, ["verify"]); return await crypto.subtle.verify({ name: "Ed25519" }, key, Uint8Array.from(atob(sig), (c) => c.charCodeAt(0)), bytes); } catch (e) { return false; }
}
/* Bóvedas Kosmara: una vez al día lee el saldo de cada wallet EVM inscrita en todas las bóvedas y suma 1 punto por cada 10 $ y día, ×2 */
async function evmBatch(rpcUrl, calls) {
  const r = await fetch(rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: "eth_call", params: [c, "latest"] }))) });
  const j = await r.json();
  const out = [];
  (Array.isArray(j) ? j : []).forEach((x) => (out[x.id] = x.result && x.result !== "0x" ? BigInt(x.result) : 0n));
  return out;
}
/* Lista de Bóvedas Kosmara (una por red). Se lee de la web, así que para añadir una bóveda nueva
 * basta con añadirla a kz-vaults.json en GitHub: no hace falta tocar este Worker. */
const KZ_LIST = "https://kosmarafi.github.io/kz-vaults.json";
const KZ_DEFAULT = [{ chain: 8453, rpc: "https://mainnet.base.org", vault: KZ_VAULT, asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", dec: 6, llama: "base", stable: true }];
async function kzVaults(env) {
  try {
    const r = await fetch(KZ_LIST + "?t=" + Math.floor(Date.now() / 3600000), { cf: { cacheTtl: 600 } });
    const j = await r.json();
    if (Array.isArray(j) && j.length) return j.filter((v) => v && isEvm(v.vault) && v.rpc);
  } catch (e) {}
  return KZ_DEFAULT;
}
async function accrueVault(env) {
  const t = now();
  const { results } = await env.DB.prepare("SELECT v.w, v.last_acc FROM vault v JOIN wallets w ON w.w=v.w WHERE w.flagged=0 AND v.last_acc<=?1 LIMIT ?2").bind(t - DAY, VAULTS_PER_RUN).all();
  if (!results.length) return;
  const V = await kzVaults(env);
  const pad = (a) => a.slice(2).toLowerCase().padStart(64, "0");
  const ids = V.filter((v) => !v.stable && v.llama && isEvm(v.asset)).map((v) => v.llama + ":" + v.asset);
  let PX = {};
  if (ids.length) {
    try {
      PX = (await (await fetch("https://coins.llama.fi/prices/current/" + ids.join(","))).json()).coins || {};
    } catch (e) {}
  }
  const usd = results.map(() => 0), ok = results.map(() => true);
  for (const v of V) {
    try {
      const sh = await evmBatch(v.rpc, results.map((r) => ({ to: v.vault, data: "0x70a08231" + pad(r.w) })));
      const has = results.map((r, i) => (sh[i] || 0n) > 0n);
      if (!has.some(Boolean)) {
        results.forEach((r, i) => { if (sh[i] === undefined) ok[i] = false; });
        continue;
      }
      const as = await evmBatch(v.rpc, results.map((r, i) => ({ to: v.vault, data: "0x07a2d13a" + (sh[i] || 0n).toString(16).padStart(64, "0") })));
      const px = v.stable ? 1 : (PX[v.llama + ":" + v.asset] || {}).price || 0;
      results.forEach((r, i) => {
        if (sh[i] === undefined || as[i] === undefined) ok[i] = false;
        else if (has[i]) usd[i] += (Number(as[i]) / 10 ** (v.dec || 18)) * px;
      });
    } catch (e) {
      results.forEach((r, i) => (ok[i] = false));
    }
  }
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const days = Math.floor((t - r.last_acc) / DAY);
    if (days < 1 || !ok[i]) continue;
    const pts = usd[i] >= RULES.vaultMinUsd ? (usd[i] / RULES.vaultUsdPerPoint) * days * RULES.vaultMult : 0;
    await env.DB.prepare("UPDATE vault SET last_acc=last_acc+?1, usd=?2, pts=pts+?3 WHERE w=?4").bind(days * DAY, usd[i], pts, r.w).run();
    if (pts > 0) await addPoints(env, r.w, "lp", pts);
  }
}

async function cron(env) {
  const P = await prices([SOL_MINT]);
  const solUsd = P[SOL_MINT] || 0;
  const since = Math.floor(Date.parse(env.SEASON_START || "2026-12-09") / 1000);
  const { results } = await env.DB.prepare("SELECT w, last_sig FROM wallets WHERE flagged=0 AND w NOT LIKE '0x%' ORDER BY scanned ASC LIMIT ?1").bind(WALLETS_PER_RUN).all();
  for (const wr of results) {
    try {
      await scanWallet(env, Object.assign({ since }, wr), solUsd);
    } catch (e) {}
    await env.DB.prepare("UPDATE wallets SET scanned=?1 WHERE w=?2").bind(now(), wr.w).run();
  }
  try {
    await accruePositions(env);
  } catch (e) {}
  try {
    await accrueVault(env);
  } catch (e) {}
  try {
    await alertsCron(env);
  } catch (e) {}
}


/* ---------- Alertas por Telegram (y correo más adelante) ----------
 * Variables nuevas: TG_BOT_TOKEN (secreto, de @BotFather), TG_BOT_NAME (nombre del bot sin @), TG_SECRET (texto largo inventado).
 * Activar el webhook una vez: abre https://TU-WORKER/admin/tgsetup?key=TU_ADMIN_KEY
 * Flujo: la web pide un código (POST /alerts/start), abre t.me/<bot>?start=<código>, el usuario pulsa Iniciar
 * y el bot guarda su chat. Las preferencias (qué avisos quiere) llegan con POST /alerts/prefs. */
const AL_KEYS = ["apy", "better", "liq", "depeg", "hf", "range", "near", "rate", "back"];
function code6() { const a = new Uint8Array(9); crypto.getRandomValues(a); return Array.from(a, (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join(""); }
async function tg(env, method, body) {
  if (!env.TG_BOT_TOKEN) throw new Error("Falta TG_BOT_TOKEN");
  const r = await fetch("https://api.telegram.org/bot" + env.TG_BOT_TOKEN + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}
/* ---------- Firma de la wallet: demuestra que quien pide el cambio es el dueño de la dirección ---------- */
function b58dec(s) { let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error("b58"); n = n * 58n + BigInt(i); } const out = []; while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; } for (const c of s) { if (c === "1") out.unshift(0); else break; } return new Uint8Array(out); }
const KM = (1n << 64n) - 1n, KRC = [0x1n, 0x8082n, 0x800000000000808an, 0x8000000080008000n, 0x808bn, 0x80000001n, 0x8000000080008081n, 0x8000000000008009n, 0x8an, 0x88n, 0x80008009n, 0x8000000an, 0x8000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x80000001n, 0x8000000080008008n];
const KROT = [[0, 36, 3, 41, 18], [1, 44, 10, 45, 2], [62, 6, 43, 15, 61], [28, 55, 25, 21, 56], [27, 20, 39, 8, 14]];
const krol = (v, n) => (n ? ((v << BigInt(n)) | (v >> BigInt(64 - n))) & KM : v);
function keccak(bytes) {
  const b = Array.from(bytes); b.push(1); while (b.length % 136) b.push(0); b[b.length - 1] |= 0x80;
  const s = new Array(25).fill(0n), C = [], D = [], B = new Array(25);
  for (let o = 0; o < b.length; o += 136) {
    for (let i = 0; i < 17; i++) { let v = 0n; for (let k = 7; k >= 0; k--) v = (v << 8n) | BigInt(b[o + i * 8 + k]); s[i] ^= v; }
    for (let r = 0; r < 24; r++) {
      for (let x = 0; x < 5; x++) C[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
      for (let x = 0; x < 5; x++) D[x] = C[(x + 4) % 5] ^ krol(C[(x + 1) % 5], 1);
      for (let x = 0; x < 25; x++) s[x] ^= D[x % 5];
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = krol(s[x + 5 * y], KROT[x][y]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) s[x + 5 * y] = B[x + 5 * y] ^ ((~B[(x + 1) % 5 + 5 * y] & KM) & B[(x + 2) % 5 + 5 * y]);
      s[0] ^= KRC[r];
    }
  }
  const out = new Uint8Array(32); for (let i = 0; i < 4; i++) { let l = s[i]; for (let k = 0; k < 8; k++) { out[i * 8 + k] = Number(l & 255n); l >>= 8n; } } return out;
}
/* secp256k1 (coordenadas jacobianas) para recuperar la dirección de una firma personal_sign */
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const GX = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, GY = 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n;
const md = (a, m = P) => ((a % m) + m) % m;
function mpow(b, e, m) { let r = 1n; b = md(b, m); while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
const inv = (a, m = P) => mpow(a, m - 2n, m);
function jdbl([X, Y, Z]) { if (Y === 0n) return [0n, 1n, 0n]; const S = md(4n * X * Y * Y), M = md(3n * X * X), X3 = md(M * M - 2n * S), Y3 = md(M * (S - X3) - 8n * Y ** 4n), Z3 = md(2n * Y * Z); return [X3, Y3, Z3]; }
function jadd(A, B) {
  if (A[2] === 0n) return B; if (B[2] === 0n) return A;
  const [X1, Y1, Z1] = A, [X2, Y2, Z2] = B, Z1s = md(Z1 * Z1), Z2s = md(Z2 * Z2), U1 = md(X1 * Z2s), U2 = md(X2 * Z1s), S1 = md(Y1 * Z2s * Z2), S2 = md(Y2 * Z1s * Z1);
  if (U1 === U2) return S1 === S2 ? jdbl(A) : [0n, 1n, 0n];
  const H = md(U2 - U1), R = md(S2 - S1), H2 = md(H * H), H3 = md(H * H2), X3 = md(R * R - H3 - 2n * U1 * H2), Y3 = md(R * (U1 * H2 - X3) - S1 * H3), Z3 = md(H * Z1 * Z2);
  return [X3, Y3, Z3];
}
function jmul(Pt, k) { let R = [0n, 1n, 0n], Q = Pt; while (k > 0n) { if (k & 1n) R = jadd(R, Q); Q = jdbl(Q); k >>= 1n; } return R; }
function aff([X, Y, Z]) { const zi = inv(Z), z2 = md(zi * zi); return [md(X * z2), md(Y * z2 * zi)]; }
const hex = (u8) => Array.from(u8, (x) => x.toString(16).padStart(2, "0")).join("");
function ecrecover(hash, sigHex) {
  const s = sigHex.replace(/^0x/, ""); if (s.length !== 130) return null;
  const r = BigInt("0x" + s.slice(0, 64)), sv = BigInt("0x" + s.slice(64, 128)); let v = parseInt(s.slice(128, 130), 16); if (v >= 27) v -= 27; if (v > 1 || r <= 0n || r >= N || sv <= 0n || sv >= N) return null;
  const x = r, ysq = md(x ** 3n + 7n); let y = mpow(ysq, (P + 1n) / 4n, P); if (md(y * y) !== ysq) return null; if ((y & 1n) !== BigInt(v)) y = P - y;
  const e = BigInt("0x" + hex(hash)) % N, ri = inv(r, N), u1 = md(-e * ri, N), u2 = md(sv * ri, N);
  const Q = aff(jadd(jmul([GX, GY, 1n], u1), jmul([x, y, 1n], u2)));
  const pub = new Uint8Array(64); const qx = Q[0].toString(16).padStart(64, "0"), qy = Q[1].toString(16).padStart(64, "0");
  for (let i = 0; i < 32; i++) { pub[i] = parseInt(qx.substr(i * 2, 2), 16); pub[32 + i] = parseInt(qy.substr(i * 2, 2), 16); }
  return "0x" + hex(keccak(pub)).slice(24);
}
/* Mensaje firmado: "Kosmara · avisos\nWallet: <w>\nAcción: alertas\nFecha: <ms>" con menos de 10 min de antigüedad (la web lo reutiliza esos minutos para no pedir otra firma) */
async function walletSigned(b, path) {
  const w = String(b.w || ""), msg = String(b.msg || ""), sig = String(b.sig || "");
  const m = /^Kosmara · avisos\nWallet: (\S+)\nAcción: (\S+)\nFecha: (\d+)$/.exec(msg);
  if (!m || m[1] !== w || m[2] !== "alertas" || Math.abs(Date.now() - Number(m[3])) > 600000) return false;
  const bytes = new TextEncoder().encode(msg);
  if (/^0x[0-9a-fA-F]{40}$/.test(w)) {
    const pre = new TextEncoder().encode("\x19Ethereum Signed Message:\n" + bytes.length), all = new Uint8Array(pre.length + bytes.length); all.set(pre); all.set(bytes, pre.length);
    return ecrecover(keccak(all), sig) === w.toLowerCase();
  }
  try {
    const key = await crypto.subtle.importKey("raw", b58dec(w), { name: "Ed25519" }, false, ["verify"]);
    const sb = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
    return await crypto.subtle.verify({ name: "Ed25519" }, key, sb, bytes);
  } catch (e) { return false; }
}

function shortW(w) { return w.slice(0, 4) + "…" + w.slice(-4); }
function maskMail(e) { if (!e) return null; const [a, d] = String(e).split("@"); return (a || "").slice(0, 2) + "***@" + (d || ""); }
async function alertsApi(req, env, u) {
  const isW = (w) => isAddr(w) || /^0x[0-9a-fA-F]{40}$/.test(w || "");
  if (u.pathname === "/alerts/me") {
    const w = u.searchParams.get("w");
    if (!isW(w)) return json({ error: "Dirección no válida" }, 400);
    const r = await env.DB.prepare("SELECT tg_chat, email, prefs FROM alerts WHERE w=?1").bind(w).first();
    let watch = [];
    if (r && r.tg_chat) try { watch = ((await env.DB.prepare("SELECT w FROM alwatch WHERE chat=?1").bind(String(r.tg_chat)).all()).results || []).map((x) => x.w); } catch (e) {}
    return json({ watch, ready: !!(env.TG_BOT_TOKEN && env.TG_BOT_NAME), bot: env.TG_BOT_NAME || null, tg: !!(r && r.tg_chat), email: maskMail(r && r.email), prefs: r && r.prefs ? JSON.parse(r.prefs) : null });
  }
  if (u.pathname === "/alerts/emailok") {
    const w = u.searchParams.get("w") || "", e = String(u.searchParams.get("e") || "").toLowerCase(), t = u.searchParams.get("t") || "";
    const ok = isW(w) && e && t === (await alMailTok(env, w, e));
    if (ok) { await alMailCols(env); await env.DB.prepare("UPDATE alerts SET email_ok=1 WHERE w=?1 AND email=?2").bind(w, e).run(); }
    return new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:system-ui;padding:24px'>" + (ok ? "<h2>✅ Correo confirmado</h2><p>Recibirás aquí los avisos de Kosmara.</p>" : "<h2>Enlace no válido</h2><p>Vuelve a guardar tu correo en Kosmara → Alertas.</p>") + "</body>", { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  if (req.method !== "POST") return null;
  let b = {};
  try { b = await req.json(); } catch (e) {}
  /* Pools EVM: la web apunta aquí tus posiciones (red, NFT, pool y rango) para poder avisar si salen de rango.
     No hace falta firma: el worker comprueba en la red que el NFT es de esa wallet antes de avisar. */
  if (u.pathname === "/tg/pos") {
    const w = String(b.w || "");
    if (!isEvm(w) || !Array.isArray(b.L)) return json({ error: "Petición no válida" }, 400);
    let row = await env.DB.prepare("SELECT w FROM alerts WHERE lower(w)=lower(?1) AND tg_chat IS NOT NULL").bind(w).first();
    if (!row) try { row = await env.DB.prepare("SELECT w FROM alwatch WHERE lower(w)=lower(?1) LIMIT 1").bind(w).first(); } catch (e) {}
    if (!row) return json({ ok: true, skip: true });
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS alpos (w TEXT, id TEXT, v TEXT, t INTEGER, PRIMARY KEY (w, id))").run();
    const hx = (x, n) => typeof x === "string" && new RegExp("^0x[0-9a-fA-F]{" + n + "}$").test(x);
    const L = b.L.slice(0, 40).filter((x) => x && AL_CID[x.c] && (x.k === "v3" || x.k === "v4") && hx(x.npm, 40) && /^\d{1,30}$/.test(String(x.id)) && (x.k === "v3" ? hx(x.pool, 40) : hx(x.pool, 64)) && Number.isInteger(x.tl) && Number.isInteger(x.tu) && x.tl < x.tu && (!x.g || hx(x.g, 40)))
      .map((x) => ({ c: x.c, k: x.k, npm: x.npm.toLowerCase(), id: String(x.id), pool: x.pool.toLowerCase(), tl: x.tl, tu: x.tu, inv: !!x.inv, g: x.g ? x.g.toLowerCase() : "", n: String(x.n || "").replace(/[^\w\/\.\- ]/g, "").slice(0, 24), dex: String(x.dex || "").replace(/[^\w\. ]/g, "").slice(0, 20) }));
    await env.DB.prepare("DELETE FROM alpos WHERE w=?1").bind(row.w).run();
    for (const x of L) await env.DB.prepare("INSERT OR REPLACE INTO alpos (w, id, v, t) VALUES (?1, ?2, ?3, ?4)").bind(row.w, x.c + ":" + x.npm + ":" + x.id, JSON.stringify(x), now()).run();
    return json({ ok: true, n: L.length });
  }
  if (u.pathname.startsWith("/alerts/") && !isW(b.w)) return json({ error: "Dirección no válida" }, 400);
  /* Solo el dueño de la wallet puede cambiar sus avisos: la petición lleva un mensaje firmado por esa wallet */
  if (u.pathname.startsWith("/alerts/") && !(await walletSigned(b, u.pathname))) return json({ error: "Firma de la wallet no válida o caducada. Vuelve a intentarlo." }, 401);
  if (u.pathname === "/alerts/start") {
    if (!env.TG_BOT_TOKEN || !env.TG_BOT_NAME) return json({ error: "Las alertas por Telegram aún no están activas." }, 503);
    const c = code6();
    await env.DB.prepare("INSERT INTO alerts (w, code, created) VALUES (?1, ?2, ?3) ON CONFLICT(w) DO UPDATE SET code=?2").bind(b.w, c, now()).run();
    return json({ url: "https://t.me/" + env.TG_BOT_NAME + "?start=" + c });
  }
  /* Enviar un archivo (PDF/Excel/CSV de Movimientos) al chat de Telegram vinculado a la wallet: para la app de la wallet, que no deja descargar.
     Límite: 8 MB y 20 envíos por hora por wallet. */
  if (u.pathname === "/alerts/doc") {
    if (!env.TG_BOT_TOKEN) return json({ error: "El bot de Telegram aún no está activo." }, 503);
    const r = await env.DB.prepare("SELECT tg_chat FROM alerts WHERE w=?1").bind(b.w).first();
    if (!r || !r.tg_chat) return json({ error: "Vincula Telegram en Alertas para recibir archivos.", code: "nolink" }, 409);
    const name = String(b.name || "kosmara").replace(/[^\w.\-]/g, "_").slice(0, 80), type = /^(application\/pdf|text\/csv|image\/png|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)/.test(String(b.type || "")) ? String(b.type).split(";")[0] : "application/octet-stream";
    let bytes;
    try { bytes = Uint8Array.from(atob(String(b.data || "")), (c) => c.charCodeAt(0)); } catch (e) { return json({ error: "Archivo no válido" }, 400); }
    if (!bytes.length || bytes.length > 8 * 1024 * 1024) return json({ error: "El archivo es demasiado grande para enviarlo." }, 413);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS tgdoc (w TEXT, t INTEGER)").run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM tgdoc WHERE w=?1 AND t>?2").bind(b.w, now() - 3600).first();
    if (n && n.n >= 20) return json({ error: "Has enviado muchos archivos en la última hora. Espera un poco." }, 429);
    const fd = new FormData();
    fd.append("chat_id", String(r.tg_chat));
    fd.append("caption", "Kosmara · " + name);
    /* las imágenes (p. ej. la tarjeta del PNL) llegan como foto, el resto como archivo */
    const photo = type === "image/png" && bytes.length <= 5 * 1024 * 1024;
    fd.append(photo ? "photo" : "document", new Blob([bytes], { type }), name);
    const tr = await fetch("https://api.telegram.org/bot" + env.TG_BOT_TOKEN + (photo ? "/sendPhoto" : "/sendDocument"), { method: "POST", body: fd }), tj = await tr.json().catch(() => ({}));
    if (!tj.ok) return json({ error: "Telegram no aceptó el envío. ¿Has bloqueado el bot?" }, 502);
    await env.DB.prepare("INSERT INTO tgdoc (w, t) VALUES (?1, ?2)").bind(b.w, now()).run();
    return json({ ok: true });
  }
  /* Direcciones que solo miras (p. ej. tu Ledger sin conectar): sus avisos llegan a tu Telegram. Los datos de la red son públicos,
     así que basta con firmar con tu wallet principal (la que tiene el Telegram). Máximo 5. No toca los avisos del dueño de esa dirección. */
  if (u.pathname === "/alerts/watch") {
    const r = await env.DB.prepare("SELECT tg_chat FROM alerts WHERE w=?1").bind(b.w).first();
    if (!r || !r.tg_chat) return json({ error: "Conecta antes Telegram en Alertas." }, 409);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS alwatch (chat TEXT, w TEXT, last TEXT, PRIMARY KEY (chat, w))").run();
    const a = String(b.add || b.del || ""), chat = String(r.tg_chat);
    if (!isAddr(a) || a === b.w) return json({ error: "Dirección no válida" }, 400);
    if (b.del) { await env.DB.prepare("DELETE FROM alwatch WHERE chat=?1 AND w=?2").bind(chat, a).run(); return json({ ok: true }); }
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM alwatch WHERE chat=?1").bind(chat).first();
    if (n && n.n >= 5) return json({ error: "Como mucho 5 direcciones vigiladas." }, 429);
    await env.DB.prepare("INSERT OR IGNORE INTO alwatch (chat, w, last) VALUES (?1, ?2, '{}')").bind(chat, a).run();
    try { await tg(env, "sendMessage", { chat_id: chat, text: "👀 También recibirás aquí los avisos de " + shortW(a) + " (dirección que solo miras)." }); } catch (e) {}
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/prefs") {
    const P = {};
    AL_KEYS.forEach((k) => { P[k] = !!(b.prefs && b.prefs[k]); });
    /* ajustes con número: % del borde del rango, 3 niveles de distancia a la liquidación y tope de interés del préstamo */
    const n = (v, lo, hi, d) => { v = +v; return isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10) / 10 : d; };
    const pf = b.prefs || {};
    P.nearPct = n(pf.nearPct, 0.5, 30, 3); P.rateMax = n(pf.rateMax, 1, 200, 12);
    P.hfD = (Array.isArray(pf.hfD) ? pf.hfD : [30, 20, 10]).map((x) => n(x, 1, 90, 0)).filter((x) => x > 0).sort((a, c) => c - a).slice(0, 3);
    if (!P.hfD.length) P.hfD = [30, 20, 10];
    P.rep = /^[dwmy]$/.test(pf.rep) ? pf.rep : ""; P.repH = Math.round(n(pf.repH, 0, 23, 9));
    await env.DB.prepare("INSERT INTO alerts (w, prefs, created) VALUES (?1, ?2, ?3) ON CONFLICT(w) DO UPDATE SET prefs=?2").bind(b.w, JSON.stringify(P), now()).run();
    /* las demás wallets vinculadas al mismo chat usan las mismas preferencias */
    await env.DB.prepare("UPDATE alerts SET prefs=?1 WHERE tg_chat IS NOT NULL AND tg_chat=(SELECT tg_chat FROM alerts WHERE w=?2)").bind(JSON.stringify(P), b.w).run();
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/email") {
    const e = String(b.email || "").trim().toLowerCase();
    if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return json({ error: "Correo no válido" }, 400);
    await alMailCols(env);
    await env.DB.prepare("INSERT INTO alerts (w, email, email_ok, created) VALUES (?1, ?2, 0, ?3) ON CONFLICT(w) DO UPDATE SET email=?2, email_ok=0").bind(b.w, e || null, now()).run();
    /* El correo solo recibe avisos después de confirmarlo desde el enlace que se le envía (cuando el envío de correo esté activo) */
    let sent = false;
    if (e && env.RESEND_API_KEY && env.MAIL_FROM) { try { const t = await alMailTok(env, b.w, e); await alMail(env, e, "Confirma tu correo para los avisos de Kosmara", "Pulsa este enlace para recibir en este correo los avisos de tu wallet " + shortW(b.w) + ":\n\n" + u.origin + "/alerts/emailok?w=" + encodeURIComponent(b.w) + "&e=" + encodeURIComponent(e) + "&t=" + t + "\n\nSi no lo has pedido tú, ignora este mensaje."); sent = true; } catch (x) {} }
    return json({ ok: true, confirm: sent, mail: !!(env.RESEND_API_KEY && env.MAIL_FROM) });
  }
  /* Añadir otra wallet tuya (Solana o EVM) al mismo chat de Telegram: firman las dos */
  if (u.pathname === "/alerts/link2") {
    const w2 = String(b.w2 || "");
    if (!isW(w2) || w2 === b.w) return json({ error: "Dirección no válida" }, 400);
    if (!(await walletSigned({ w: w2, msg: b.msg2, sig: b.sig2 }, u.pathname))) return json({ error: "Firma de la segunda wallet no válida o caducada. Vuelve a intentarlo." }, 401);
    const r = await env.DB.prepare("SELECT tg_chat, prefs FROM alerts WHERE w=?1").bind(b.w).first();
    if (!r || !r.tg_chat) return json({ error: "Conecta antes Telegram con tu primera wallet." }, 409);
    await env.DB.prepare("INSERT INTO alerts (w, tg_chat, prefs, created) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(w) DO UPDATE SET tg_chat=?2, prefs=?3, code=NULL").bind(w2, r.tg_chat, r.prefs, now()).run();
    try { await tg(env, "sendMessage", { chat_id: r.tg_chat, text: "✅ También recibirás aquí los avisos de " + shortW(w2) + "." }); } catch (e) {}
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/off") {
    const r = await env.DB.prepare("SELECT tg_chat FROM alerts WHERE w=?1").bind(b.w).first();
    await env.DB.prepare("UPDATE alerts SET tg_chat=NULL, code=NULL WHERE w=?1 OR (tg_chat IS NOT NULL AND tg_chat=?2)").bind(b.w, r && r.tg_chat ? r.tg_chat : "-").run();
    if (r && r.tg_chat) try { await tg(env, "sendMessage", { chat_id: r.tg_chat, text: "Has desactivado los avisos de Kosmara para " + shortW(b.w) + "." }); } catch (e) {}
    return json({ ok: true });
  }
  /* Mensajes que recibe el bot de Telegram */
  if (env.TG_SECRET && u.pathname === "/tg/" + env.TG_SECRET) {
    const m = b.message || {}, t = String(m.text || ""), chat = m.chat && m.chat.id;
    const mm = /^\/start\s+([a-z0-9]{6,20})/.exec(t);
    if (chat && mm) {
      const r = await env.DB.prepare("SELECT w FROM alerts WHERE code=?1").bind(mm[1]).first();
      if (r) {
        await env.DB.prepare("UPDATE alerts SET tg_chat=?1, code=NULL WHERE w=?2").bind(String(chat), r.w).run();
        await tg(env, "sendMessage", { chat_id: chat, text: "✅ Avisos de Kosmara activados para " + shortW(r.w) + ".\nPuedes elegir qué avisos quieres en Kosmara → menú → Alertas." });
      } else await tg(env, "sendMessage", { chat_id: chat, text: "Este enlace ha caducado. Vuelve a pulsar «Conectar Telegram» en Kosmara." });
    } else if (chat && /^\/stop/.test(t)) {
      await env.DB.prepare("UPDATE alerts SET tg_chat=NULL WHERE tg_chat=?1").bind(String(chat)).run();
      await tg(env, "sendMessage", { chat_id: chat, text: "Avisos desactivados." });
    } else if (chat) await tg(env, "sendMessage", { chat_id: chat, text: "Soy el bot de avisos de Kosmara. Actívalo desde kosmarafi.github.io → menú → Alertas." });
    return json({ ok: true });
  }
  return null;
}
/* ---------- Avisos automáticos por Telegram (cada hora, dentro del cron) ----------
 * Para quien ha vinculado Telegram en Kosmara → menú → Alertas, según los avisos que tenga marcados:
 *  range: posición de rango que sale (y vuelve, con recordatorio diario hasta 3 veces): Orca, Raydium, Meteora y pools EVM de todas las redes
 *  near:  posición a menos del % elegido del borde de su rango
 *  rate:  el interés de un préstamo (Aave v3, Morpho) pasa del tope elegido
 *  hf:    salud de préstamo (Aave v3/V4, Spark, Compound, Morpho, Kamino, Jupiter Lend) en 3 niveles elegidos por el usuario
 *         («la garantía solo puede caer un X % más»); aviso de posible liquidación si el préstamo desaparece estando muy justo
 *  apy:   bajada fuerte del APY de tus depósitos (Aave y Bóvedas Kosmara)
 *  liq:   poca liquidez para retirar de una Bóveda Kosmara
 *  better: otra opción del mismo token y red paga bastante más (máx. 1 aviso por semana)
 *  depeg: una stablecoin se aleja de 1 $ (y cuando vuelve)
 * Plan gratuito de Cloudflare: 50 peticiones por ejecución. Los avisos usan como mucho AL_BUDGET y revisan primero
 * las wallets que hace más tiempo que no se miran (unas 4 por hora). Con el plan de 5 $/mes se puede subir AL_BUDGET. */
const ALERTS_CRON = "*/20 * * * *";
/* Revisión rápida cada 2 minutos (tercer activador en Settings → Triggers): solo rango de pools y salud de préstamos */
const FAST_CRON = "*/2 * * * *";
const AL_BUDGET = 15, AAVE3 = "https://api.v3.aave.com/graphql", AAVE4 = "https://api.v4.aave.com/graphql", AL_CHAINS = [1, 8453, 42161, 10, 137, 56, 43114, 9745];
const AL_CN = { 1: "Ethereum", 8453: "Base", 42161: "Arbitrum", 10: "Optimism", 137: "Polygon", 56: "BNB Chain", 43114: "Avalanche", 9745: "Plasma" };
const AL_STB = { "coingecko:usd-coin": "USDC", "coingecko:tether": "USDT", "coingecko:dai": "DAI", "coingecko:usds": "USDS", "coingecko:ethena-usde": "USDe", "coingecko:paypal-usd": "PYUSD", "coingecko:first-digital-usd": "FDUSD" };
const AL_SYM = { So11111111111111111111111111111111111111112: "SOL", EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC", Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT", JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: "JUP", mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: "mSOL", J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: "JitoSOL", "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs": "ETH", "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh": "WBTC", cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij: "cbBTC", DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: "BONK", "27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4": "JLP" };
const TOKEN_PROG = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PE9n8x43ns4kYTd";
const alPct = (x) => (x * 100).toFixed(2).replace(".", ",") + " %", alUsd = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " $";
/* Dirección de la posición de Orca a partir de su NFT (PDA ["position", mint]): sha256 y comprobación de que no está en la curva ed25519 */
const P25519 = (1n << 255n) - 19n;
const D25519 = ((P25519 - 121665n) * mpow(121666n, P25519 - 2n, P25519)) % P25519;
function onCurve(h) { let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? h[i] & 127 : h[i]); y %= P25519; const y2 = (y * y) % P25519, u = (y2 - 1n + P25519) % P25519, v = (D25519 * y2 + 1n) % P25519, uv = (u * v) % P25519; /* x² = u/v tiene raíz si u·v es residuo cuadrático (una sola potencia) */ return uv === 0n || mpow(uv, (P25519 - 1n) / 2n, P25519) === 1n; }
async function pda(seeds, prog) {
  const pb = b58dec(prog), tail = new TextEncoder().encode("ProgramDerivedAddress");
  for (let b = 255; b >= 0; b--) {
    const parts = seeds.concat([new Uint8Array([b]), pb, tail]), n = parts.reduce((s, x) => s + x.length, 0), buf = new Uint8Array(n);
    let o = 0; parts.forEach((x) => { buf.set(x, o); o += x.length; });
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
    if (!onCurve(h)) return b58(h);
  }
  return null;
}
/* Posiciones de liquidez de una wallet de Solana: Orca y Raydium CLMM (NFT de posición) y Meteora DLMM (cuentas de posición).
   Tres peticiones al RPC: saldos de NFT + posiciones de Meteora en lote, cuentas de posición, y pools. */
const RAYCL = "CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK", DLMM = "LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo";
let DLMM_DISC = null;
async function dlmmDisc() { if (!DLMM_DISC) DLMM_DISC = b58(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("account:PositionV2"))).slice(0, 8)); return DLMM_DISC; }
async function solPositions(env, w, use, st) {
  use();
  const R = await rpcBatch(env, [["getTokenAccountsByOwner", [w, { programId: TOKEN_PROG }, { encoding: "jsonParsed" }]], ["getTokenAccountsByOwner", [w, { programId: TOKEN22 }, { encoding: "jsonParsed" }]],
    ["getProgramAccounts", [DLMM, { encoding: "base64", filters: [{ memcmp: { offset: 0, bytes: await dlmmDisc() } }, { memcmp: { offset: 40, bytes: w } }] }]]]);
  const mints = [];
  [R[0], R[1]].forEach((r) => ((r && r.value) || []).forEach((a) => { const i = a.account.data.parsed.info; if (i.tokenAmount && i.tokenAmount.decimals === 0 && i.tokenAmount.amount === "1") mints.push(i.mint); }));
  const P = [];
  if (mints.length) {
    /* Las direcciones de posición se calculan una vez por NFT y se guardan (cuesta CPU) */
    const M = mints.slice(0, 45), keys = [], C = (st && (st.pd || (st.pd = {}))) || {}, K2 = {};
    for (const m of M) { if (!C[m]) C[m] = [await pda([new TextEncoder().encode("position"), b58dec(m)], WHIRLPOOL), await pda([new TextEncoder().encode("position"), b58dec(m)], RAYCL)]; K2[m] = C[m]; }
    if (st) st.pd = K2;
    M.forEach((m) => keys.push(K2[m][0])); M.forEach((m) => keys.push(K2[m][1]));
    use();
    const pa = (await rpc(env, "getMultipleAccounts", [keys, { encoding: "base64" }])).value || [];
    pa.forEach((a, i) => { if (!a) return; const d = b64(a.data[0]);
      if (a.owner === WHIRLPOOL && d.length >= 96) { if (u128(d, 72) === 0n) return; P.push({ dex: "Orca", pos: keys[i], pool: b58(d.slice(8, 40)), lo: i32(d, 88), hi: i32(d, 92) }); }
      else if (a.owner === RAYCL && d.length >= 97) { if (u128(d, 81) === 0n) return; P.push({ dex: "Raydium", pos: keys[i], pool: b58(d.slice(41, 73)), lo: i32(d, 73), hi: i32(d, 77) }); } });
  }
  (Array.isArray(R[2]) ? R[2] : []).slice(0, 40).forEach((a) => { const d = b64(a.account.data[0]); if (d.length < 7920) return; let has = false; for (let o = 72; o < 1192 && !has; o++) if (d[o]) has = true; if (!has) return;
    P.push({ dex: "Meteora", pos: a.pubkey, pool: b58(d.slice(8, 40)), lo: i32(d, 7912), hi: i32(d, 7916), dl: true }); });
  if (!P.length) return [];
  const pools = [...new Set(P.map((x) => x.pool))].slice(0, 100);
  use();
  const wa = (await rpc(env, "getMultipleAccounts", [pools, { encoding: "base64" }])).value || [];
  const W = {};
  pools.forEach((k, i) => { const a = wa[i]; if (!a) return; const d = b64(a.data[0]);
    if (a.owner === WHIRLPOOL) W[k] = { tick: i32(d, 81), a: b58(d.slice(101, 133)), b: b58(d.slice(181, 213)) };
    else if (a.owner === RAYCL) W[k] = { tick: i32(d, 269), a: b58(d.slice(73, 105)), b: b58(d.slice(105, 137)) };
    else if (a.owner === DLMM) W[k] = { tick: i32(d, 76), a: b58(d.slice(88, 120)), b: b58(d.slice(120, 152)), bs: d[80] | (d[81] << 8) }; });
  return P.filter((x) => W[x.pool]).map((x) => { const p = W[x.pool], inr = x.dl ? p.tick >= x.lo && p.tick <= x.hi : p.tick >= x.lo && p.tick < x.hi;
    return Object.assign(x, { tick: p.tick, base: x.dl && p.bs ? 1 + p.bs / 10000 : 1.0001, name: (AL_SYM[p.a] || p.a.slice(0, 4) + "…") + "/" + (AL_SYM[p.b] || p.b.slice(0, 4) + "…"), inr, side: p.tick < x.lo ? "por debajo" : "por encima" }); });
}
/* Salud de un préstamo con los niveles que elige el usuario: «avisar cuando la garantía solo pueda caer un X % más»
   (por defecto 30, 20 y 10 %). Salud = 1 / (1 − X). Avisa al bajar de cada nivel, repite el último cada 6 h,
   avisa cuando se recupera y, si el préstamo desaparece estando muy justo, avisa de una posible liquidación. */
let ALQ = { hfD: [30, 20, 10], nearPct: 3, rateMax: 12 };
const hfLv = () => (ALQ.hfD && ALQ.hfD.length ? ALQ.hfD : [30, 20, 10]).map((d) => 1 / (1 - d / 100));
const fx2 = (x) => x.toFixed(2).replace(".", ","), fx1 = (x) => x.toFixed(1).replace(".", ",");
function alHf(st, M, k, hf, label, t) {
  const H = st.hf || (st.hf = {}), T = hfLv(), n = T.length;
  let lvl = 0; T.forEach((x) => { if (hf < x) lvl++; });
  const prev = H[k] || { l: 0, t: 0 }, drop = Math.max(0, (1 - 1 / hf) * 100), v = fx2(hf);
  if (lvl > prev.l || (lvl === n && lvl > 0 && t - prev.t > 6 * 3600)) {
    const last = lvl === n;
    M.push((last ? "🚨" : lvl === n - 1 && n > 1 ? "🟠" : "⚠️") + " Préstamo en " + label + ": salud " + v + ". Tu garantía solo puede bajar un " + fx1(drop) + " % más antes de la liquidación" + (last ? ". Añade garantía o devuelve parte de la deuda ya en Kosmara → Préstamos." : ". Vigílalo en Kosmara → Préstamos."));
    H[k] = { l: lvl, t: t, h: hf, n: label };
  } else if (lvl === 0 && prev.l > 0 && hf >= T[0] * 1.04) { M.push("🟢 La salud de tu préstamo en " + label + " ha vuelto a " + v + " (margen del " + fx1(drop) + " %)."); delete H[k]; }
  else { H[k] = { l: lvl < prev.l ? lvl : prev.l, t: prev.t, h: hf, n: label }; if (!lvl && !prev.l) H[k].q = 1; }
}
/* El préstamo ya no aparece: si estaba muy cerca de la liquidación, se avisa (por si no lo devolvió el usuario) */
function alGone(st, M, k) {
  const H = st.hf || {}, x = H[k];
  if (x && x.h && x.h < 1.1 && x.n) M.push("❗ Tu préstamo en " + x.n + " ya no tiene deuda y estaba muy cerca de la liquidación (salud " + fx2(x.h) + "). Si no lo has devuelto tú, puede haber sido liquidado: revísalo en Kosmara → Préstamos.");
  delete H[k];
}
/* Interés del préstamo por encima del tope elegido (por defecto 12 %); vuelve a avisar si baja del 80 % del tope y sube otra vez */
function alRate(st, M, k, apr, label) {
  const R = st.rt || (st.rt = {}), mx = ALQ.rateMax || 12, pct = apr * 100;
  if (pct >= mx && !R[k]) { M.push("📈 El interés de tu préstamo en " + label + " ha subido al " + fx1(pct) + " % anual (tu aviso: " + fx1(mx) + " %). Puedes devolver parte o cambiarlo de protocolo en Kosmara → Préstamos."); R[k] = 1; }
  else if (pct < mx * 0.8 && R[k]) delete R[k];
}
/* Rango de una posición: fuera de rango (y recordatorio diario hasta 3 veces), vuelve a rango y cerca del borde (% elegido) */
function alRange(st, M, key, name, dex, tick, lo, hi, dl, base, inv, P) {
  const rg = st.rg || (st.rg = {}), t = now();
  let prev = rg[key]; if (typeof prev === "string") prev = { s: prev, t: t, r: 0 };
  const inr = dl ? tick >= lo && tick <= hi : tick >= lo && tick < hi, b = base || 1.0001;
  const below = tick < lo, side = (below !== !!inv) ? "por debajo" : "por encima";
  if (!inr) {
    if (P.range) {
      if (!prev || prev.s !== "out") { M.push("🔴 Tu posición " + name + " en " + dex + " ha salido de rango: el precio está " + side + " de tu rango. Mientras esté fuera no genera comisiones. Revísala en Kosmara → Portafolio."); rg[key] = { s: "out", t: t, r: 0 }; return; }
      if (prev.r < 3 && t - prev.t >= (prev.r + 1) * DAY) { const d = Math.floor((t - prev.t) / DAY); M.push("⏰ Tu posición " + name + " en " + dex + " sigue fuera de rango desde hace " + d + (d === 1 ? " día" : " días") + " sin generar comisiones. Puedes cerrarla o abrir otra con un rango nuevo en Kosmara."); prev.r++; }
    }
    rg[key] = Object.assign({ s: "out", t: t, r: 0 }, prev && prev.s === "out" ? prev : {}); return;
  }
  if (prev && prev.s === "out" && P.back) M.push("🟢 Tu posición " + name + " en " + dex + " vuelve a estar en rango y genera comisiones otra vez.");
  const dLo = (1 - Math.pow(b, lo - tick)) * 100, dHi = (Math.pow(b, hi - tick) - 1) * 100, dm = Math.min(dLo, dHi), np = ALQ.nearPct || 3;
  let s = "in";
  if (P.near && dm < np) { s = "near"; if (!prev || prev.s !== "near") { const up = (dHi < dLo) !== !!inv; M.push("🟡 Tu posición " + name + " en " + dex + " está a un " + fx1(Math.max(0, dm)) + " % del " + (up ? "máximo" : "mínimo") + " de su rango. Si lo cruza dejará de generar comisiones."); } }
  else if (prev && prev.s === "near" && dm < np * 1.5) s = "near";
  rg[key] = { s: s, t: t, r: 0 };
}
const KAMINO_MAIN = "7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF";
async function alSol(env, r, P, M, use) {
  const t = now(), st = r.st;
  if (P.range || P.near || P.back) {
    const L = await solPositions(env, r.w, use, st), rg = st.rg || (st.rg = {}), seen = {};
    L.forEach((x) => { seen[x.pos] = 1; alRange(st, M, x.pos, x.name, x.dex, x.tick, x.lo, x.hi, !!x.dl, x.base, false, P); });
    Object.keys(rg).forEach((k) => { if (!seen[k] && !/^e\d/.test(k)) delete rg[k]; });
  }
  if (P.hf) {
    const H = st.hf || (st.hf = {}), live = {};
    /* Kamino (mercado principal) */
    try { use(); const O = await (await fetch("https://api.kamino.finance/kamino-market/" + KAMINO_MAIN + "/users/" + r.w + "/obligations")).json();
      (Array.isArray(O) ? O : []).forEach((o) => { const s = o.refreshedStats || {}, ltv = +s.loanToValue || 0, lq = +s.liquidationLtv || 0, k = "km:" + (o.obligationAddress || o.address || "");
        if (!(+s.userTotalBorrow > 0) || !(ltv > 0) || !(lq > 0)) return; live[k] = 1; alHf(st, M, k, lq / ltv, "Kamino", t); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Jupiter Lend */
    try { use(); const L = await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/positions?users=" + r.w)).json();
      (Array.isArray(L) ? L : []).forEach((p) => { if (p.isLiquidated) { const v0 = p.vault || {}, kq = "jlq:" + (p.id != null ? p.vaultId + ":" + p.id : p.address || ""), Q = st.lqd || (st.lqd = {}); if (!Q[kq]) { M.push("❗ Tu préstamo en Jupiter Lend (" + ((v0.supplyToken || {}).symbol || "") + "/" + ((v0.borrowToken || {}).symbol || "") + ") ha sido liquidado. Revísalo en Kosmara → Préstamos."); Q[kq] = 1; } return; } const v = p.vault || {}, s = v.supplyToken || {}, b = v.borrowToken || {}, lt = (+v.liquidationThreshold || 0) / 1000;
        const cu = (+p.supply || 0) / Math.pow(10, +s.decimals || 0) * (+s.price || 0), du = (+p.borrow || 0) / Math.pow(10, +b.decimals || 0) * (+b.price || 0), k = "jl:" + (p.id != null ? p.vaultId + ":" + p.id : p.address || "");
        if (!(du > 0) || !(cu > 0) || !(lt > 0)) return; live[k] = 1; alHf(st, M, k, cu * lt / du, "Jupiter Lend (" + (s.uiSymbol || s.symbol || "") + "/" + (b.uiSymbol || b.symbol || "") + ")", t); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    Object.keys(H).forEach((k) => { if (/^(km|jl):/.test(k) && !live[k]) alGone(st, M, k); });
  }
  /* Bóvedas de Solana (Jupiter Earn): bajada fuerte del APY de un día para otro */
  if (P.apy) {
    try { use(); const L = await (await fetch("https://lite-api.jup.ag/lend/v1/earn/positions?users=" + r.w)).json(), A = st.ab || (st.ab = {});
      (Array.isArray(L) ? L : []).forEach((p) => { const tk = p.token || {}, as = tk.asset || {}, dec = +tk.decimals || +as.decimals || 6, amt = (+p.underlyingAssets || +p.underlyingBalance || 0) / Math.pow(10, dec), usd = amt * (+as.price || 0), apy = (+tk.totalRate || 0) / 10000, k = "je:" + (tk.address || tk.assetAddress || "");
        if (!(usd >= 10) || !(apy > 0)) return;
        const b0 = A[k]; if (!b0) A[k] = { a: apy, t: t };
        else if (t - b0.t >= DAY) { if (apy < b0.a * 0.7 && b0.a - apy >= 0.01) M.push("📉 El APY de tu depósito de " + (as.uiSymbol || as.symbol || "") + " en Jupiter Earn ha bajado de " + alPct(b0.a) + " a " + alPct(apy) + "."); A[k] = { a: apy, t: t }; } }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
  }
}
/* Llamadas eth_call en lote devolviendo el resultado en hexadecimal (para respuestas de varias palabras) */
const AL_RPC = { 56: "https://bsc-rpc.publicnode.com", 1: "https://ethereum-rpc.publicnode.com", 8453: "https://mainnet.base.org", 42161: "https://arb1.arbitrum.io/rpc", 10: "https://mainnet.optimism.io", 137: "https://polygon-bor-rpc.publicnode.com", 9745: "https://rpc.plasma.to" };
/* Redes de las pools EVM (id → RPC y nombre) y StateView de Uniswap v4 para leer el tick de cada pool */
const AL_CID = { 1: { rpc: "https://ethereum-rpc.publicnode.com", n: "Ethereum" }, 56: { rpc: "https://bsc-rpc.publicnode.com", n: "BNB Chain" }, 8453: { rpc: "https://base-rpc.publicnode.com", n: "Base" },
  42161: { rpc: "https://arbitrum-one-rpc.publicnode.com", n: "Arbitrum" }, 10: { rpc: "https://optimism-rpc.publicnode.com", n: "Optimism" }, 137: { rpc: "https://polygon-bor-rpc.publicnode.com", n: "Polygon" },
  43114: { rpc: "https://avalanche-c-chain-rpc.publicnode.com", n: "Avalanche" }, 42220: { rpc: "https://forno.celo.org", n: "Celo" }, 130: { rpc: "https://mainnet.unichain.org", n: "Unichain" },
  143: { rpc: "https://rpc.monad.xyz", n: "Monad" }, 59144: { rpc: "https://rpc.linea.build", n: "Linea" }, 9745: { rpc: "https://rpc.plasma.to", n: "Plasma" } };
const AL_SV = { 1: "0x7ffe42c4a5deea5b0fec41c94c136cf115597227", 8453: "0xa3c0c9b65bad0b08107aa264b0f3db444b867a71", 42161: "0x76fd297e2d437cd7f76d50f01afe6160f86e9990", 10: "0xc18a3169788f4f75a170290584eca6395c75ecdb",
  56: "0xd13dd3d6e93f276fafc9db9e6bb47c1180aee0c4", 130: "0x86e8631a016f9068c3f085faf484ee3f5fdee8f2", 143: "0x77395f3b2e73ae90843717371294fa97cc419d64", 43114: "0xc3c9e198c735a4b97e3e683f391ccbdd60b69286",
  137: "0x5ea1bd7974c8a611cbab0bdcafcb1d9cc9b3ba5a", 42220: "0xbc21f8720babf4b20d195ee5c6e99c52b76f2bfb" };
const SPARK_POOL = "0xC13e21B648A5Ee794902342038FF3aDAB66BE987";
const COMETS = { 1: ["0xc3d688B66703497DAA19211EEdff47f25384cdc3", "0xA17581A9E3356d9A858b789D68B4d866e593aE94", "0x3Afdc9BCA9213A35503b077a6072F3D0d5AB0840"], 8453: ["0xb125E6687d4313864e53df431d5425969c15Eb2F", "0x46e6b214b524310239732D51387075E0e70970bf"], 42161: ["0x9c4ec768c28520B50860ea7a15bd7213a9fF58bf", "0xd98Be00b5D27fc98112BdE293e487f8D4cA57d07"], 10: ["0x2e44e174f7D53F0212823acC11C01A11d58c5bCB"], 137: ["0xF25212E676D1F7F89Cd72fFEe66158f541246445"] };
const MOF = "marketPositions{healthFactor state{borrowAssetsUsd} market{marketId loanAsset{symbol} collateralAsset{symbol}}}";
function wordsOf(h) { h = String(h || "0x").replace(/^0x/, ""); const o = []; for (let i = 0; i + 64 <= h.length; i += 64) o.push(h.slice(i, i + 64)); return o; }
async function evmRaw(url, calls) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: "eth_call", params: [c, "latest"] }))) });
  const j = await r.json(), out = calls.map(() => null);
  (Array.isArray(j) ? j : []).forEach((x) => { if (x && !x.error && x.result && x.result !== "0x") out[x.id] = x.result; });
  return out;
}
async function gql(url, query) { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query }) }); const j = await r.json(); if (!j.data) throw new Error("gql " + r.status + " " + JSON.stringify(j.errors || j).slice(0, 160)); return j.data; }
async function alEvm(env, r, P, M, G, use) {
  const w = r.w, t = now(), st = r.st;
  /* Mercados de Aave v3 (direcciones y APY de cada reserva): una vez por ejecución */
  if (!G.mk && (P.hf || P.apy || P.better)) { use(); G.mk = ((await gql(AAVE3, "query{markets(request:{chainIds:[" + AL_CHAINS.join(",") + "]}){address name chain{chainId} reserves{underlyingToken{symbol address} supplyInfo{apy{value}} size{usd}}}}")).markets) || []; }
  const MK = G.mk || [];
  if ((P.hf || P.apy || P.better) && MK.length) {
    use();
    const mkl = "[" + MK.map((m) => '{address:"' + m.address + '",chainId:' + m.chain.chainId + "}").join(",") + "]";
    const D0 = await gql(AAVE3, 'query{s:userSupplies(request:{markets:' + mkl + ',user:"' + w + '"}){market{address name chain{chainId}} currency{symbol address} balance{usd} apy{value}} b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} debt{usd}}}');
    /* salud solo de los mercados donde tienes deuda (la API admite 10 consultas a la vez) */
    const dk = {};(D0.b || []).forEach((x) => { if (+((x.debt || {}).usd || 0) > 0) dk[x.market.chain.chainId + ":" + x.market.address.toLowerCase()] = 1; });
    const MD = MK.filter((m) => dk[m.chain.chainId + ":" + m.address.toLowerCase()]).slice(0, 10);
    let D = { s: D0.s };
    if (P.hf && MD.length) { use(); D = Object.assign(await gql(AAVE3, "query{" + MD.map((m, i) => "m" + i + ':userMarketState(request:{market:"' + m.address + '",chainId:' + m.chain.chainId + ',user:"' + w + '"}){healthFactor totalDebtBase}').join(" ") + "}"), D); }
    const MKq = MD;
    if (P.hf) { const H = st.hf || (st.hf = {});
      Object.keys(H).forEach((k) => { if (/^\d+:0x/.test(k) && !dk[k]) alGone(st, M, k); });
      MKq.forEach((m, i) => { const s = D["m" + i] || {}, debt = +s.totalDebtBase || 0, hf = s.healthFactor == null ? null : +s.healthFactor, k = m.chain.chainId + ":" + m.address.toLowerCase(), cn = AL_CN[m.chain.chainId] || "";
        if (!(debt > 0) || hf == null) { alGone(st, M, k); return; }
        alHf(st, M, k, hf, "Aave (" + cn + ")", t); });
    }
    (D.s || []).forEach((x) => { const usd = +((x.balance || {}).usd || 0), apy = +((x.apy || {}).value || 0), c = x.market.chain.chainId, sym = x.currency.symbol, k = c + ":" + x.market.address.toLowerCase() + ":" + x.currency.address.toLowerCase(), cn = AL_CN[c] || "";
      if (!(usd >= 10)) return;
      if (P.apy) { const A = st.ab || (st.ab = {}), b = A[k];
        if (!b) A[k] = { a: apy, t: t };
        else if (t - b.t >= DAY) { if (apy < b.a * 0.7 && b.a - apy >= 0.01) M.push("📉 El APY de tu depósito de " + sym + " en Aave (" + cn + ") ha bajado de " + alPct(b.a) + " a " + alPct(apy) + "."); A[k] = { a: apy, t: t }; } }
      if (P.better) alBetter(st, M, k, sym, x.currency.address, c, apy, "Aave (" + cn + ")", G, x.market.address); });
  }
  /* Aave V4 (salud de los préstamos) */
  if (P.hf) {
    try { use(); const D4 = await gql(AAVE4, 'query{userPositions(request:{user:"' + w + '",filter:{chainIds:[1]}}){spoke{address displayName chain{chainId}} totalDebt{current{value}} healthFactor{current}}}'), H = st.hf || (st.hf = {});
      (D4.userPositions || []).forEach((p) => { const debt = +((p.totalDebt || {}).current || {}).value || 0, hf = p.healthFactor && p.healthFactor.current != null ? +p.healthFactor.current : null, k = "v4:" + p.spoke.address.toLowerCase();
        if (!(debt > 0) || hf == null) { alGone(st, M, k); return; }
        alHf(st, M, k, hf, "Aave V4 (" + (p.spoke.displayName || "Ethereum") + ")", t); });
    } catch (e) {}
  }
  /* Spark, Compound v3 y Morpho: salud de los préstamos (lectura directa de la red y API de Morpho) */
  if (P.hf) {
    const H = st.hf || (st.hf = {}), live = {};
    /* Spark (Ethereum): getUserAccountData */
    try { use(); const h = (await evmRaw(AL_RPC[1], [{ to: SPARK_POOL, data: "0xbf92857c" + w.slice(2).toLowerCase().padStart(64, "0") }]))[0];
      const W = wordsOf(h); if (W.length >= 6 && BigInt("0x" + W[1]) > 0n) { const hf = Number(BigInt("0x" + W[5])) / 1e18; live["sp:1"] = 1; alHf(st, M, "sp:1", hf, "Spark", t); } } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Compound v3: deuda en cada mercado; si la hay, garantías, precios y factores de liquidación */
    for (const c of Object.keys(COMETS)) {
      try {
        const L = COMETS[c], pad = (a) => a.slice(2).toLowerCase().padStart(64, "0"); use();
        const d0 = await evmRaw(AL_RPC[c], L.map((cm) => ({ to: cm, data: "0x374c49b4" + pad(w) }))), D = L.filter((cm, i) => d0[i] && BigInt(d0[i] === "0x" ? "0" : d0[i]) > 0n).map((cm) => ({ cm, debt: BigInt(d0[L.indexOf(cm)]) }));
        for (const x of D) {
          use(); const q1 = [{ to: x.cm, data: "0xc55dae63" }, { to: x.cm, data: "0xe7dad6bd" }, { to: x.cm, data: "0xa46fe83b" }]; for (let i = 0; i < 12; i++) q1.push({ to: x.cm, data: "0xc8c7fe6b" + i.toString(16).padStart(64, "0") });
          const r1 = await evmRaw(AL_RPC[c], q1), base = "0x" + wordsOf(r1[0])[0].slice(24), bfeed = "0x" + wordsOf(r1[1])[0].slice(24), n = Number(BigInt("0x" + (wordsOf(r1[2])[0] || "0"))), AS = [];
          for (let i = 0; i < Math.min(n, 12); i++) { const Wd = wordsOf(r1[3 + i]); if (Wd.length < 6) continue; AS.push({ a: "0x" + Wd[1].slice(24), f: "0x" + Wd[2].slice(24), sc: Number(BigInt("0x" + Wd[3])), lcf: Number(BigInt("0x" + Wd[5])) / 1e18 }); }
          use(); const q2 = [{ to: base, data: "0x313ce567" }, { to: x.cm, data: "0x41976e09" + pad(bfeed) }]; AS.forEach((s) => { q2.push({ to: x.cm, data: "0x5c2549ee" + pad(w) + pad(s.a) }, { to: x.cm, data: "0x41976e09" + pad(s.f) }); });
          const r2 = await evmRaw(AL_RPC[c], q2), bdec = Number(BigInt(r2[0] || "0x0")), bpx = Number(BigInt(r2[1] || "0x0")) / 1e8, du = Number(x.debt) / Math.pow(10, bdec) * bpx;
          let lim = 0; AS.forEach((s, i) => { const bal = Number(BigInt(r2[2 + i * 2] || "0x0")), px = Number(BigInt(r2[3 + i * 2] || "0x0")) / 1e8; lim += bal / s.sc * px * s.lcf; });
          if (du > 0 && lim > 0) { const k = "cp:" + c + ":" + x.cm.toLowerCase(); live[k] = 1; alHf(st, M, k, lim / du, "Compound (" + (AL_CN[c] || "") + ")", t); }
        }
      } catch (e) { if (String(e && e.message) === "budget") throw e; }
    }
    /* Morpho (Ethereum y Base): factor de salud de cada mercado desde su API */
    try { use(); const q = "query{a:userByAddress(address:\"" + w + "\",chainId:1){" + MOF + "} b:userByAddress(address:\"" + w + "\",chainId:8453){" + MOF + "}}";
      const j = await (await fetch("https://blue-api.morpho.org/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) })).json(), Dm = j.data || {};
      [["a", 1], ["b", 8453]].forEach(([al, c]) => { ((Dm[al] || {}).marketPositions || []).forEach((p) => { const hf = p.healthFactor == null ? null : +p.healthFactor, bu = +((p.state || {}).borrowAssetsUsd || 0), m = p.market || {};
        if (!(bu > 0.5) || hf == null || !isFinite(hf)) return; const k = "mo:" + c + ":" + String(m.marketId || "").slice(0, 18); live[k] = 1;
        alHf(st, M, k, hf, "Morpho (" + ((m.collateralAsset || {}).symbol || "") + "/" + ((m.loanAsset || {}).symbol || "") + ", " + (AL_CN[c] || "") + ")", t); }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    Object.keys(H).forEach((k) => { if (/^(sp|cp|mo):/.test(k) && !live[k]) alGone(st, M, k); });
  }
  /* Interés de los préstamos (Aave v3 y Morpho): aviso si pasa del tope elegido. Consulta aparte para que un fallo no afecte a la salud. */
  if (P.rate) {
    const live = {}, R = st.rt || (st.rt = {});
    if (G.mk && G.mk.length) try { use(); const mkl = "[" + G.mk.map((m) => '{address:"' + m.address + '",chainId:' + m.chain.chainId + "}").join(",") + "]";
      const Db = await gql(AAVE3, 'query{b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} currency{symbol} debt{usd} apy{value}}}');
      (Db.b || []).forEach((x) => { if (!(+((x.debt || {}).usd || 0) > 1)) return; const k = "a:" + x.market.chain.chainId + ":" + x.market.address.toLowerCase() + ":" + x.currency.symbol; live[k] = 1; alRate(st, M, k, +((x.apy || {}).value || 0), "Aave (" + x.currency.symbol + ", " + (AL_CN[x.market.chain.chainId] || "") + ")"); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    try { use(); const MR = "marketPositions{state{borrowAssetsUsd} market{marketId loanAsset{symbol} collateralAsset{symbol} state{borrowApy}}}";
      const j = await (await fetch("https://blue-api.morpho.org/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "query{a:userByAddress(address:\"" + w + "\",chainId:1){" + MR + "} b:userByAddress(address:\"" + w + "\",chainId:8453){" + MR + "}}" }) })).json(), Dm = j.data || {};
      [["a", 1], ["b", 8453]].forEach(([al, c]) => { ((Dm[al] || {}).marketPositions || []).forEach((p) => { const m = p.market || {}, bu = +((p.state || {}).borrowAssetsUsd || 0), apy = +((m.state || {}).borrowApy || 0); if (!(bu > 1)) return;
        const k = "m:" + c + ":" + String(m.marketId || "").slice(0, 18); live[k] = 1; alRate(st, M, k, apy, "Morpho (" + ((m.collateralAsset || {}).symbol || "") + "/" + ((m.loanAsset || {}).symbol || "") + ", " + (AL_CN[c] || "") + ")"); }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    Object.keys(R).forEach((k) => { if (!live[k]) delete R[k]; });
  }
  /* Pools EVM (Uniswap v3/v4, PancakeSwap, Sushi, Aero… en todas las redes): las posiciones que la web apuntó en /tg/pos.
     Una petición por red con todo en lote: dueño del NFT (o gauge si está en staking), liquidez y tick actual de la pool. */
  if (P.range || P.near || P.back) {
    let rows = [];
    try { rows = (await env.DB.prepare("SELECT v FROM alpos WHERE w=?1").bind(r.w).all()).results || []; } catch (e) {}
    const X = rows.map((q) => { try { return JSON.parse(q.v); } catch (e) { return null; } }).filter(Boolean), byC = {}, seen = {};
    X.forEach((x) => { (byC[x.c] || (byC[x.c] = [])).push(x); });
    const pad = (a) => String(a).replace(/^0x/, "").toLowerCase().padStart(64, "0"), wl = w.toLowerCase();
    for (const c of Object.keys(byC)) {
      const L = byC[c].slice(0, 15), url = AL_CID[c] && AL_CID[c].rpc, sv = AL_SV[c], q = [];
      if (!url) continue;
      L.forEach((x) => {
        const id = BigInt(x.id).toString(16).padStart(64, "0");
        q.push(x.g ? { to: x.g, data: "0xc69deec5" + pad(wl) + id } : { to: x.npm, data: "0x6352211e" + id });
        q.push(x.k === "v4" ? { to: x.npm, data: "0x1efeed33" + id } : { to: x.npm, data: "0x99fbab88" + id });
        q.push(x.k === "v4" ? (sv ? { to: sv, data: "0xc815641c" + x.pool.slice(2) } : { to: x.npm, data: "0x" }) : { to: x.pool, data: "0x3850c7bd" });
      });
      let R; try { use(); R = await evmRaw(url, q); } catch (e) { if (String(e && e.message) === "budget") throw e; continue; }
      L.forEach((x, i) => {
        const o = wordsOf(R[i * 3]), lq = wordsOf(R[i * 3 + 1]), s0 = wordsOf(R[i * 3 + 2]);
        if (!o.length || !s0.length || s0.length < 2) return;
        const mine = x.g ? BigInt("0x" + o[0]) === 1n : ("0x" + o[0].slice(24)) === wl; if (!mine) return;
        const liq = x.k === "v4" ? BigInt("0x" + (lq[0] || "0")) : lq.length >= 8 ? BigInt("0x" + lq[7]) : 0n; if (liq === 0n) return;
        let tk = BigInt("0x" + s0[1]); if (tk >= 1n << 255n) tk -= 1n << 256n; const tick = Number(tk), key = "e" + c + ":" + x.npm.slice(2, 8) + ":" + x.id;
        seen[key] = 1; alRange(st, M, key, x.n || "", (x.dex || "") + " (" + (AL_CID[c].n || "") + ")", tick, x.tl, x.tu, false, 1.0001, x.inv, P);
      });
    }
    const rg = st.rg || {}; Object.keys(rg).forEach((k) => { if (/^e\d/.test(k) && !seen[k]) delete rg[k]; });
  }
  /* Bóvedas Kosmara: lo que tienes, lo que puedes retirar ahora y el precio por participación (para el APY) */
  if (P.apy || P.liq || P.better) {
    if (!G.kz) { use(); G.kz = await kzVaults(env); }
    for (const v of G.kz) {
      use();
      const pad = (a) => a.slice(2).toLowerCase().padStart(64, "0"), R = await evmBatch(v.rpc, [{ to: v.vault, data: "0x70a08231" + pad(w) }, { to: v.vault, data: "0xce96cb77" + pad(w) }, { to: v.vault, data: "0x07a2d13a" + (10n ** 18n).toString(16).padStart(64, "0") }, { to: v.vault, data: "0x313ce567" }]);
      const sh = R[0] || 0n, mw = Number(R[1] || 0n) / 10 ** v.dec, sdec = Number(R[3] || 18n), pps = Number(R[2] || 0n) / 10 ** v.dec, assets = (Number(sh) / 10 ** sdec) * pps * 10 ** (18 - sdec), k = "kz:" + v.chain + ":" + v.vault.toLowerCase(), cn = AL_CN[v.chain] || "", sym = v.sym || "USDC";
      const ap = await kzApy(env, G, v, pps);
      if (!(assets >= 10)) continue;
      if (P.liq) { const Lq = st.lq || (st.lq = {});
        if (mw < assets * 0.9) { if (!Lq[k] || t - Lq[k] > 12 * 3600) { M.push("⚠️ Ahora mismo solo puedes retirar " + alUsd(mw) + " de tus " + alUsd(assets) + " en la Bóveda Kosmara (" + cn + "): los mercados de Morpho están muy usados. Suele resolverse en unas horas."); Lq[k] = t; } }
        else if (Lq[k]) { M.push("🟢 Ya puedes retirar todo de la Bóveda Kosmara (" + cn + ")."); delete Lq[k]; } }
      if (P.apy && ap.d1 != null && ap.d7 != null) { const A = st.ka || (st.ka = {});
        if (ap.d1 < ap.d7 * 0.7 && ap.d7 - ap.d1 >= 0.01 && (!A[k] || t - A[k] > 2 * DAY)) { M.push("📉 El APY de la Bóveda Kosmara (" + cn + ") ha bajado: últimas 24 h " + alPct(ap.d1) + " frente a " + alPct(ap.d7) + " de media en la semana."); A[k] = t; } }
      if (P.better && ap.d7 != null) alBetter(st, M, k, sym, v.asset, v.chain, ap.d7, "la Bóveda Kosmara (" + cn + ")", G, null);
    }
  }
}
/* ---------- Resumen de préstamos (diario, semanal, mensual o anual, a la hora elegida, hora de Madrid) ----------
   Garantía y lo que rinde, deuda e interés, salud y margen hasta la liquidación, por protocolo. */
const eu = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: x >= 100 ? 0 : 2 }) + " $", pc2 = (x) => (x * 100).toFixed(2).replace(".", ",") + " %";
function repDue(Q, st) {
  if (!Q.rep) return null;
  const d = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false, weekday: "short" }).formatToParts(d).map((x) => [x.type, x.value]));
  if (+p.hour % 24 < (Q.repH || 0)) return null;
  const day = p.year + "-" + p.month + "-" + p.day, wd = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday);
  const mon = new Date(Date.UTC(+p.year, +p.month - 1, +p.day - Math.max(0, wd))).toISOString().slice(0, 10);
  const key = Q.rep === "d" ? day : Q.rep === "w" ? "w" + mon : Q.rep === "m" ? p.year + "-" + p.month : p.year;
  return st.rp === key ? null : key;
}
async function alLoans(env, w, G, use) {
  const L = [];
  if (isEvm(w)) {
    /* Aave v3 */
    try {
      if (!G.mk) { use(); G.mk = ((await gql(AAVE3, "query{markets(request:{chainIds:[" + AL_CHAINS.join(",") + "]}){address name chain{chainId} reserves{underlyingToken{symbol address} supplyInfo{apy{value}} size{usd}}}}")).markets) || []; }
      const mkl = "[" + G.mk.map((m) => '{address:"' + m.address + '",chainId:' + m.chain.chainId + "}").join(",") + "]";
      let D; use();
      try { D = await gql(AAVE3, 'query{s:userSupplies(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} currency{symbol} balance{usd} apy{value}} b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} currency{symbol} debt{usd} apy{value}}}'); }
      catch (e) { use(); D = await gql(AAVE3, 'query{s:userSupplies(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} currency{symbol} balance{usd} apy{value}} b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} currency{symbol} debt{usd}}}'); }
      const B = {};
      (D.b || []).forEach((x) => { const u = +((x.debt || {}).usd || 0); if (!(u > 0.5)) return; const k = x.market.chain.chainId + ":" + x.market.address.toLowerCase(); (B[k] || (B[k] = { c: x.market.chain.chainId, addr: x.market.address, col: [], debt: [] })).debt.push({ s: x.currency.symbol, usd: u, r: x.apy ? +x.apy.value || 0 : null }); });
      (D.s || []).forEach((x) => { const k = x.market.chain.chainId + ":" + x.market.address.toLowerCase(); if (!B[k]) return; const u = +((x.balance || {}).usd || 0); if (u > 0.5) B[k].col.push({ s: x.currency.symbol, usd: u, r: +((x.apy || {}).value || 0) }); });
      const K = Object.keys(B).slice(0, 10);
      if (K.length) { use(); const H = await gql(AAVE3, "query{" + K.map((k, i) => "m" + i + ':userMarketState(request:{market:"' + B[k].addr + '",chainId:' + B[k].c + ',user:"' + w + '"}){healthFactor}').join(" ") + "}");
        K.forEach((k, i) => { const x = B[k], h = H["m" + i] && H["m" + i].healthFactor != null ? +H["m" + i].healthFactor : null; L.push({ p: "Aave", net: AL_CN[x.c] || "", col: x.col, debt: x.debt, hf: h }); }); }
    } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Spark (Ethereum) */
    try { use(); const W = wordsOf((await evmRaw(AL_RPC[1], [{ to: SPARK_POOL, data: "0xbf92857c" + w.slice(2).toLowerCase().padStart(64, "0") }]))[0]);
      if (W.length >= 6 && BigInt("0x" + W[1]) > 0n) L.push({ p: "Spark", net: "Ethereum", col: [{ s: "", usd: Number(BigInt("0x" + W[0])) / 1e8, r: null }], debt: [{ s: "", usd: Number(BigInt("0x" + W[1])) / 1e8, r: null }], hf: Number(BigInt("0x" + W[5])) / 1e18 }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Morpho (Ethereum y Base) */
    try { use(); const MF = "marketPositions{healthFactor state{borrowAssetsUsd collateralUsd} market{loanAsset{symbol} collateralAsset{symbol} state{borrowApy}}}";
      const j = await (await fetch("https://blue-api.morpho.org/graphql", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "query{a:userByAddress(address:\"" + w + "\",chainId:1){" + MF + "} b:userByAddress(address:\"" + w + "\",chainId:8453){" + MF + "}}" }) })).json(), Dm = j.data || {};
      [["a", 1], ["b", 8453]].forEach(([al, c]) => { ((Dm[al] || {}).marketPositions || []).forEach((q) => { const st = q.state || {}, m = q.market || {}, bu = +(st.borrowAssetsUsd || 0); if (!(bu > 0.5)) return;
        L.push({ p: "Morpho", net: AL_CN[c] || "", col: [{ s: (m.collateralAsset || {}).symbol || "", usd: +(st.collateralUsd || 0), r: null }], debt: [{ s: (m.loanAsset || {}).symbol || "", usd: bu, r: +((m.state || {}).borrowApy || 0) }], hf: q.healthFactor != null ? +q.healthFactor : null }); }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Aave V4 (deuda y salud) */
    try { use(); const D4 = await gql(AAVE4, 'query{userPositions(request:{user:"' + w + '",filter:{chainIds:[1]}}){spoke{displayName} totalDebt{current{value}} healthFactor{current}}}');
      (D4.userPositions || []).forEach((q) => { const d = +((q.totalDebt || {}).current || {}).value || 0; if (!(d > 0.5)) return; L.push({ p: "Aave V4", net: (q.spoke || {}).displayName || "Ethereum", col: [], debt: [{ s: "", usd: d, r: null }], hf: q.healthFactor && q.healthFactor.current != null ? +q.healthFactor.current : null }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
  } else {
    /* Kamino (mercado principal) */
    try { use(); const O = await (await fetch("https://api.kamino.finance/kamino-market/" + KAMINO_MAIN + "/users/" + w + "/obligations")).json();
      (Array.isArray(O) ? O : []).forEach((o) => { const s = o.refreshedStats || {}, b = +s.userTotalBorrow || 0, d = +s.userTotalDeposit || 0, ltv = +s.loanToValue || 0, lq = +s.liquidationLtv || 0; if (!(b > 0.5)) return;
        L.push({ p: "Kamino", net: "Solana", col: [{ s: "", usd: d, r: null }], debt: [{ s: "", usd: b, r: null }], hf: ltv > 0 && lq > 0 ? lq / ltv : null }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
    /* Jupiter Lend */
    try { use(); const J = await (await fetch("https://lite-api.jup.ag/lend/v1/borrow/positions?users=" + w)).json();
      (Array.isArray(J) ? J : []).forEach((q) => { if (q.isLiquidated) return; const v = q.vault || {}, a = v.supplyToken || {}, b = v.borrowToken || {}, lt = (+v.liquidationThreshold || 0) / 1000;
        const cu = (+q.supply || 0) / Math.pow(10, +a.decimals || 0) * (+a.price || 0), du = (+q.borrow || 0) / Math.pow(10, +b.decimals || 0) * (+b.price || 0); if (!(du > 0.5)) return;
        const rr = (x) => { x = +x; return isFinite(x) && x > 0 ? (x > 1 ? x / 10000 : x) : null; };
        L.push({ p: "Jupiter Lend", net: "Solana", col: [{ s: a.uiSymbol || a.symbol || "", usd: cu, r: rr(v.supplyRate) }], debt: [{ s: b.uiSymbol || b.symbol || "", usd: du, r: rr(v.borrowRate) }], hf: du > 0 && lt > 0 ? cu * lt / du : null }); }); } catch (e) { if (String(e && e.message) === "budget") throw e; }
  }
  return L;
}
function repText(w, L, Q) {
  const per = { d: "diario", w: "semanal", m: "mensual", y: "anual" }[Q.rep] || "", esc = (x) => String(x).replace(/[<&>]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);
  const date = new Date().toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", year: "numeric" });
  let tc = 0, td = 0, yearly = 0, known = true;
  const blocks = L.map((x) => {
    const cu = x.col.reduce((a, c) => a + c.usd, 0), du = x.debt.reduce((a, c) => a + c.usd, 0); tc += cu; td += du;
    x.col.forEach((c) => { if (c.r != null) yearly += c.usd * c.r; else known = false; }); x.debt.forEach((c) => { if (c.r != null) yearly -= c.usd * c.r; else known = false; });
    const ln = (c, k) => eu(c.usd) + (c.s ? " · " + esc(c.s) : "") + (c.r != null ? " (" + k + " " + pc2(c.r) + ")" : "");
    const hf = x.hf, m = hf ? Math.max(0, (1 - 1 / hf) * 100) : null, ic = hf == null ? "⚪️" : hf < hfLv()[hfLv().length - 1] ? "🔴" : hf < hfLv()[0] ? "🟠" : "🟢";
    return "<b>" + esc(x.p) + (x.net ? " · " + esc(x.net) : "") + "</b>\n" +
      (x.col.length ? "Garantía: " + x.col.map((c) => ln(c, "rinde")).join(" + ") + "\n" : "") +
      "Deuda: " + x.debt.map((c) => ln(c, "interés")).join(" + ") + "\n" +
      (hf ? ic + " Salud " + hf.toFixed(2).replace(".", ",") + " · la garantía puede caer un " + m.toFixed(1).replace(".", ",") + " % más" : "Salud: sin dato");
  });
  return "📊 <b>Resumen " + per + " de tus préstamos</b>\n" + shortW(w) + " · " + date + "\n\n" + blocks.join("\n\n") +
    "\n\n<b>Total</b>: garantía " + eu(tc) + " · deuda " + eu(td) + " · neto " + eu(tc - td) +
    (known && L.length ? "\n" + (yearly >= 0 ? "Rendimiento neto aprox.: +" : "Coste neto aprox.: −") + eu(Math.abs(yearly) / 12) + " al mes" : "") +
    "\n\nGestiónalo en Kosmara → Préstamos. Puedes cambiar la frecuencia en Alertas.";
}
/* APY de una Bóveda Kosmara a partir de cómo sube el precio por participación (se guarda una muestra al día) */
async function kzApy(env, G, v, pps) {
  const k = "pps:" + v.chain + ":" + v.vault.toLowerCase();
  if (!G[k]) { const r = await env.DB.prepare("SELECT v FROM al_state WHERE k=?1").bind(k).first(); G[k] = r ? JSON.parse(r.v) : []; }
  const H = G[k], t = now();
  if (pps > 0 && (!H.length || t - H[H.length - 1][0] >= 20 * 3600)) { H.push([t, pps]); while (H.length > 10) H.shift(); await env.DB.prepare("INSERT INTO al_state (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v=?2").bind(k, JSON.stringify(H)).run(); }
  const ap = (a, b) => (b[1] > 0 && a[1] > 0 && b[0] > a[0] ? Math.pow(b[1] / a[1], (365 * DAY) / (b[0] - a[0])) - 1 : null), n = H.length;
  return { d1: n >= 2 ? ap(H[n - 2], H[n - 1]) : null, d7: n >= 3 ? ap(H[Math.max(0, n - 8)], H[n - 1]) : null };
}
/* «Hay una opción mejor»: mismo token y misma red, con al menos 5 M$ depositados y 1,5 puntos más de APY. Máximo un aviso por semana y depósito. */
function alBetter(st, M, k, sym, asset, chain, apy, here, G, skipMarket) {
  const B = st.bt || (st.bt = {}), t = now();
  if (B[k] && t - B[k] < 7 * DAY) return;
  let best = null;
  (G.mk || []).forEach((m) => { if (m.chain.chainId !== chain || (skipMarket && m.address.toLowerCase() === skipMarket.toLowerCase())) return;
    (m.reserves || []).forEach((rv) => { if (String(rv.underlyingToken.address).toLowerCase() !== String(asset).toLowerCase()) return; const a = +((rv.supplyInfo || {}).apy || {}).value || 0, sz = +((rv.size || {}).usd || 0);
      if (sz >= 5e6 && (!best || a > best.a)) best = { a: a, name: "Aave (" + (AL_CN[chain] || "") + (m.name && !/^AaveV3(Base|Arbitrum|Optimism|Polygon|BNB|Avalanche|Ethereum)?$/.test(m.name) ? " · " + m.name.replace(/^AaveV3/, "") : "") + ")" }; }); });
  Object.keys(G).forEach((gk) => { if (!/^pps:/.test(gk)) return; const [, c, va] = gk.split(":"); if (+c !== chain || ("kz:" + c + ":" + va) === k) return; });
  if (best && best.a >= apy + 0.015) { M.push("💡 Tu " + sym + " en " + here + " rinde " + alPct(apy) + ". En " + best.name + " está al " + alPct(best.a) + ". Puedes moverlo en Kosmara → Portafolio → Mover."); B[k] = t; }
}
async function alertsCron(env, budget, mode) {
  if (!env.TG_BOT_TOKEN) return { skipped: "sin bot" };
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS al_state (k TEXT PRIMARY KEY, v TEXT)").run();
  await alMailCols(env);
  const mailOn = !!(env.RESEND_API_KEY && env.MAIL_FROM);
  const { results } = await env.DB.prepare("SELECT w, tg_chat, email, email_ok, prefs, last FROM alerts WHERE tg_chat IS NOT NULL" + (mailOn ? " OR (email IS NOT NULL AND email_ok=1)" : "")).all();
  /* direcciones que solo miras: mismas preferencias que la wallet principal de ese Telegram */
  try { const Wt = (await env.DB.prepare("SELECT a.chat, a.w, a.last, (SELECT prefs FROM alerts p WHERE p.tg_chat=a.chat LIMIT 1) AS prefs FROM alwatch a").all()).results || [];
    Wt.forEach((x) => { if (!results.some((r) => r.w === x.w && String(r.tg_chat) === String(x.chat))) results.push({ w: x.w, tg_chat: x.chat, prefs: x.prefs, last: x.last, watch: 1 }); }); } catch (e) {}
  if (!results.length) return { wallets: 0 };
  let left = budget || AL_BUDGET;
  const use = () => { if (left <= 0) throw new Error("budget"); left--; }, G = {}, out = { wallets: 0, sent: 0 };
  const L = results.map((r) => { let st = {}; try { st = JSON.parse(r.last || "{}") || {}; } catch (e) {} let p = null; try { p = JSON.parse(r.prefs || "null"); } catch (e) {} const P = {}; AL_KEYS.forEach((k) => { P[k] = !!(p && p[k] === true); }); if (mode === "fast") AL_KEYS.forEach((k) => { if (!/^(range|near|hf|back)$/.test(k)) P[k] = false; }); else { P.range = P.near = P.hf = P.back = false; } return { w: r.w, chat: r.tg_chat, mail: mailOn && r.email_ok ? r.email : null, st, P, pr: r.prefs, watch: r.watch }; }).sort((a, b) => mode === "fast" ? (a.st.tf || 0) - (b.st.tf || 0) : (a.st.t || 0) - (b.st.t || 0));
  /* stablecoins: una consulta por ejecución para todos */
  let DP = null;
  if (mode !== "fast" && L.some((r) => r.P.depeg)) { try { use(); const j = await (await fetch("https://coins.llama.fi/prices/current/" + Object.keys(AL_STB).join(","))).json(); DP = {}; Object.keys(AL_STB).forEach((k) => { const c = (j.coins || {})[k]; if (c && c.price) DP[AL_STB[k]] = c.price; }); } catch (e) {} }
  for (const r of L) {
    if (left < 2) break;
    const M = [];
    try { const pq = JSON.parse(r.pr || "null") || {}; ALQ = { hfD: Array.isArray(pq.hfD) && pq.hfD.length ? pq.hfD : [30, 20, 10], nearPct: +pq.nearPct || 3, rateMax: +pq.rateMax || 12, rep: /^[dwmy]$/.test(pq.rep) ? pq.rep : "", repH: pq.repH != null ? +pq.repH : 9 }; } catch (e) { ALQ = { hfD: [30, 20, 10], nearPct: 3, rateMax: 12, rep: "", repH: 9 }; }
    try { if (isEvm(r.w)) await alEvm(env, r, r.P, M, G, use); else await alSol(env, r, r.P, M, use); } catch (e) { if (String(e && e.message) === "budget") break; (out.err || (out.err = [])).push(shortW(r.w) + ": " + String((e && e.message) || e).slice(0, 120)); }
    if (r.P.depeg && DP) { const S = r.st.dp || (r.st.dp = {});
      Object.keys(DP).forEach((s) => { const p = DP[s], off = Math.abs(p - 1);
        if (off >= 0.015 && !S[s]) { M.push("⚠️ " + s + " cotiza a " + p.toFixed(3).replace(".", ",") + " $ (" + (p < 1 ? "−" : "+") + (off * 100).toFixed(1).replace(".", ",") + " %). Si tienes " + s + " en pools, bóvedas o préstamos, revísalo en Kosmara."); S[s] = 1; }
        else if (off <= 0.005 && S[s]) { M.push("🟢 " + s + " ha vuelto a cotizar a 1 $."); delete S[s]; } }); }
    if (mode === "fast") r.st.tf = now(); else r.st.t = now();
    /* resumen de préstamos programado (solo en la revisión de cada 20 min) */
    if (mode !== "fast" && r.chat && left > 3) { const key = repDue(ALQ, r.st); if (key) { try { const LL = await alLoans(env, r.w, G, use); r.st.rp = key; if (LL.length) { use(); await tg(env, "sendMessage", { chat_id: r.chat, text: repText(r.w, LL, ALQ), parse_mode: "HTML", disable_web_page_preview: true }); out.rep = (out.rep || 0) + 1; } } catch (e) { if (String(e && e.message) === "budget") break; } } }
    if (M.length && r.chat) { try { use(); await tg(env, "sendMessage", { chat_id: r.chat, text: "Kosmara · avisos para " + shortW(r.w) + "\n\n" + M.join("\n\n"), disable_web_page_preview: true }); out.sent++; } catch (e) {} }
    if (M.length && r.mail && left > 0) { try { use(); await alMail(env, r.mail, "Kosmara · avisos para " + shortW(r.w), M.join("\n\n") + "\n\n— Kosmara. Puedes cambiar o quitar estos avisos en Kosmara → Alertas."); out.mailed = (out.mailed || 0) + 1; } catch (e) {} }
    /* las dos revisiones (2 y 20 min) pueden coincidir: cada una guarda solo su parte del estado, sobre lo último guardado */
    const FK = ["rg", "hf", "lqd", "pd", "tf"], own = (k) => (mode === "fast") === FK.includes(k);
    let cur = {}; try { const q = r.watch ? await env.DB.prepare("SELECT last FROM alwatch WHERE chat=?1 AND w=?2").bind(String(r.chat), r.w).first() : await env.DB.prepare("SELECT last FROM alerts WHERE w=?1").bind(r.w).first(); cur = JSON.parse((q && q.last) || "{}") || {}; } catch (e) {}
    Object.keys(r.st).forEach((k) => { if (own(k)) cur[k] = r.st[k]; });
    if (r.watch) await env.DB.prepare("UPDATE alwatch SET last=?1 WHERE chat=?2 AND w=?3").bind(JSON.stringify(cur), String(r.chat), r.w).run();
    else await env.DB.prepare("UPDATE alerts SET last=?1 WHERE w=?2").bind(JSON.stringify(cur), r.w).run();
    out.wallets++;
  }
  out.left = left;
  return out;
}
/* Correo (preparado; se activa con los secretos RESEND_API_KEY y MAIL_FROM cuando haya dominio propio) */
let MAILCOLS = false;
async function alMailCols(env) { if (MAILCOLS) return; try { await env.DB.prepare("ALTER TABLE alerts ADD COLUMN email_ok INTEGER DEFAULT 0").run(); } catch (e) {} MAILCOLS = true; }
async function alMailTok(env, w, e) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(env.TG_SECRET || env.ADMIN_KEY || "kz")), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sg = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("mail:" + w + ":" + e)));
  return Array.from(sg.slice(0, 16)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function alMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) throw new Error("correo no activo");
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + String(env.RESEND_API_KEY).trim() }, body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text }) });
  if (!r.ok) throw new Error("correo " + r.status);
}
/* ---------- API para la web ---------- */
const TOTAL = "(swap+lp+refp)";
async function api(req, env) {
  const u = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (u.pathname.startsWith("/alerts/") || u.pathname.startsWith("/tg/")) {
    const r = await alertsApi(req, env, u);
    if (r) return r;
  }
  /* Cotizaciones de Relay con la clave de Kosmara (secreto RELAY_API_KEY) y la comisión de Kosmara (0,2 %).
     Solo se aceptan los campos que usa la web; la comisión y la clave las pone el worker, nunca la web. */
  if (u.pathname === "/relay/quote" && req.method === "POST") {
    if (!env.RELAY_API_KEY) return json({ message: "Falta RELAY_API_KEY" }, 503);
    let b = {};
    try { b = await req.json(); } catch (e) {}
    const K = ["user", "originChainId", "destinationChainId", "originCurrency", "destinationCurrency", "amount", "tradeType", "recipient", "txs", "slippageTolerance", "refundTo", "topupGas", "topupGasAmount", "useDepositAddress"], q = {};
    K.forEach((k) => { if (b[k] != null) q[k] = b[k]; });
    if (!q.user || !q.originChainId || !q.destinationChainId || !/^\d+$/.test(String(q.amount || "")) || !/^(EXACT_INPUT|EXACT_OUTPUT)$/.test(String(q.tradeType || ""))) return json({ message: "Petición no válida" }, 400);
    if (q.txs && (!Array.isArray(q.txs) || q.txs.length > 6)) return json({ message: "Petición no válida" }, 400);
    if (q.topupGas != null) q.topupGas = q.topupGas === true;
    if (q.useDepositAddress != null) q.useDepositAddress = q.useDepositAddress === true;
    if (q.refundTo != null && (typeof q.refundTo !== "string" || q.refundTo.length > 100)) return json({ message: "Petición no válida" }, 400);
    if (q.topupGasAmount != null && !(/^\d+$/.test(String(q.topupGasAmount)) && +q.topupGasAmount <= 3000000)) return json({ message: "Petición no válida" }, 400);
    q.appFees = [{ recipient: RELAY_FEE_TO, fee: String(RELAY_FEE_BPS) }];
    const r = await fetch("https://api.relay.link/quote/v3", { method: "POST", headers: { "content-type": "application/json", "x-api-key": String(env.RELAY_API_KEY).trim() }, body: JSON.stringify(q) });
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
  }
  if (u.pathname === "/admin/alerts") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    return json(await alertsCron(env, 44));
  }
  if (u.pathname === "/admin/tgsetup") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    if (!env.TG_SECRET) return json({ error: "Falta TG_SECRET" }, 400);
    return json(await tg(env, "setWebhook", { url: u.origin + "/tg/" + env.TG_SECRET, allowed_updates: ["message"] }));
  }
  /* Operación EVM hecha desde Kosmara (la web la avisa al terminar): se comprueba en la cadena y suma puntos */
  if (u.pathname === "/ev" && req.method === "POST") {
    let b = {}; try { b = await req.json(); } catch (e) {}
    const w = String(b.w || "").toLowerCase(), chain = +b.chain, h = String(b.hash || "");
    if (!isEvm(w) || !AL_RPC[chain] || !/^0x[0-9a-fA-F]{64}$/.test(h)) return json({ error: "Petición no válida" }, 400);
    await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, created) VALUES (?1, ?2)").bind(w, now()).run();
    const fl = await env.DB.prepare("SELECT flagged FROM wallets WHERE w=?1").bind(w).first();
    if (fl && fl.flagged) return json({ ok: false });
    return json(await evCheck(env, w, chain, h));
  }
  /* Cotización de 0x para los loops de Morpho (contrato oficial ZeroExLeverageBundlesV1): la clave de 0x (secreto ZEROX_API_KEY)
     y la comisión de Kosmara (0,2 % del cambio) las pone el worker; comprador y destino son siempre el contrato de Morpho de esa red. */
  if (u.pathname === "/zx/quote") {
    if (!env.ZEROX_API_KEY) return json({ message: "Falta ZEROX_API_KEY" }, 503);
    const g = (k) => u.searchParams.get(k) || "", c = +g("chainId"), bundle = ZX_BUNDLE[c];
    const isA = (a) => /^0x[0-9a-fA-F]{40}$/.test(a), num = (x) => /^\d+$/.test(x);
    if (!bundle || !isA(g("sellToken")) || !isA(g("buyToken")) || !isA(g("txOrigin")) || !(num(g("buyAmount")) || num(g("sellAmount"))) || !num(g("slippagePpm")) || +g("slippagePpm") > 100000 || !num(g("deadline"))) return json({ message: "Petición no válida" }, 400);
    const q = new URLSearchParams({ chainId: String(c), sellToken: g("sellToken"), buyToken: g("buyToken"), taker: bundle, recipient: bundle, txOrigin: g("txOrigin"), slippagePpm: g("slippagePpm"),
      excludedSources: "0x_RFQ,Bebop,Swaap_V2,Native_V2,Kipseli,Metric_V2,TideFi", deadline: g("deadline"), swapFeeRecipient: RELAY_FEE_TO, swapFeePpm: "2000", swapFeeToken: g("sellToken") });
    if (num(g("buyAmount"))) q.set("buyAmount", g("buyAmount")); else q.set("sellAmount", g("sellAmount"));
    const r = await fetch("https://api.0x.org/swap/allowance-holder/quote?" + q.toString(), { headers: { "0x-api-key": String(env.ZEROX_API_KEY).trim(), "0x-version": "v2" } });
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
  }
  /* Kamino Lend: la API de Kamino prepara la transacción (depositar, pedir, devolver, retirar) y el usuario la firma en la web.
     Kamino no deja llamar a esa API desde el navegador, así que pasa por aquí; solo se reenvían los 4 campos que usa la web. */
  if (u.pathname.startsWith("/kam/") && req.method === "POST") {
    const ep = u.pathname.slice(5);
    let b = {}; try { b = await req.json(); } catch (e) {}
    /* Kamino Earn (kvaults): depositar y retirar */
    if (/^kv\/(deposit|withdraw)$/.test(ep)) {
      const q = { wallet: String(b.wallet || ""), kvault: String(b.kvault || ""), amount: String(b.amount || "") };
      if (!isSol(q.wallet) || !isSol(q.kvault) || !/^\d{1,15}(\.\d{1,12})?$/.test(q.amount)) return json({ message: "Petición no válida" }, 400);
      const r = await fetch("https://api.kamino.finance/ktx/kvault/" + ep.slice(3), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q) });
      return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
    }
    /* Kamino Liquidity (vaults automáticos): tablas de direcciones mínimas para que el depósito quepa en una transacción */
    if (ep === "luts") {
      const L = Array.isArray(b.addresses) ? b.addresses.map(String).filter(isSol).slice(0, 128) : [];
      if (!L.length) return json({ message: "Petición no válida" }, 400);
      const r = await fetch("https://api.kamino.finance/luts/find-minimal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ addresses: L }) });
      return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
    }
    if (!/^(deposit|borrow|repay|withdraw)$/.test(ep)) return json({ message: "Petición no válida" }, 404);
    const q = { wallet: String(b.wallet || ""), market: String(b.market || ""), reserve: String(b.reserve || ""), amount: String(b.amount || "") };
    if (!isSol(q.wallet) || !isSol(q.market) || !isSol(q.reserve) || !/^\d{1,15}(\.\d{1,12})?$/.test(q.amount)) return json({ message: "Petición no válida" }, 400);
    const r = await fetch("https://api.kamino.finance/ktx/klend/" + ep, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(q) });
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
  }
  if (u.pathname === "/rl" && req.method === "POST") {
    let b = {}; try { b = await req.json(); } catch (e) {}
    const id = String(b.id || ""), kind = /^(vault|borrow|swap)$/.test(b.kind) ? b.kind : "swap";
    if (!/^0x[0-9a-fA-F]{64}$/.test(id)) return json({ error: "Petición no válida" }, 400);
    return json(await rlCheck(env, id, kind));
  }
  /* Vincular una wallet de Solana a una wallet EVM (firman las dos): ahí llegará el KORA de los puntos de la wallet EVM */
  if (u.pathname === "/link" && req.method === "POST") {
    let b = {}; try { b = await req.json(); } catch (e) {}
    const w = String(b.w || "").toLowerCase(), sol = String(b.sol || "");
    if (!isEvm(w) || !isSol(sol)) return json({ error: "Dirección no válida" }, 400);
    if (!(await linkSigned(w, b.msg, b.sig, sol)) || !(await linkSigned(sol, b.msg2, b.sig2, w))) return json({ error: "Firma no válida o caducada. Vuelve a intentarlo." }, 401);
    await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, created) VALUES (?1, ?2)").bind(w, now()).run();
    try { await env.DB.prepare("ALTER TABLE wallets ADD COLUMN sol TEXT").run(); } catch (e) {}
    await env.DB.prepare("UPDATE wallets SET sol=?1 WHERE w=?2").bind(sol, w).run();
    return json({ ok: true, sol });
  }
  if (u.pathname === "/register" && req.method === "POST") {
    let b = {};
    try {
      b = await req.json();
    } catch (e) {}
    if (!isAddr(b.w)) return json({ error: "Dirección no válida" }, 400);
    b.w = normW(b.w);
    let ref = isAddr(b.ref) && normW(b.ref) !== b.w ? normW(b.ref) : null;
    const rc = String(b.ref || "").toLowerCase();
    if (!ref && isCode(rc)) { await feeTable(env); const c = await env.DB.prepare("SELECT w FROM creators WHERE code=?1").bind(rc).first(); if (c && c.w && c.w !== b.w) ref = c.w; }
    await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, ref, created) VALUES (?1, ?2, ?3)").bind(b.w, ref, now()).run();
    if (isEvm(b.w)) await env.DB.prepare("INSERT OR IGNORE INTO vault (w, last_acc) VALUES (?1, ?2)").bind(b.w, now()).run();
    return json({ ok: true });
  }
  if (u.pathname === "/me") {
    const w = normW(u.searchParams.get("w"));
    if (!isAddr(w)) return json({ error: "Dirección no válida" }, 400);
    const r = await env.DB.prepare(`SELECT w, swap, lp, refp, ${TOTAL} AS total, flagged, created FROM wallets WHERE w=?1`).bind(w).first();
    if (!r) return json({ registered: false });
    const rank = await env.DB.prepare(`SELECT COUNT(*) AS n FROM wallets WHERE flagged=0 AND ${TOTAL} > ?1`).bind(r.total).first();
    const inv = await env.DB.prepare("SELECT COUNT(*) AS n FROM wallets WHERE ref=?1").bind(w).first();
    await posCols(env);
    const pos = await env.DB.prepare("SELECT pos, usd, in_range, pts, opened, dex FROM positions WHERE w=?1 AND closed=0").bind(w).all();
    const vault = isEvm(w) ? await env.DB.prepare("SELECT usd, pts FROM vault WHERE w=?1").bind(w).first() : null;
    let sol = null, holds = [];
    if (isEvm(w)) { try { const x = await env.DB.prepare("SELECT sol FROM wallets WHERE w=?1").bind(w).first(); sol = x && x.sol || null; } catch (e) {} }
    try { holds = (await env.DB.prepare("SELECT kind, cap, usd, pts FROM holds WHERE w=?1").bind(w).all()).results || []; } catch (e) {}
    let creator = null;
    try { await feeTable(env); const c = await env.DB.prepare("SELECT * FROM creators WHERE w=?1").bind(w).first(); if (c) creator = await creatorStats(env, c); } catch (e) {}
    return json({ registered: true, creator, vault, sol, holds, total: r.total, swap: r.swap, lp: r.lp, ref: r.refp, flagged: !!r.flagged, rank: r.total > 0 ? rank.n + 1 : null, invited: inv.n, positions: pos.results, season: { n: 1, start: env.SEASON_START || "2026-12-09" } });
  }
  /* Panel público de un creador: /creator?code=CODIGO (solo cifras agregadas, sin wallets) */
  if (u.pathname === "/creator") {
    const code = String(u.searchParams.get("code") || "").toLowerCase();
    if (!isCode(code)) return json({ error: "Código no válido" }, 400);
    await feeTable(env);
    const c = await env.DB.prepare("SELECT * FROM creators WHERE code=?1").bind(code).first();
    if (!c) return json({ error: "No existe ese código" }, 404);
    return json(await creatorStats(env, c));
  }
  /* Admin: alta o cambio de un creador (abrir en el navegador):
     /admin/creator?key=ADMIN_KEY&code=juancripto&w=WALLET_DEL_CREADOR&name=Juan&pct=0.25&days=365
     Pago hecho a un creador: /admin/creator?key=ADMIN_KEY&code=juancripto&paid=50  (suma 50 $ a lo ya pagado) */
  if (u.pathname === "/admin/creator") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    await feeTable(env);
    const g = (k) => u.searchParams.get(k), code = String(g("code") || "").toLowerCase();
    if (!isCode(code)) return json({ error: "Código no válido (2-24 letras minúsculas, números, - o _)" }, 400);
    if (g("paid") != null) { const p = +g("paid"); if (!(p > 0)) return json({ error: "Importe no válido" }, 400); await env.DB.prepare("UPDATE creators SET paid=COALESCE(paid,0)+?1 WHERE code=?2").bind(p, code).run(); }
    else if (g("delete") === "1") { await env.DB.prepare("DELETE FROM creators WHERE code=?1").bind(code).run(); return json({ ok: true, deleted: code }); }
    else {
      const w = normW(g("w") || "");
      if (!isAddr(w)) return json({ error: "Wallet no válida" }, 400);
      const pct = g("pct") != null ? Math.min(0.5, Math.max(0, +g("pct"))) : CREATOR_PCT, days = g("days") != null ? Math.max(1, Math.round(+g("days"))) : CREATOR_DAYS;
      await env.DB.prepare("INSERT INTO wallets (w, created) VALUES (?1, ?2) ON CONFLICT(w) DO NOTHING").bind(w, now()).run();
      await env.DB.prepare("INSERT INTO creators (code, w, name, pct, days, paid, created) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6) ON CONFLICT(code) DO UPDATE SET w=?2, name=?3, pct=?4, days=?5").bind(code, w, String(g("name") || code).slice(0, 40), pct, days, now()).run();
    }
    const c = await env.DB.prepare("SELECT * FROM creators WHERE code=?1").bind(code).first();
    return json({ ok: true, link: "https://kosmarafi.github.io/?ref=" + code, stats: c ? await creatorStats(env, c) : null });
  }
  /* Admin: volumen y comisiones de Kosmara (total, por tipo, por día y por creador). En el navegador sale como tabla. */
  if (u.pathname === "/admin/stats") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    await feeTable(env);
    const t = now(), r2 = (x) => Math.round((+x || 0) * 100) / 100;
    const tot = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(vol),0) AS vol, COALESCE(SUM(fee),0) AS fee, COALESCE(SUM(cut),0) AS cut, COUNT(DISTINCT w) AS users FROM fees").first();
    const d30 = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(vol),0) AS vol, COALESCE(SUM(fee),0) AS fee, COUNT(DISTINCT w) AS users FROM fees WHERE ts>?1").bind(t - 30 * 86400).first();
    const kinds = (await env.DB.prepare("SELECT kind, COUNT(*) AS n, SUM(vol) AS vol, SUM(fee) AS fee FROM fees GROUP BY kind ORDER BY fee DESC").all()).results || [];
    const days = (await env.DB.prepare("SELECT strftime('%Y-%m-%d', ts, 'unixepoch') AS d, COUNT(*) AS n, SUM(vol) AS vol, SUM(fee) AS fee, COUNT(DISTINCT w) AS users FROM fees WHERE ts>?1 GROUP BY d ORDER BY d DESC").bind(t - 60 * 86400).all()).results || [];
    const wal = await env.DB.prepare("SELECT COUNT(*) AS n FROM wallets WHERE flagged=0").first();
    const cs = (await env.DB.prepare("SELECT * FROM creators ORDER BY created").all()).results || [], creators = [];
    for (const c of cs) creators.push(await creatorStats(env, c));
    const out = { wallets: wal.n, total: { ops: tot.n, users: tot.users, vol: r2(tot.vol), fee: r2(tot.fee), creators: r2(tot.cut), net: r2(tot.fee - tot.cut) }, last30: { ops: d30.n, users: d30.users, vol: r2(d30.vol), fee: r2(d30.fee) },
      kinds: kinds.map((x) => ({ kind: x.kind, ops: x.n, vol: r2(x.vol), fee: r2(x.fee) })), days: days.map((x) => ({ d: x.d, ops: x.n, users: x.users, vol: r2(x.vol), fee: r2(x.fee) })), creators };
    if (!/text\/html/.test(req.headers.get("accept") || "")) return json(out);
    const e = (x) => String(x).replace(/[&\x3c>"]/g, (c) => ({ "&": "&amp;", "\x3c": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), $ = (x) => "$" + (+x || 0).toLocaleString("es-ES", { maximumFractionDigits: 2 });
    const tb = (h, rows) => "[[table]][[tr]]" + h.map((x) => "[[th]]" + e(x) + "[[/th]]").join("") + "[[/tr]]" + rows.map((r) => "[[tr]]" + r.map((x) => "[[td]]" + e(x) + "[[/td]]").join("") + "[[/tr]]").join("") + "[[/table]]";
    const html = "[[!doctype html]][[meta charset=utf-8]][[meta name=viewport content='width=device-width,initial-scale=1']][[title]]Kosmara · cifras[[/title]][[style]]body{font:15px system-ui;margin:16px;background:#0b1020;color:#e8ecf5}h2{font-size:17px;margin:22px 0 8px}table{border-collapse:collapse;width:100%;font-size:14px}td,th{padding:6px 8px;border-bottom:1px solid #263050;text-align:right}td:first-child,th:first-child{text-align:left}.b{font-size:22px;font-weight:700}[[/style]]" +
      "[[h1 style='font-size:20px']]Kosmara · volumen y comisiones[[/h1]]" +
      "[[div]]Total: [[span class=b]]" + $(out.total.fee) + "[[/span]] en comisiones · " + $(out.total.vol) + " de volumen · " + out.total.ops + " operaciones · " + out.total.users + " usuarios con operaciones · " + out.wallets + " wallets registradas[[/div]]" +
      "[[div]]Para creadores: " + $(out.total.creators) + " · Neto Kosmara: " + $(out.total.net) + "[[/div]][[div]]Últimos 30 días: " + $(out.last30.fee) + " en comisiones · " + $(out.last30.vol) + " de volumen · " + out.last30.users + " usuarios[[/div]]" +
      "[[h2]]Por tipo[[/h2]]" + tb(["Tipo", "Operaciones", "Volumen", "Comisiones"], out.kinds.map((x) => [({ swap: "Swaps", vault: "Bóvedas", borrow: "Préstamos", lp: "Liquidez", tx: "Otras" })[x.kind] || x.kind, x.ops, $(x.vol), $(x.fee)])) +
      "[[h2]]Creadores[[/h2]]" + (out.creators.length ? tb(["Código", "Usuarios", "Activos", "Volumen", "Ganado", "Pagado", "Pendiente"], out.creators.map((c) => [c.code + " (" + Math.round(c.pct * 100) + " %)", c.users, c.active, $(c.vol), $(c.earned), $(c.paid), $(c.owed)])) : "[[div]]Aún no hay creadores.[[/div]]") +
      "[[h2]]Por día (60 días)[[/h2]]" + tb(["Día", "Operaciones", "Usuarios", "Volumen", "Comisiones"], out.days.map((x) => [x.d, x.ops, x.users, $(x.vol), $(x.fee)]));
    /* Las etiquetas van como [[tabla]] en el código para que el pegado en el editor de Cloudflare no las interprete */
    return new Response(html.replace(/\[\[/g, "\x3c").replace(/\]\]/g, ">"), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (u.pathname === "/top") {
    const { results } = await env.DB.prepare(`SELECT w, ${TOTAL} AS total FROM wallets WHERE flagged=0 AND ${TOTAL} > 0 ORDER BY total DESC LIMIT 20`).all();
    const s = await env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(${TOTAL}),0) AS pts FROM wallets WHERE flagged=0`).first();
    return json({ top: results, wallets: s.n, points: s.pts });
  }
  if (u.pathname === "/admin/flag") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    const w = normW(u.searchParams.get("w")), on = u.searchParams.get("on") !== "0";
    if (!isAddr(w)) return json({ error: "Dirección no válida" }, 400);
    await env.DB.prepare("UPDATE wallets SET flagged=?1 WHERE w=?2").bind(on ? 1 : 0, w).run();
    return json({ ok: true, w, flagged: on });
  }
  return json({ ok: true, service: "kosmara-points" });
}

export default {
  async fetch(req, env, ctx) {
    try {
      if (new URL(req.url).pathname === "/cache" && req.method === "POST") return cors(env, await dataCache(req, ctx));
      return cors(env, await api(req, env));
    } catch (e) {
      return cors(env, json({ error: String((e && e.message) || e) }, 500));
    }
  },
  async scheduled(ev, env, ctx) {
    // Activador propio para los avisos (Settings → Triggers → Cron cada 20 min): cada ejecución tiene su propio límite de 50 peticiones
    if (ev && ev.cron === FAST_CRON) { ctx.waitUntil((async () => { try { await alertsCron(env, 40, "fast"); } catch (e) {} })()); return; }
    if (ev && ev.cron === ALERTS_CRON) { ctx.waitUntil((async () => { try { await alertsCron(env, 26); } catch (e) {} try { await accrueHolds(env, 10); } catch (e) {} try { await accrueEvmPos(env, 8); } catch (e) {} })()); return; }
    ctx.waitUntil(cron(env));
  },
};
